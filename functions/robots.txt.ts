import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from './types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const siteUrl = (context.env.SITE_URL || '').trim().replace(/\/+$/, '') || new URL(context.request.url).origin;
  const sitemapUrl = `${siteUrl}/sitemap.xml`;
  const newsSitemapUrl = `${siteUrl}/news-sitemap.xml`;

  const body = `# ==============================================================================
# The GeoPacts - Robots Directive
# Google News, Google Search & Media Crawlers Specification
# ==============================================================================

User-agent: *
Allow: /
Disallow: /api/

# Explicit directive for Googlebot (General Web Search)
User-agent: Googlebot
Allow: /

# Explicit directive for Googlebot-News (Google News Crawler)
User-agent: Googlebot-News
Allow: /

# Explicit directive for Googlebot-Image (Article featured & carousel images)
User-agent: Googlebot-Image
Allow: /

# Google AdSense Crawler
User-agent: Mediapartners-Google
Allow: /

# Bing Webmaster & News
User-agent: Bingbot
Allow: /

# Social Sharing Crawlers
User-agent: Twitterbot
Allow: /

User-agent: facebookexternalhit
Allow: /

# XML Sitemaps
Sitemap: ${sitemapUrl}
Sitemap: ${newsSitemapUrl}
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400'
    }
  });
};
