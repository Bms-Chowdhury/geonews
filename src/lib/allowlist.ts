/**
 * The GeoPacts - Domain & Script Allow-List Verification
 * 
 * Enforces strict origin filtering for:
 * 1. Third-party ad scripts (AdSense, Adsterra, DoubleClick)
 * 2. External media & image hosting providers
 * 3. Prevents arbitrary script injection in ad slots or media inputs
 */

// Permitted third-party ad script host patterns
export const ALLOWED_AD_DOMAINS = [
  'pagead2.googlesyndication.com',
  'googleads.g.doubleclick.net',
  'adservice.google.com',
  'securepubads.g.doubleclick.net',
  'adsterra.com',
  'www.adsterra.com',
  'alwingulla.com'
];

export const ALLOWED_AD_DOMAIN_PATTERNS = [
  /^([a-z0-9-]+\.)?googlesyndication\.com$/i,
  /^([a-z0-9-]+\.)?doubleclick\.net$/i,
  /^([a-z0-9-]+\.)?adsterra\.com$/i,
  /^([a-z0-9-]+\.)?alwingulla\.com$/i
];

/**
 * Checks whether an external script source matches the authorized ad provider list
 */
export function isAllowedAdScriptUrl(src: string): boolean {
  if (!src) return false;
  try {
    const parsed = new URL(src, 'https://geopacts.com');
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_AD_DOMAIN_PATTERNS.some(pattern => pattern.test(host));
  } catch {
    return false;
  }
}

/**
 * Validates raw ad snippet HTML before injection or saving.
 * Rejects inline script bodies with dangerous APIs or scripts loaded from unauthorized hosts.
 */
export function validateAdSnippet(code: string): { valid: boolean; reason?: string } {
  if (!code || !code.trim()) {
    return { valid: true };
  }

  const trimmed = code.trim();

  // Disallow obvious script execution vectors like eval, Function, parent access
  const dangerousPatterns = [
    /\bwindow\.parent\b/i,
    /\bwindow\.top\b/i,
    /\bdocument\.cookie\b/i,
    /\blocalStorage\b/i,
    /\bsessionStorage\b/i,
    /\beval\s*\(/i,
    /\bnew\s+Function\s*\(/i
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(trimmed)) {
      return {
        valid: false,
        reason: 'Ad code contains forbidden client-storage or frame-escaping access patterns.'
      };
    }
  }

  // Parse scripts in snippet if in DOM environment
  if (typeof document !== 'undefined') {
    try {
      const container = document.createElement('div');
      container.innerHTML = trimmed;
      const scripts = container.querySelectorAll('script');

      for (let i = 0; i < scripts.length; i++) {
        const script = scripts[i];
        const src = script.getAttribute('src');
        if (src) {
          if (!isAllowedAdScriptUrl(src)) {
            return {
              valid: false,
              reason: `Script source domain is not on the authorized ad network allow-list: ${src}`
            };
          }
        }
      }
    } catch {
      // Ignore parse failure
    }
  }

  return { valid: true };
}

// Permitted media / image CDN domain patterns
export const ALLOWED_IMAGE_DOMAINS = [
  /^([a-z0-9-]+\.)?supabase\.co$/i,
  /^images\.unsplash\.com$/i,
  /^plus\.unsplash\.com$/i,
  /^placehold\.co$/i,
  /^([a-z0-9-]+\.)?thegeopacts\.com$/i,
  /^([a-z0-9-]+\.)?geopacts\.com$/i
];

/**
 * Validates that an image source URL comes from an authorized domain or root-relative path
 */
export function isAllowedImageUrl(url: string): boolean {
  if (!url) return false;
  const clean = url.trim();

  // Root-relative or hash paths are allowed
  if (clean.startsWith('/') || clean.startsWith('#')) {
    return !clean.startsWith('//');
  }

  // Data URLs: only standard safe raster image types (PNG, JPEG, WEBP)
  if (clean.startsWith('data:image/')) {
    return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(clean);
  }

  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_IMAGE_DOMAINS.some(pattern => pattern.test(host));
  } catch {
    return false;
  }
}
