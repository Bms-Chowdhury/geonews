import type { PagesFunction } from '@cloudflare/workers-types';
import { createClient } from '@supabase/supabase-js';
import type { Env } from './types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const siteUrl = (context.env.SITE_URL || '').trim().replace(/\/+$/, '') || new URL(context.request.url).origin;
  const supabaseUrl = context.env.SUPABASE_URL || context.env.VITE_SUPABASE_URL;
  const supabaseKey = context.env.SUPABASE_ANON_KEY || context.env.VITE_SUPABASE_ANON_KEY;

  const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  let newsArticles: any[] = [];

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data, error } = await supabase
        .from('articles')
        .select('id, slug, title, title_bn, category_slug, published_at, robots_index')
        .eq('status', 'published')
        .neq('robots_index', false)
        .gte('published_at', fortyEightHoursAgo)
        .order('published_at', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        newsArticles = data;
      } else {
        // Fallback for demo/test environments: include latest published articles if none in 48h
        const { data: fallbackData } = await supabase
          .from('articles')
          .select('id, slug, title, title_bn, category_slug, published_at, robots_index')
          .eq('status', 'published')
          .neq('robots_index', false)
          .order('published_at', { ascending: false })
          .limit(10);
        if (Array.isArray(fallbackData)) {
          newsArticles = fallbackData;
        }
      }
    } catch (err) {
      console.warn('[news-sitemap API] Supabase query failed:', err);
    }
  }

  const newsUrls = newsArticles.map((post) => {
    const pubDate = new Date(post.published_at || Date.now()).toISOString();
    const isBengali = (post.title && /[\u0980-\u09FF]/.test(post.title)) ||
      (!post.title && post.title_bn && /[\u0980-\u09FF]/.test(post.title_bn));
    const lang = isBengali ? 'bn' : 'en';
    const rawHeadline = post.title || post.title_bn || 'The GeoPacts News Report';
    const cleanHeadline = rawHeadline.replace(/]]>/g, ']]&gt;');
    const articleSlug = (post.slug || post.id || '').trim();

    return `  <url>
    <loc>${siteUrl}/article/${encodeURIComponent(articleSlug)}</loc>
    <news:news>
      <news:publication>
        <news:name>The GeoPacts</news:name>
        <news:language>${lang}</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title><![CDATA[${cleanHeadline}]]></news:title>
    </news:news>
  </url>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${newsUrls.join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=900, s-maxage=900, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
};
