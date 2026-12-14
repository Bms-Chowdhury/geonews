import { createClient } from '@supabase/supabase-js';
import type { Env } from '../types';

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ALLOWED_TAGS = new Set([
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'span', 'div', 'br', 'hr',
  'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'mark', 'sub', 'sup',
  'ul', 'ol', 'li',
  'blockquote', 'cite',
  'pre', 'code',
  'a', 'img',
  'figure', 'figcaption',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'
]);

const ALLOWED_ATTRS = new Set([
  'href', 'target', 'rel',
  'src', 'alt', 'title',
  'width', 'height', 'loading', 'decoding',
  'class', 'style',
  'referrerpolicy'
]);

const FORBIDDEN_DROP_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'form',
  'input', 'button', 'textarea', 'select', 'svg', 'math',
  'link', 'base', 'applet', 'meta', 'frame', 'frameset'
]);

const SAFE_URI_REGEX = /^(?:(?:https?|mailto|tel):|\/|#)/i;

/**
 * Robust allow-list sanitizer equivalent to ARTICLE_SANITY_CONFIG for Cloudflare Workers.
 * Uses native HTMLRewriter in Cloudflare runtime and an accurate parser fallback for tests.
 * Strips svg, math, iframe, object, embed, form, dangerous script tags, and all event handlers.
 * Restricts href and src to ^(https?:|mailto:|tel:|/|#).
 */
export async function sanitizeArticleHtmlWorkers(html: string): Promise<string> {
  if (!html) return '';

  if (typeof HTMLRewriter !== 'undefined') {
    const rewriter = new HTMLRewriter();

    for (const tag of FORBIDDEN_DROP_TAGS) {
      rewriter.on(tag, {
        element(el) {
          el.remove();
        }
      });
    }

    rewriter.on('*', {
      element(el) {
        const tagName = el.tagName.toLowerCase();
        if (FORBIDDEN_DROP_TAGS.has(tagName)) {
          el.remove();
          return;
        }

        if (!ALLOWED_TAGS.has(tagName)) {
          el.removeAndKeepContent();
          return;
        }

        const toRemove: string[] = [];
        for (const [attrName, attrValue] of el.attributes) {
          const lowerAttr = attrName.toLowerCase();
          if (!ALLOWED_ATTRS.has(lowerAttr) || lowerAttr.startsWith('on')) {
            toRemove.push(attrName);
            continue;
          }

          if (lowerAttr === 'href' || lowerAttr === 'src') {
            if (!SAFE_URI_REGEX.test(attrValue.trim())) {
              toRemove.push(attrName);
            }
          }
        }

        for (const attr of toRemove) {
          el.removeAttribute(attr);
        }

        if (tagName === 'a') {
          const href = el.getAttribute('href');
          if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
            el.setAttribute('target', '_blank');
            el.setAttribute('rel', 'noopener noreferrer');
          }
        }
      }
    });

    const res = new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
    return await rewriter.transform(res).text();
  }

  return sanitizeWithFallback(html);
}

