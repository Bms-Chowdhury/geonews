import {
  buildArticleDetailCacheKey,
  getAllArticlesListCacheKeys,
  normalizeSlug
} from './cacheKeys.ts';

export interface PurgeOptions {
  slug?: string;
  id?: string;
  previousSlug?: string;
  category?: string;
  extraUrls?: string[];
}

/**
 * Edge cache purge utility for Cloudflare Cache API (caches.default).
 * Invalidates cached edge API responses and bot prerender pages.
 * 
 * Complete & Deterministic Invalidation:
 * Automatically computes and deletes every possible canonical cache key that the article-list
 * API can produce (all supported categories across all valid limits 1-50), preventing stale
 * cached lists upon new article publication or updates.
 */
export async function purgeEdgeCache(
  siteUrl: string,
  slugOrOptions?: string | PurgeOptions,
  extraUrls?: string[]
): Promise<string[]> {
  const cache = typeof caches !== 'undefined' ? (caches as any).default : null;
  if (!cache) return [];

  const normalizedSiteUrl = (siteUrl || '').trim().replace(/\/+$/, '');
  const purged: string[] = [];
  const urlsToPurge = new Set<string>();

  if (normalizedSiteUrl) {
    // 1. Articles list endpoints - purge EVERY supported category and EVERY supported limit (1..50)
    const allListKeys = getAllArticlesListCacheKeys(normalizedSiteUrl);
    for (const key of allListKeys) {
      urlsToPurge.add(key);
    }

    // 2. Specific article API endpoints and bot prerender pages
    const slugsAndIds: string[] = [];

    if (typeof slugOrOptions === 'string') {
      if (slugOrOptions.trim()) {
        slugsAndIds.push(slugOrOptions.trim());
      }
    } else if (slugOrOptions && typeof slugOrOptions === 'object') {
      if (slugOrOptions.slug && typeof slugOrOptions.slug === 'string') {
        slugsAndIds.push(slugOrOptions.slug.trim());
      }
      if (slugOrOptions.id && typeof slugOrOptions.id === 'string' && slugOrOptions.id.trim() !== slugOrOptions.slug?.trim()) {
        slugsAndIds.push(slugOrOptions.id.trim());
      }
      if (slugOrOptions.previousSlug && typeof slugOrOptions.previousSlug === 'string') {
        slugsAndIds.push(slugOrOptions.previousSlug.trim());
      }
      if (Array.isArray(slugOrOptions.extraUrls)) {
        for (const u of slugOrOptions.extraUrls) {
          if (typeof u === 'string' && u.trim()) urlsToPurge.add(u.trim());
        }
      }
    }

    for (const rawItem of slugsAndIds) {
      const cleanSlug = normalizeSlug(rawItem) || rawItem;
      if (cleanSlug) {
        urlsToPurge.add(buildArticleDetailCacheKey(normalizedSiteUrl, cleanSlug));
        urlsToPurge.add(`${normalizedSiteUrl}/api/article/${encodeURIComponent(cleanSlug)}`);
        urlsToPurge.add(`${normalizedSiteUrl}/article/${encodeURIComponent(cleanSlug)}`);
        urlsToPurge.add(`${normalizedSiteUrl}/api/article-meta?slug=${encodeURIComponent(cleanSlug)}`);
        urlsToPurge.add(`${normalizedSiteUrl}/api/article-meta?id=${encodeURIComponent(cleanSlug)}`);
      }
    }

    // 3. Dynamic sitemaps and RSS feed
    urlsToPurge.add(`${normalizedSiteUrl}/news-sitemap.xml`);
    urlsToPurge.add(`${normalizedSiteUrl}/feed.xml`);
    urlsToPurge.add(`${normalizedSiteUrl}/sitemap.xml`);
  }

  // 3. Extra URLs
  if (Array.isArray(extraUrls)) {
    for (const rawUrl of extraUrls) {
      if (typeof rawUrl === 'string' && rawUrl.trim()) {
        urlsToPurge.add(rawUrl.trim());
      }
    }
  }

  // Concurrently execute cache deletions using Promise.all
  const deletePromises = Array.from(urlsToPurge).map(async (targetUrl) => {
    try {
      await cache.delete(targetUrl);
      purged.push(targetUrl);
    } catch {
      // Safe ignore
    }
  });

  await Promise.all(deletePromises);

  return purged;
}

// Export purgeArticleCaches alias for seamless compatibility across functions and tests
export const purgeArticleCaches = purgeEdgeCache;

