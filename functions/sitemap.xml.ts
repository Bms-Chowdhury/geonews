import type { PagesFunction } from '@cloudflare/workers-types';
import { createClient } from '@supabase/supabase-js';
import type { Env } from './types';

const CATEGORIES = ['world', 'geopolitics', 'geoeconomy', 'diplomacy', 'conflict'];

export const onRequest: PagesFunction<Env> = async (context) => {
  const siteUrl = (context.env.SITE_URL || '').trim().replace(/\/+$/, '') || new URL(context.request.url).origin;
  const supabaseUrl = context.env.SUPABASE_URL || context.env.VITE_SUPABASE_URL;
  const supabaseKey = context.env.SUPABASE_ANON_KEY || context.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return new Response('Database service unavailable', {
      status: 503,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Retry-After': '300'
      }
    });
  }

  let dynamicArticles: any[] = [];

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase
      .from('articles')
      .select('id, slug, title, featured_image, og_image, image_url, updated_at, published_at')
      .eq('status', 'published')
      .order('published_at', { ascending: false });

    if (error) {
      console.error('[sitemap.xml] Supabase query failed:', error);
      return new Response('Service Unavailable: Database query failed', {
        status: 503,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Retry-After': '300'
        }
      });
    }

    dynamicArticles = data || [];
  } catch (err) {
    console.error('[sitemap.xml] Supabase connection error:', err);
    return new Response('Service Unavailable: Database connection failed', {
      status: 503,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Retry-After': '300'
      }
    });
  }

  const staticPages = [
    { loc: `${siteUrl}/`, changefreq: 'hourly', priority: '1.0' },
    { loc: `${siteUrl}/about`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${siteUrl}/editorial-policy`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${siteUrl}/contact`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${siteUrl}/privacy-policy`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${siteUrl}/terms-conditions`, changefreq: 'monthly', priority: '0.7' }
  ];

  const categoryEntries = CATEGORIES.map((cat) => ({
    loc: `${siteUrl}/category/${cat}`,
    changefreq: 'daily',
    priority: '0.8'
  }));

  const escapeXml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const todayIso = new Date().toISOString().split('T')[0];
  const articleEntries = dynamicArticles.map((art) => {
    const image = art.featured_image || art.og_image || art.image_url || '';
    return {
      loc: `${siteUrl}/article/${art.slug || art.id}`,
      changefreq: 'weekly',
      priority: '0.9',
      lastmod: (art.updated_at || art.published_at || todayIso).split('T')[0],
      image: typeof image === 'string' && image.startsWith('http') ? image : '',
      imageTitle: typeof art.title === 'string' ? art.title : ''
    };
  });

  const allEntries: Array<{
    loc: string;
    changefreq: string;
    priority: string;
    lastmod?: string;
    image?: string;
    imageTitle?: string;
  }> = [...staticPages, ...categoryEntries, ...articleEntries];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${allEntries
  .map(
    (item) => `  <url>
    <loc>${escapeXml(item.loc)}</loc>${item.lastmod ? `\n    <lastmod>${item.lastmod}</lastmod>` : ''}
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>${item.image ? `\n    <image:image>\n      <image:loc>${escapeXml(item.image)}</image:loc>${item.imageTitle ? `\n      <image:title>${escapeXml(item.imageTitle)}</image:title>` : ''}\n    </image:image>` : ''}
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400'
    }
  });
};
