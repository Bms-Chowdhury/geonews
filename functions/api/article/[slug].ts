import type { PagesFunction } from '@cloudflare/workers-types';
import { createClient } from '@supabase/supabase-js';
import type { Env } from '../../types';
import { buildArticleDetailCacheKey, normalizeSlug, isRequestAuthorized } from '../../utils/cacheKeys.ts';
import { buildCorsHeaders, handleCorsPreflight } from '../../utils/cors.ts';

const ARTICLE_DETAIL_FIELDS = 'id, slug, title, title_bn, excerpt, excerpt_bn, content, content_bn, category, category_bn, category_slug, author, date, date_bn, read_time, featured_image, image_url, tags, is_breaking, is_featured, is_trending, is_editors_pick, video_url, published_at, updated_at, status, likes, views, seo_title, seo_description, canonical_url, alt_text, caption, credit, focus_keyword, secondary_keywords, robots_index, robots_follow, og_title, og_description, og_image';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const isAuthorized = isRequestAuthorized(context.request);
  const corsHeaders = buildCorsHeaders(context.request, context.env, ['GET', 'HEAD', 'OPTIONS']);

  const rawSlug = (context.params.slug as string) || url.pathname.split('/').pop() || '';
  const slug = normalizeSlug(rawSlug);

  // Validate slug strictly: accept ONLY /^[a-z0-9-]+$/
  if (!slug) {
    const notFoundHeaders = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=60',
      'X-Edge-Cache': 'MISS',
      'X-Content-Type-Options': 'nosniff'
    });
    Object.entries(corsHeaders).forEach(([k, v]) => notFoundHeaders.set(k, v));

    return new Response(JSON.stringify({ error: 'Article not found' }), {
      status: 404,
      headers: notFoundHeaders
    });
  }

  // Deterministic canonical cache key (stripping arbitrary query parameters)
  const cacheKey = buildArticleDetailCacheKey(url.origin, slug);
  const cache = typeof caches !== 'undefined' ? (caches as any).default : null;

  // Only read from shared public cache if request is unauthenticated
  if (cache && !isAuthorized) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) {
        const hitHeaders = new Headers(cached.headers);
        hitHeaders.set('X-Edge-Cache', 'HIT');
        Object.entries(corsHeaders).forEach(([k, v]) => hitHeaders.set(k, v));
        return new Response(cached.body, {
          status: cached.status,
          statusText: cached.statusText,
          headers: hitHeaders
        });
      }
    } catch {
      // ignore cache match errors
    }
  }

  const supabaseUrl = context.env.SUPABASE_URL || context.env.VITE_SUPABASE_URL;
  const supabaseKey = context.env.SUPABASE_ANON_KEY || context.env.VITE_SUPABASE_ANON_KEY;

  let article: any = null;

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);

      // Query 1: match by slug
      const { data: slugData, error: slugErr } = await supabase
        .from('articles')
        .select(ARTICLE_DETAIL_FIELDS)
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();

      if (!slugErr && slugData) {
        article = slugData;
      } else {
        // Query 2: fallback match by id
        const { data: idData, error: idErr } = await supabase
          .from('articles')
          .select(ARTICLE_DETAIL_FIELDS)
          .eq('id', slug)
          .eq('status', 'published')
          .maybeSingle();

        if (!idErr && idData) {
          article = idData;
        }
      }
    } catch (err) {
      console.error('[api/article/[slug]] Supabase lookup error:', err);
    }
  }

  if (article) {
    const successHeaders = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
      'X-Edge-Cache': 'MISS',
      'X-Content-Type-Options': 'nosniff'
    });
    Object.entries(corsHeaders).forEach(([k, v]) => successHeaders.set(k, v));

    const response = new Response(JSON.stringify(article), {
      status: 200,
      headers: successHeaders
    });

    if (cache && !isAuthorized) {
      try {
        if (context.waitUntil) {
          context.waitUntil(cache.put(cacheKey, response.clone()));
        } else {
          await cache.put(cacheKey, response.clone());
        }
      } catch {
        // ignore cache write error
      }
    }

    return response;
  }

  // Not found - 404 JSON with 60s cache
  const notFoundHeaders = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=60, s-maxage=60',
    'X-Edge-Cache': 'MISS',
    'X-Content-Type-Options': 'nosniff'
  });
  Object.entries(corsHeaders).forEach(([k, v]) => notFoundHeaders.set(k, v));

  const notFoundResponse = new Response(JSON.stringify({ error: 'Article not found' }), {
    status: 404,
    headers: notFoundHeaders
  });

  if (cache && !isAuthorized) {
    try {
      if (context.waitUntil) {
        context.waitUntil(cache.put(cacheKey, notFoundResponse.clone()));
      } else {
        await cache.put(cacheKey, notFoundResponse.clone());
      }
    } catch {
      // ignore
    }
  }

  return notFoundResponse;
};

export const onRequest: PagesFunction<Env> = async (context) => {
  const preflight = handleCorsPreflight(context.request, context.env, ['GET', 'HEAD', 'OPTIONS']);
  if (preflight) return preflight;

  if (context.request.method === 'GET' || context.request.method === 'HEAD') {
    return onRequestGet(context);
  }
  return new Response(JSON.stringify({ error: 'Method not allowed. Use GET.' }), {
    status: 405,
    headers: {
      'Allow': 'GET, HEAD',
      'Content-Type': 'application/json'
    }
  });
};