function sanitizeWithFallback(html: string): string {
  // 1. Strip forbidden tags and contents
  let out = html.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|link|base|applet|meta|frame|frameset)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  out = out.replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|link|base|applet|meta|frame|frameset)\b[^>]*\/?>/gi, '');

  // 2. Tokenize and filter elements
  out = out.replace(/<\/?([a-zA-Z0-9]+)(\s[^>]*)?\/?>/g, (match, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase();
    const isClosing = match.startsWith('</');

    if (FORBIDDEN_DROP_TAGS.has(tag)) {
      return '';
    }

    if (!ALLOWED_TAGS.has(tag)) {
      return '';
    }

    if (isClosing) {
      return `</${tag}>`;
    }

    if (!rawAttrs) {
      return `<${tag}>`;
    }

    const cleanAttrs: string[] = [];
    const attrRegex = /([a-zA-Z0-9_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    let attrMatch: RegExpExecArray | null;

    let hasHref = false;
    let hrefValue = '';

    while ((attrMatch = attrRegex.exec(rawAttrs)) !== null) {
      const name = attrMatch[1].toLowerCase();
      const value = (attrMatch[2] !== undefined ? attrMatch[2] : (attrMatch[3] !== undefined ? attrMatch[3] : (attrMatch[4] || ''))).trim();

      if (!ALLOWED_ATTRS.has(name) || name.startsWith('on')) {
        continue;
      }

      if (name === 'href' || name === 'src') {
        if (!SAFE_URI_REGEX.test(value)) {
          continue;
        }
      }

      if (name === 'href') {
        hasHref = true;
        hrefValue = value;
      }

      const escapedVal = value.replace(/"/g, '&quot;');
      cleanAttrs.push(`${name}="${escapedVal}"`);
    }

    if (tag === 'a' && hasHref && (hrefValue.startsWith('http://') || hrefValue.startsWith('https://'))) {
      if (!cleanAttrs.some(a => a.startsWith('target='))) {
        cleanAttrs.push('target="_blank"');
      }
      if (!cleanAttrs.some(a => a.startsWith('rel='))) {
        cleanAttrs.push('rel="noopener noreferrer"');
      }
    }

    const attrStr = cleanAttrs.length > 0 ? ` ${cleanAttrs.join(' ')}` : '';
    const isSelfClosing = match.endsWith('/>') || tag === 'br' || tag === 'hr' || tag === 'img';
    return isSelfClosing ? `<${tag}${attrStr} />` : `<${tag}${attrStr}>`;
  });

  return out;
}

export function render404Response(siteUrl: string): Response {
  const safeSiteUrl = siteUrl || 'https://geopacts.com';
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Article Not Found (404) | The GeoPacts</title>
  <meta name="robots" content="noindex, follow">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: system-ui, sans-serif; background: #0b1120; color: #f8fafc; padding: 40px 20px; text-align: center; }
    h1 { font-size: 32px; color: #ef4444; margin-bottom: 12px; }
    p { color: #94a3b8; font-size: 16px; margin-bottom: 24px; }
    a { color: #3b82f6; text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <h1>404 — Article Not Found</h1>
  <p>The geopolitical dispatch or article requested does not exist or has been retracted.</p>
  <a href="${safeSiteUrl}">Return to Homepage</a>
</body>
</html>`;

  return new Response(html, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=60',
      'Vary': 'User-Agent'
    }
  });
}

export async function handleArticlePrerender(
  rawSlug: string | null | undefined,
  env: Env,
  request?: Request | { url: string }
): Promise<Response> {
  const origin = request?.url ? new URL(request.url).origin : '';
  const siteUrl = (env.SITE_URL || '').trim().replace(/\/+$/, '') || origin || 'https://geopacts.com';
  const twitterHandle = (env.TWITTER_HANDLE || '').trim();
  const slug = (rawSlug || '').trim();
  const defaultImage = `${siteUrl}/og-default.jpg`;

  // Validate slug: accept ONLY /^[a-z0-9-]+$/; otherwise immediately return real 404
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    return render404Response(siteUrl);
  }

  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const supabaseKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;

  let article: any = null;

  // 1. Query Supabase using two safe, separate queries: first by slug, then by id
  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);

      // Query 1: match slug
      const { data: slugData, error: slugErr } = await supabase
        .from('articles')
        .select('id, slug, title, seo_title, excerpt, seo_description, content, category, category_slug, author, og_image, featured_image, image_url, published_at, updated_at, status')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();

      if (!slugErr && slugData) {
        article = slugData;
      } else {
        // Query 2: fallback match by id
        const { data: idData, error: idErr } = await supabase
          .from('articles')
          .select('id, slug, title, seo_title, excerpt, seo_description, content, category, category_slug, author, og_image, featured_image, image_url, published_at, updated_at, status')
          .eq('id', slug)
          .eq('status', 'published')
          .maybeSingle();

        if (!idErr && idData) {
          article = idData;
        }
      }
    } catch (err) {
      console.error('[renderArticle] Supabase query error:', err);
    }
  }

  // Author profile from site_settings (config.author), mirroring the
  // frontend byline/author box so crawlers and readers see one author.
  // Falls back to the same defaults as src/lib/supabase.ts.
  let authorProfile = {
    name: 'Farhan Rahman',
    role: 'Editor, The GeoPacts',
    photoUrl: ''
  };
  if (supabaseUrl && supabaseKey) {
    try {
      const settingsClient = createClient(supabaseUrl, supabaseKey);
      const { data: settings } = await settingsClient
        .from('site_settings')
        .select('config')
        .eq('id', 'primary')
        .maybeSingle();
      const config = settings
        ? (typeof settings.config === 'string' ? JSON.parse(settings.config) : settings.config) || {}
        : {};
      const raw = config.author;
      if (raw && typeof raw === 'object') {
        const name = typeof raw.name === 'string' ? raw.name.trim() : '';
        authorProfile = {
          name: name || authorProfile.name,
          role: typeof raw.role === 'string' ? raw.role.trim() : '',
          photoUrl: typeof (raw.photo_url ?? raw.photoUrl) === 'string'
            ? (raw.photo_url ?? raw.photoUrl).trim()
            : ''
        };
      }
    } catch (err) {
      console.warn('[renderArticle] Author profile query failed, using defaults:', err);
    }
  }

  // Map database record to canonical article fields matching supabase-schema.sql
  let resolvedArticle: any = null;

  if (article) {
    const authorName = authorProfile.name;
    const authorRole = authorProfile.role || 'Editor, The GeoPacts';
    const authorAvatar = authorProfile.photoUrl || `${siteUrl}/logo.png`;

    const title = article.seo_title || article.title || 'The GeoPacts';
    const description = article.seo_description || article.excerpt || '';
    const image = article.og_image || article.featured_image || article.image_url || defaultImage;
    const category = article.category || 'World Affairs';
    const categorySlug = article.category_slug || 'world';
    const content = article.content || article.excerpt || '';
    const publishedAt = article.published_at || new Date().toISOString();
    const updatedAt = article.updated_at || publishedAt;

    resolvedArticle = {
      id: article.id,
      slug: article.slug || article.id,
      title,
      description,
      content,
      image,
      category,
      categorySlug,
      publishedAt,
      updatedAt,
      authorName,
      authorRole,
      authorAvatar,
      status: article.status
    };
  }

  // Return real HTTP 404 if article not found or not published
  if (!resolvedArticle || resolvedArticle.status !== 'published') {
    return render404Response(siteUrl);
  }

  // Fetch up to 5 latest published related articles in the same category (excluding current article)
  let relatedArticles: Array<{ id: string; slug: string; title: string }> = [];
  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data: relData } = await supabase
        .from('articles')
        .select('id, slug, title')
        .eq('category_slug', resolvedArticle.categorySlug)
        .eq('status', 'published')
        .neq('id', resolvedArticle.id)
        .order('published_at', { ascending: false })
        .limit(5);

      if (Array.isArray(relData)) {
        relatedArticles = relData;
      }
    } catch (err) {
      console.warn('[renderArticle] Failed to query related articles:', err);
    }
  }

  // Build complete crawler-friendly HTML with OpenGraph, NewsArticle JSON-LD, and full sanitized body
  const canonicalUrl = `${siteUrl}/article/${resolvedArticle.slug}`;
  const authorSlug = resolvedArticle.authorName.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  const authorUrl = `${siteUrl}/author/${authorSlug}`;
  const publisherLogoUrl = `${siteUrl}/logo.png`;
  const pubIso = new Date(resolvedArticle.publishedAt).toISOString();
  const modIso = new Date(resolvedArticle.updatedAt).toISOString();
  const sanitizedContent = await sanitizeArticleHtmlWorkers(resolvedArticle.content);

  const newsArticleSchema = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': canonicalUrl
    },
    'headline': resolvedArticle.title,
    'description': resolvedArticle.description,
    'image': [resolvedArticle.image],
    'datePublished': pubIso,
    'dateModified': modIso,
    'articleSection': resolvedArticle.category,
    'inLanguage': 'en',
    'author': {
      '@type': 'Person',
      'name': resolvedArticle.authorName,
      'url': authorUrl,
      'jobTitle': resolvedArticle.authorRole,
      ...(authorProfile.photoUrl ? { 'image': authorProfile.photoUrl } : {})
    },
    'publisher': {
      '@type': 'Organization',
      'name': 'The GeoPacts',
      'url': siteUrl,
      'logo': {
        '@type': 'ImageObject',
        'url': publisherLogoUrl
      }
    }
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Home',
        'item': `${siteUrl}/`
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': resolvedArticle.category,
        'item': `${siteUrl}/category/${encodeURIComponent(resolvedArticle.categorySlug)}`
      },
      {
        '@type': 'ListItem',
        'position': 3,
        'name': resolvedArticle.title,
        'item': canonicalUrl
      }
    ]
  };

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(resolvedArticle.title)} | The GeoPacts</title>
  <meta name="description" content="${escapeHtml(resolvedArticle.description)}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="canonical" href="${canonicalUrl}">
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">

  <!-- Open Graph / Facebook / LinkedIn / WhatsApp -->
  <meta property="og:site_name" content="The GeoPacts">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:title" content="${escapeHtml(resolvedArticle.title)}">
  <meta property="og:description" content="${escapeHtml(resolvedArticle.description)}">
  <meta property="og:image" content="${resolvedArticle.image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeHtml(resolvedArticle.title)}">
  <meta property="article:published_time" content="${pubIso}">
  <meta property="article:modified_time" content="${modIso}">
  <meta property="article:section" content="${escapeHtml(resolvedArticle.category)}">
  <meta property="article:author" content="${authorUrl}">

  <!-- Twitter / X Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${canonicalUrl}">
  <meta name="twitter:title" content="${escapeHtml(resolvedArticle.title)}">
  <meta name="twitter:description" content="${escapeHtml(resolvedArticle.description)}">
  <meta name="twitter:image" content="${resolvedArticle.image}">
  ${twitterHandle ? `<meta name="twitter:site" content="${escapeHtml(twitterHandle)}">
  <meta name="twitter:creator" content="${escapeHtml(twitterHandle)}">` : ''}

  <!-- JSON-LD NewsArticle Schema -->
  <script type="application/ld+json">
  ${JSON.stringify(newsArticleSchema)}
  </script>
  <!-- JSON-LD BreadcrumbList Schema -->
  <script type="application/ld+json">
  ${JSON.stringify(breadcrumbSchema)}
  </script>
</head>
<body style="font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 24px;">
  <article style="max-width: 800px; margin: 0 auto; background: #ffffff; padding: 32px; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
    <span style="font-size: 12px; font-weight: 700; color: #2563eb; text-transform: uppercase; letter-spacing: 0.05em;">${escapeHtml(resolvedArticle.category)}</span>
    <h1 style="font-size: 28px; line-height: 1.3; margin: 12px 0 16px 0; font-weight: 800;">${escapeHtml(resolvedArticle.title)}</h1>
    <div style="font-size: 14px; color: #64748b; margin-bottom: 24px;">
      By <a href="${authorUrl}" style="color: #2563eb; font-weight: 600; text-decoration: none;">${escapeHtml(resolvedArticle.authorName)}</a> • Published on ${new Date(pubIso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
    </div>
    <img src="${resolvedArticle.image}" alt="${escapeHtml(resolvedArticle.title)}" width="1200" height="630" style="max-width: 100%; height: auto; border-radius: 8px; margin-bottom: 24px;" />
    <p style="font-size: 18px; line-height: 1.6; color: #334155; font-weight: 500; margin-bottom: 24px;">
      ${escapeHtml(resolvedArticle.description)}
    </p>
    <div style="font-size: 16px; line-height: 1.7; color: #1e293b;" class="article-content">
      ${sanitizedContent}
    </div>

    <!-- Related Articles Section -->
    <div style="margin-top: 36px; padding-top: 24px; border-top: 1px solid #e2e8f0;">
      <h3 style="font-size: 20px; font-weight: 700; margin: 0 0 16px 0; color: #0f172a;">Related articles</h3>
      ${relatedArticles.length > 0 ? `
      <ul style="list-style-type: none; padding: 0; margin: 0 0 20px 0;">
        ${relatedArticles.map((rel) => `
          <li style="margin-bottom: 12px;">
            <a href="${siteUrl}/article/${escapeHtml(rel.slug || rel.id)}" style="color: #2563eb; text-decoration: none; font-weight: 600; font-size: 16px; line-height: 1.4;">
              ${escapeHtml(rel.title)}
            </a>
          </li>
        `).join('')}
      </ul>
      ` : `<p style="color: #64748b; font-size: 14px; margin-bottom: 20px;">No related articles found.</p>`}
      <div>
        <a href="${siteUrl}/category/${encodeURIComponent(resolvedArticle.categorySlug)}" style="display: inline-block; color: #2563eb; font-weight: 700; font-size: 15px; text-decoration: none;">
          More from ${escapeHtml(resolvedArticle.category)} &rarr;
        </a>
      </div>
    </div>

    <div style="margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
      <a href="${siteUrl}" style="color: #2563eb; text-decoration: none; font-weight: 700;">← Return to The GeoPacts</a>
    </div>
  </article>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400',
      'Vary': 'User-Agent'
    }
  });
}

/**
 * Prerendered homepage for legitimate search/social bots.
 * Humans never see this (middleware only routes bot user-agents here);
 * it gives crawlers the site title/description, canonical, OG tags and
 * links to the latest published articles instead of an empty SPA shell.
 */
export async function handleHomepagePrerender(
  env: Env,
  request?: Request | { url: string }
): Promise<Response> {
  const origin = request?.url ? new URL(request.url).origin : '';
  const siteUrl = (env.SITE_URL || '').trim().replace(/\/+$/, '') || origin || 'https://geonews-w9j.pages.dev';
  const twitterHandle = (env.TWITTER_HANDLE || '').trim();
  const title = 'The GeoPacts – Global Geopolitics, Economy & World Affairs';
  const description = 'The GeoPacts is an independent news and intelligence publication covering world affairs, geopolitics, global economy, diplomacy, and strategic analysis.';
  const ogImage = `${siteUrl}/og-default.jpg`;

  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const supabaseKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;

  let articles: Array<{ id: string; slug: string; title: string; excerpt?: string; category?: string; category_slug?: string; published_at?: string }> = [];
  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data } = await supabase
        .from('articles')
        .select('id, slug, title, excerpt, category, category_slug, published_at')
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(20);
      if (Array.isArray(data)) {
        articles = data;
      }
    } catch (err) {
      console.warn('[renderHome] Failed to query latest articles:', err);
    }
  }

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        'name': 'The GeoPacts',
        'url': `${siteUrl}/`,
        'logo': { '@type': 'ImageObject', 'url': ogImage }
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        'url': `${siteUrl}/`,
        'name': 'The GeoPacts',
        'description': description,
        'publisher': { '@id': `${siteUrl}/#organization` }
      }
    ]
  };

  const articleItems = articles.map((a) => {
    const href = `${siteUrl}/article/${escapeHtml(a.slug || a.id)}`;
    const date = a.published_at
      ? new Date(a.published_at).toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
      : '';
    return `      <li style="margin-bottom: 20px;">
        ${a.category ? `<span style="font-size: 12px; font-weight: 700; color: #dc2626; text-transform: uppercase; letter-spacing: 0.05em;">${escapeHtml(a.category)}</span><br>` : ''}
        <a href="${href}" style="color: #0f172a; text-decoration: none; font-weight: 700; font-size: 18px; line-height: 1.4;">${escapeHtml(a.title)}</a>
        ${date ? `<br><time datetime="${escapeHtml(a.published_at || '')}" style="font-size: 13px; color: #64748b;">${escapeHtml(date)}</time>` : ''}
        ${a.excerpt ? `<p style="margin: 6px 0 0 0; font-size: 15px; line-height: 1.6; color: #334155;">${escapeHtml(a.excerpt)}</p>` : ''}
      </li>`;
  }).join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="canonical" href="${siteUrl}/">
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">

  <meta property="og:site_name" content="The GeoPacts">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${siteUrl}/">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="The GeoPacts — Modern Global News &amp; Geopolitics Journal">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${siteUrl}/">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${ogImage}">
  ${twitterHandle ? `<meta name="twitter:site" content="${escapeHtml(twitterHandle)}">
  <meta name="twitter:creator" content="${escapeHtml(twitterHandle)}">` : ''}

  <script type="application/ld+json">
  ${JSON.stringify(websiteSchema)}
  </script>
</head>
<body style="font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 24px;">
  <main style="max-width: 800px; margin: 0 auto; background: #ffffff; padding: 32px; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
    <h1 style="font-size: 32px; line-height: 1.25; margin: 0 0 12px 0; font-weight: 800;">The GeoPacts</h1>
    <p style="font-size: 17px; line-height: 1.6; color: #334155; margin: 0 0 20px 0;">${escapeHtml(description)}</p>
    <nav style="margin-bottom: 28px; display: flex; gap: 14px; flex-wrap: wrap;">
      <a href="${siteUrl}/category/world" style="color: #2563eb; font-weight: 600; text-decoration: none;">World</a>
      <a href="${siteUrl}/category/geopolitics" style="color: #2563eb; font-weight: 600; text-decoration: none;">Geopolitics</a>
      <a href="${siteUrl}/category/geoeconomy" style="color: #2563eb; font-weight: 600; text-decoration: none;">GeoEconomy</a>
      <a href="${siteUrl}/category/diplomacy" style="color: #2563eb; font-weight: 600; text-decoration: none;">Diplomacy</a>
      <a href="${siteUrl}/category/conflict" style="color: #2563eb; font-weight: 600; text-decoration: none;">Conflict</a>
      <a href="${siteUrl}/about" style="color: #2563eb; font-weight: 600; text-decoration: none;">About Us</a>
      <a href="${siteUrl}/editorial-policy" style="color: #2563eb; font-weight: 600; text-decoration: none;">Editorial Policy</a>
      <a href="${siteUrl}/contact" style="color: #2563eb; font-weight: 600; text-decoration: none;">Contact</a>
    </nav>
    <h2 style="font-size: 22px; font-weight: 800; margin: 0 0 18px 0;">Latest articles</h2>
    ${articles.length > 0 ? `<ul style="list-style-type: none; padding: 0; margin: 0;">
${articleItems}
    </ul>` : '<p style="color: #64748b;">Latest articles are available on the homepage.</p>'}
  </main>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400',
      'Vary': 'User-Agent'
    }
  });
}
