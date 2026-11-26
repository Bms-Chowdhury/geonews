import type { PagesFunction } from '@cloudflare/workers-types';
import { createClient } from '@supabase/supabase-js';
import type { Env } from './types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const siteUrl = (context.env.SITE_URL || '').trim().replace(/\/+$/, '') || new URL(context.request.url).origin;
  const supabaseUrl = context.env.SUPABASE_URL || context.env.VITE_SUPABASE_URL;
  const supabaseKey = context.env.SUPABASE_ANON_KEY || context.env.VITE_SUPABASE_ANON_KEY;

  let articles: any[] = [];

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data, error } = await supabase
        .from('articles')
        .select('id, slug, title, excerpt, author, category, category_slug, featured_image, image_url, published_at, robots_index')
        .eq('status', 'published')
        .neq('robots_index', false)
        .order('published_at', { ascending: false })
        .limit(30);

      if (!error && Array.isArray(data)) {
        articles = data;
      }
    } catch (err) {
      console.warn('[feed API] Supabase query failed:', err);
    }
  }

  const items = articles.map((post) => {
    const pubDateRss = new Date(post.published_at || Date.now()).toUTCString();
    const authorObj = typeof post.author === 'object' && post.author ? post.author : {};
    const authorName = authorObj.name || (typeof post.author === 'string' ? post.author : 'The GeoPacts Intelligence Team');
    const cleanTitle = (post.title || 'The GeoPacts Report').replace(/]]>/g, ']]&gt;');
    const cleanExcerpt = (post.excerpt || post.title || '').replace(/]]>/g, ']]&gt;');
    const cleanCategory = (post.category_slug || post.category || 'geopolitics').replace(/]]>/g, ']]&gt;');
    const articleSlug = (post.slug || post.id || '').trim();
    const articleUrl = `${siteUrl}/article/${encodeURIComponent(articleSlug)}`;
    const imageUrl = post.featured_image || post.image_url;

    return `    <item>
      <title><![CDATA[${cleanTitle}]]></title>
      <link>${articleUrl}</link>
      <guid isPermaLink="true">${articleUrl}</guid>
      <description><![CDATA[${cleanExcerpt}]]></description>
      <dc:creator><![CDATA[${authorName}]]></dc:creator>
      <category><![CDATA[${cleanCategory}]]></category>
      <pubDate>${pubDateRss}</pubDate>
      ${imageUrl ? `<media:content url="${imageUrl.replace(/"/g, '&quot;')}" medium="image" />` : ''}
    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
     xmlns:atom="http://www.w3.org/2005/Atom"
     xmlns:dc="http://purl.org/dc/elements/1.1/"
     xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>The GeoPacts — Global News &amp; Strategic Analysis</title>
    <link>${siteUrl}</link>
    <description>Authoritative global affairs, geopolitics, geoeconomy, diplomacy, and technology security analysis.</description>
    <language>en-US</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml"/>
${items.join('\n')}
  </channel>
</rss>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=900, s-maxage=900, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  });
};
