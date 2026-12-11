/**
 * The GeoPacts - Client-Side Dynamic SEO Head Manager
 * 
 * Manages runtime updates to:
 * - document.title
 * - meta[name="description"]
 * - link[rel="canonical"]
 * - OpenGraph (og:title, og:description, og:image, og:url, og:type)
 * - Twitter (twitter:title, twitter:description, twitter:image, twitter:card, twitter:site, twitter:creator)
 * - NewsArticle Schema.org JSON-LD structured data
 * - Robots meta tag (e.g. noindex for 404 pages)
 */

import { Post } from '../types';
import { slugify } from './seoHelpers';
import { getClientSiteUrl } from './siteUrl';

let SITE_NAME = 'The GeoPacts';

/** Set by the app once the saved site settings load; head tags read the current name. */
export function setSiteName(name: string): void {
  const clean = (name || '').trim();
  if (clean) SITE_NAME = clean;
}

function defaultTitle(): string {
  return `${SITE_NAME} – Global Geopolitics, Economy & World Affairs`;
}
const DEFAULT_DESCRIPTION = 'The GeoPacts is an independent news and intelligence publication covering world affairs, geopolitics, global economy, diplomacy, and strategic analysis.';
const DEFAULT_IMAGE_PATH = '/og-default.jpg';
const LIVE_SITE_ORIGIN = 'https://geonews-w9j.pages.dev';

/**
 * Origin the page is actually served from. og/twitter image URLs must
 * resolve on the live domain, not the (not yet connected) custom domain
 * baked into VITE_SITE_URL.
 */
function imageOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return LIVE_SITE_ORIGIN;
}

/** Absolute URL of the branded default share image on the live domain. */
function defaultImage(): string {
  return `${imageOrigin()}${DEFAULT_IMAGE_PATH}`;
}

/** Make an image URL absolute (og/twitter images must be absolute). */
function resolveImage(image?: string | null): string {
  if (!image) return defaultImage();
  if (image.startsWith('/')) return `${imageOrigin()}${image}`;
  return image;
}

function getTwitterHandle(): string {
  return ((import.meta.env.VITE_TWITTER_HANDLE || import.meta.env.TWITTER_HANDLE) as string | undefined)?.trim() || '';
}

function getOrCreateMeta(nameOrProperty: string, isProperty: boolean = false): HTMLMetaElement {
  const attr = isProperty ? 'property' : 'name';
  let el = document.querySelector(`meta[${attr}="${nameOrProperty}"]`) as HTMLMetaElement;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, nameOrProperty);
    document.head.appendChild(el);
  }
  return el;
}

function setMetaContent(nameOrProperty: string, content: string, isProperty: boolean = false): void {
  const meta = getOrCreateMeta(nameOrProperty, isProperty);
  meta.setAttribute('content', content);
}

function removeMeta(nameOrProperty: string, isProperty: boolean = false): void {
  const attr = isProperty ? 'property' : 'name';
  const el = document.querySelector(`meta[${attr}="${nameOrProperty}"]`);
  if (el) {
    el.remove();
  }
}

function setCanonicalUrl(url: string): void {
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function setRobotsTag(content: string | null): void {
  const existing = document.querySelector('meta[name="robots"]');
  if (content) {
    const meta = getOrCreateMeta('robots', false);
    meta.setAttribute('content', content);
  } else if (existing) {
    existing.remove();
  }
}

function setJsonLdSchema(id: string, schema: Record<string, any> | null): void {
  const existing = document.getElementById(id);
  if (schema) {
    const script = existing || document.createElement('script');
    script.id = id;
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(schema, null, 2);
    if (!existing) {
      document.head.appendChild(script);
    }
  } else if (existing) {
    existing.remove();
  }
}

function applyTwitterMeta(title: string, description: string, image: string): void {
  setMetaContent('twitter:card', 'summary_large_image');
  setMetaContent('twitter:title', title);
  setMetaContent('twitter:description', description);
  setMetaContent('twitter:image', image);

  const twitterHandle = getTwitterHandle();
  if (twitterHandle) {
    setMetaContent('twitter:site', twitterHandle);
    setMetaContent('twitter:creator', twitterHandle);
  } else {
    removeMeta('twitter:site');
    removeMeta('twitter:creator');
  }
}

/**
 * Update head tags for an active article
 */
export function updateArticleHead(post: Post): void {
  const siteUrl = getClientSiteUrl();
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  const slug = post.slug || post.id;
  const articleUrl = `${siteUrl}/article/${slug}`;
  const imageUrl = resolveImage(post.imageUrl);
  const logoUrl = `${siteUrl}/logo.png`;

  // Title
  document.title = `${title} | ${SITE_NAME}`;

  // Descriptions & Canonical
  setMetaContent('description', description);
  setCanonicalUrl(articleUrl);
  setRobotsTag(post.robotsIndex === false ? 'noindex, nofollow' : null);

  // Open Graph
  setMetaContent('og:type', 'article', true);
  setMetaContent('og:title', title, true);
  setMetaContent('og:description', description, true);
  setMetaContent('og:url', articleUrl, true);
  setMetaContent('og:image', imageUrl, true);
  setMetaContent('og:site_name', SITE_NAME, true);

  // Twitter Cards
  applyTwitterMeta(title, description, imageUrl);

  // JSON-LD NewsArticle Schema
  const datePublished = post.publishedAt || post.createdAt || new Date().toISOString();
  const dateModified = post.updatedAt || datePublished;
  const authorName = post.author?.name || 'The GeoPacts Editorial Board';
  const authorSlug = slugify(authorName);

  const newsArticleSchema = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': articleUrl
    },
    'headline': title,
    'description': description,
    'image': [imageUrl],
    'datePublished': datePublished,
    'dateModified': dateModified,
    'author': {
      '@type': 'Person',
      'name': authorName,
      'url': `${siteUrl}/author/${authorSlug}`
    },
    'publisher': {
      '@type': 'NewsMediaOrganization',
      'name': SITE_NAME,
      'url': siteUrl || '/',
      'logo': {
        '@type': 'ImageObject',
        'url': logoUrl
      }
    },
    'articleSection': post.category || 'World',
    'keywords': Array.isArray(post.tags) ? post.tags.join(', ') : ''
  };

  setJsonLdSchema('geopacts-article-schema', newsArticleSchema);
}

