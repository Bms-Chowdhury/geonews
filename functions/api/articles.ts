import type { PagesFunction } from '@cloudflare/workers-types';
import { createClient } from '@supabase/supabase-js';
import type { Env } from '../types';
import { buildArticlesCacheKey, normalizeCategory, normalizeLimit, isRequestAuthorized } from '../utils/cacheKeys.ts';
import { buildCorsHeaders, handleCorsPreflight } from '../utils/cors.ts';

const ARTICLE_LIST_FIELDS = 'id, slug, title, title_bn, excerpt, excerpt_bn, category, category_bn, category_slug, author, date, date_bn, read_time, featured_image, image_url, tags, is_breaking, is_featured, is_trending, is_editors_pick, video_url, published_at, updated_at, status, likes, views';

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const isAuthorized = isRequestAuthorized(context.request);
  const corsHeaders = buildCorsHeaders(context.request, context.env, ['GET', 'HEAD', 'OPTIONS']);

  // Validate and normalize supported query parameters
  const rawCategory = url.searchParams.get('category');
  const rawLimit = url.searchParams.get('limit');
  const category = normalizeCategory(rawCategory);
  const limit = normalizeLimit(rawLimit, 20);

  // Build deterministic canonical cache key (stripping arbitrary query parameters)
  const cacheKey = buildArticlesCacheKey(url.origin, category, limit);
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

  let articles: any[] = [];

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      let query = supabase
        .from('articles')
        .select(ARTICLE_LIST_FIELDS)
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(limit);

      if (category !== 'all') {
        query = query.eq('category_slug', category);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        articles = data;
      }
    } catch (err) {
      console.error('[api/articles] Supabase query error:', err);
    }
  }

  const responseHeaders = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
    'X-Edge-Cache': 'MISS',
    'X-Content-Type-Options': 'nosniff'
  });
  Object.entries(corsHeaders).forEach(([k, v]) => responseHeaders.set(k, v));

  const response = new Response(JSON.stringify(articles), {
    status: 200,
    headers: responseHeaders
  });

  // Only store in shared public cache if request is unauthenticated
  if (cache && !isAuthorized) {
    try {
      if (context.waitUntil) {
        context.waitUntil(cache.put(cacheKey, response.clone()));
      } else {
        await cache.put(cacheKey, response.clone());
      }
    } catch {
      // safe ignore put error
    }
  }

  return response;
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
