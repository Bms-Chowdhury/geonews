/**
 * Single source of truth for the client-side Site URL.
 * Falls back to window.location.origin if VITE_SITE_URL is not set.
 * Guaranteed no trailing slash.
 */
export function getClientSiteUrl(): string {
  const envUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return '';
}

/**
 * Returns the hostname/domain of the site (without protocol).
 */
export function getClientSiteHost(): string {
  const url = getClientSiteUrl();
  try {
    return url ? new URL(url).host : (typeof window !== 'undefined' ? window.location.host : '');
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0];
  }
}