/**
 * Update head tags for a category page
 */
export function updateCategoryHead(categorySlug: string, categoryName: string, categoryDescription?: string): void {
  const siteUrl = getClientSiteUrl();
  const title = `${categoryName} – Global News & Strategic Analysis | ${SITE_NAME}`;
  const description = categoryDescription || `Latest news, intelligence reports, and strategic developments in ${categoryName} on ${SITE_NAME}.`;
  const url = `${siteUrl}/category/${categorySlug}`;

  document.title = title;
  setMetaContent('description', description);
  setCanonicalUrl(url);
  setRobotsTag(null);

  setMetaContent('og:type', 'website', true);
  setMetaContent('og:title', title, true);
  setMetaContent('og:description', description, true);
  setMetaContent('og:url', url, true);
  setMetaContent('og:image', defaultImage(), true);

  applyTwitterMeta(title, description, defaultImage());

  setJsonLdSchema('geopacts-article-schema', null);
}

/**
 * Update head tags for an author page
 */
export function updateAuthorHead(authorName: string): void {
  const siteUrl = getClientSiteUrl();
  const authorSlug = slugify(authorName);
  const title = `${authorName} – Author & Editorial Contributor | ${SITE_NAME}`;
  const description = `Read geopolitical reports, analysis, and dispatches authored by ${authorName} for ${SITE_NAME}.`;
  const url = `${siteUrl}/author/${authorSlug}`;

  document.title = title;
  setMetaContent('description', description);
  setCanonicalUrl(url);
  setRobotsTag(null);

  setMetaContent('og:type', 'profile', true);
  setMetaContent('og:title', title, true);
  setMetaContent('og:description', description, true);
  setMetaContent('og:url', url, true);
  setMetaContent('og:image', defaultImage(), true);

  applyTwitterMeta(title, description, defaultImage());

  setJsonLdSchema('geopacts-article-schema', null);
}

/**
 * Update head tags for 404 Not Found page
 */
export function updateNotFoundHead(): void {
  const siteUrl = getClientSiteUrl();
  document.title = `404 - Page Not Found | ${SITE_NAME}`;
  setMetaContent('description', 'The page you requested could not be found. Explore latest global geopolitical dispatches on The GeoPacts.');
  setCanonicalUrl(`${siteUrl}/404`);
  setRobotsTag('noindex, follow');

  setMetaContent('og:type', 'website', true);
  setMetaContent('og:title', `404 - Page Not Found | ${SITE_NAME}`, true);
  setMetaContent('og:description', 'The page you requested could not be found on The GeoPacts.', true);
  setMetaContent('og:url', `${siteUrl}/404`, true);

  applyTwitterMeta(`404 - Page Not Found | ${SITE_NAME}`, 'The page you requested could not be found on The GeoPacts.', defaultImage());

  setJsonLdSchema('geopacts-article-schema', null);
}

/**
 * Reset head tags to default homepage state
 */
export function resetDefaultHead(): void {
  const siteUrl = getClientSiteUrl();
  const title = defaultTitle();
  document.title = title;
  setMetaContent('description', DEFAULT_DESCRIPTION);
  setCanonicalUrl(siteUrl || '/');
  setRobotsTag(null);

  setMetaContent('og:type', 'website', true);
  setMetaContent('og:title', title, true);
  setMetaContent('og:description', DEFAULT_DESCRIPTION, true);
  setMetaContent('og:url', siteUrl || '/', true);
  setMetaContent('og:image', defaultImage(), true);
  setMetaContent('og:site_name', SITE_NAME, true);

  applyTwitterMeta(title, DEFAULT_DESCRIPTION, defaultImage());

  setJsonLdSchema('geopacts-article-schema', null);
}

