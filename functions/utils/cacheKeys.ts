/**
 * Cloudflare Cache API (caches.default) Key Normalization Utility
 * 
 * Objectives:
 * 1. Prevent Cache-Busting Denial of Service (DoS): Strip irrelevant, arbitrary, or malicious
 *    query parameters (e.g. ?bust=123, ?utm_source=..., ?rand=...) so they resolve to the exact
 *    same canonical edge cache entry.
 * 2. Deterministic Representation: Ensure all query parameters that alter the database query
 *    (category, limit) are validated, clamped, and serialized in consistent, sorted order.
 * 3. Cache Collision Prevention: Clearly namespace article lists vs single article details.
 * 4. Auth-Aware Isolation: Verify whether incoming requests carry authorization headers.
 */

export const SLUG_REGEX = /^[a-z0-9-]+$/;
export const CATEGORY_REGEX = /^[a-z0-9-]+$/;

/**
 * All supported categories recognized by the application and Supabase schema.
 * Enforces a strict closed set to guarantee deterministic edge caching and invalidation.
 */
export const SUPPORTED_CATEGORIES = [
  'all',
  'world',
  'geopolitics',
  'geoeconomy',
  'diplomacy',
  'conflict'
] as const;

export type SupportedCategory = typeof SUPPORTED_CATEGORIES[number];

export const MIN_LIMIT = 1;
export const MAX_LIMIT = 50;
export const DEFAULT_LIMIT = 20;

/**
 * Normalizes and validates the category filter parameter against supported categories.
 * Accepts only lowercase alphanumeric characters and hyphens matching supported categories.
 * If empty, missing, 'all', or unrecognized, securely normalizes to 'all'.
 */
export function normalizeCategory(rawCategory: string | null | undefined): SupportedCategory {
  if (!rawCategory) return 'all';
  const trimmed = rawCategory.trim().toLowerCase();
  if (trimmed === '' || trimmed === 'all') {
    return 'all';
  }
  if ((SUPPORTED_CATEGORIES as readonly string[]).includes(trimmed)) {
    return trimmed as SupportedCategory;
  }
  return 'all';
}

/**
 * Normalizes and clamps the limit parameter to range [1, 50].
 * Default is 20.
 */
export function normalizeLimit(rawLimit: string | number | null | undefined, defaultLimit: number = DEFAULT_LIMIT): number {
  if (typeof rawLimit === 'number') {
    if (isNaN(rawLimit)) return defaultLimit;
    return Math.max(MIN_LIMIT, Math.min(Math.floor(rawLimit), MAX_LIMIT));
  }
  if (!rawLimit) return defaultLimit;
  const parsed = parseInt(String(rawLimit).trim(), 10);
  if (isNaN(parsed)) return defaultLimit;
  return Math.max(MIN_LIMIT, Math.min(parsed, MAX_LIMIT));
}

/**
 * Normalizes and validates an article slug.
 * Returns lowercase slug if valid, or empty string if invalid.
 */
export function normalizeSlug(rawSlug: string | null | undefined): string {
  if (!rawSlug) return '';
  const trimmed = rawSlug.trim().toLowerCase();
  if (!SLUG_REGEX.test(trimmed)) {
    return '';
  }
  return trimmed;
}

/**
 * Builds a deterministic, normalized cache key for article lists (/api/articles).
 * Ignores all non-functional query parameters.
 * 
 * @param origin The request origin URL (e.g., https://geopacts.com)
 * @param category Raw or normalized category parameter
 * @param limit Raw or normalized limit parameter
 * @returns Fully qualified canonical URL string
 */
export function buildArticlesCacheKey(
  origin: string,
  category?: string | null,
  limit?: string | number | null
): string {
  const cleanOrigin = (origin || '').trim().replace(/\/+$/, '');
  const cat = normalizeCategory(category);
  const lim = normalizeLimit(limit, DEFAULT_LIMIT);

  // Deterministic parameter serialization
  const canonicalUrl = new URL('/api/articles', cleanOrigin || 'http://localhost:3000');
  canonicalUrl.searchParams.set('category', cat);
  canonicalUrl.searchParams.set('limit', String(lim));

  return canonicalUrl.toString();
}

/**
 * Generates the complete, finite set of all canonical cache keys that the article list API can generate.
 * Covers every supported category across every clamped limit (1 to 50), plus legacy/unparameterized endpoints.
 * 
 * @param origin The request origin URL
 * @returns Array of canonical cache key URLs
 */
export function getAllArticlesListCacheKeys(origin: string): string[] {
  const cleanOrigin = (origin || '').trim().replace(/\/+$/, '') || 'http://localhost:3000';
  const keys: string[] = [];

  for (const cat of SUPPORTED_CATEGORIES) {
    for (let lim = MIN_LIMIT; lim <= MAX_LIMIT; lim++) {
      keys.push(buildArticlesCacheKey(cleanOrigin, cat, lim));
    }
  }

  // Include unparameterized / legacy aliases
  keys.push(`${cleanOrigin}/api/articles`);
  keys.push(`${cleanOrigin}/api/articles?limit=20`);

  return keys;
}


/**
 * Builds a deterministic, normalized cache key for a single article detail (/api/article/:slug).
 * Ignores all query parameters entirely.
 * 
 * @param origin The request origin URL (e.g., https://geopacts.com)
 * @param slug Raw or normalized article slug
 * @returns Fully qualified canonical URL string
 */
export function buildArticleDetailCacheKey(origin: string, slug: string): string {
  const cleanOrigin = (origin || '').trim().replace(/\/+$/, '');
  const cleanSlug = normalizeSlug(slug);

  const canonicalUrl = new URL(`/api/article/${encodeURIComponent(cleanSlug)}`, cleanOrigin || 'http://localhost:3000');
  return canonicalUrl.toString();
}

/**
 * Checks whether an incoming request contains authorization credentials
 * that must prevent reading from or writing to the shared public cache.
 */
export function isRequestAuthorized(request: Request): boolean {
  const auth = request.headers.get('Authorization') || request.headers.get('authorization');
  return Boolean(auth && auth.trim().length > 0);
}
