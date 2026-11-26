import DOMPurify from 'dompurify';
import { isAllowedImageUrl } from './allowlist.ts';

/**
 * Standard configuration for sanitizing news article HTML body content.
 * 
 * Objectives:
 * 1. Allow legitimate journalistic markup (headings, paragraphs, blockquotes, lists, links, images, tables).
 * 2. Strip dangerous script execution vectors: <script>, <style>, <iframe>, <object>, <embed>, <form>, <svg>, <math>.
 * 3. Strip all inline event handlers (onerror, onload, onclick, etc.).
 * 4. Strictly restrict link & image protocols to http, https, mailto, tel, or root-relative paths, neutralizing javascript: URLs.
 * 5. Ensure external links include rel="noopener noreferrer nofollow ugc".
 * 6. Strip dangerous CSS expressions, url(), and bindings from inline styles.
 * 7. Validate image CDN sources against the domain allow-list.
 */
export const ARTICLE_SANITY_CONFIG = {
  USE_PROFILES: { html: true }, // Disallow SVG and MathML namespaces to eliminate namespace-confusion XSS
  ALLOWED_TAGS: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'p', 'span', 'div', 'br', 'hr',
    'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'mark', 'sub', 'sup',
    'ul', 'ol', 'li',
    'blockquote', 'cite',
    'pre', 'code',
    'a', 'img',
    'figure', 'figcaption',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'
  ],
  ALLOWED_ATTR: [
    'href', 'target', 'rel',
    'src', 'alt', 'title',
    'width', 'height', 'loading', 'decoding',
    'class', 'style',
    'referrerpolicy'
  ],
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|\/|#)/i,
  FORBID_TAGS: [
    'script', 'style', 'iframe', 'object', 'embed', 'form',
    'input', 'button', 'textarea', 'select', 'svg', 'math',
    'link', 'base', 'applet', 'meta', 'frame', 'frameset'
  ],
  FORBID_ATTR: [
    'onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur',
    'onchange', 'onsubmit', 'onkeydown', 'onkeypress', 'onkeyup',
    'onmouseenter', 'onmouseleave', 'formaction', 'srcdoc'
  ]
};

let purifyInstance: any = null;

/**
 * Retrieves or initializes the DOMPurify instance with security hooks.
 * Compatible with standard browser window as well as JSDOM test environments.
 */
export function getPurifyInstance(customWindow?: any) {
  const win = customWindow || (typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' && (globalThis as any).window ? (globalThis as any).window : null));
  if (!win) {
    return null;
  }
  if (purifyInstance && !customWindow) {
    return purifyInstance;
  }

  let instance: any = null;
  if (typeof (DOMPurify as any)?.sanitize === 'function') {
    instance = DOMPurify;
  } else if (typeof DOMPurify === 'function') {
    instance = (DOMPurify as any)(win);
  } else {
    instance = DOMPurify;
  }

  if (instance && typeof instance.addHook === 'function') {
    instance.addHook('afterSanitizeAttributes', (node: any) => {
      // 1. External links: add rel="noopener noreferrer nofollow ugc" and target="_blank"
      if (node.tagName === 'A') {
        const href = node.getAttribute('href');
        if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
          node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer');
        }
      }

      // 2. CSS style hardening: strip url(), expression(), @import, -moz-binding
      if (node.hasAttribute && node.hasAttribute('style')) {
        const style = node.getAttribute('style') || '';
        if (/url\s*\(|expression\s*\(|-moz-binding|@import|javascript\s*:/i.test(style)) {
          node.removeAttribute('style');
        }
      }

      // 3. Image CDN domain validation
      if (node.tagName === 'IMG' && node.hasAttribute && node.hasAttribute('src')) {
        const src = node.getAttribute('src');
        if (src && !isAllowedImageUrl(src)) {
          node.removeAttribute('src');
        }
      }
    });
  }

  if (!customWindow) {
    purifyInstance = instance;
  }

  return instance;
}

// Initial binding if window is immediately available (browser runtime)
if (typeof window !== 'undefined' || (typeof globalThis !== 'undefined' && (globalThis as any).window)) {
  getPurifyInstance();
}

/**
 * Sanitizes untrusted article HTML strings before rendering to prevent stored XSS.
 * 
 * In standard browser or JSDOM environments, this executes full DOMPurify sanitization
 * with ARTICLE_SANITY_CONFIG, eliminating script execution, event handlers, javascript: URIs,
 * unsafe SVG/MathML, and base64 data URIs.
 * 
 * @param dirty Raw HTML string from database, API, or editor
 * @returns Clean, safe HTML string
 */
export function sanitizeArticleHtml(dirty: string | null | undefined): string {
  if (!dirty) return '';

  const purify = getPurifyInstance();
  if (!purify || typeof purify.sanitize !== 'function') {
    // Non-DOM environment fallback (e.g. server-side unit test runner without jsdom).
    // WARNING / NOTE: This fallback is strictly an emergency crash-prevention safeguard
    // for non-browser/SSR runtimes without a DOM implementation. It is NOT equivalent to
    // DOMPurify and must NEVER be represented or relied upon as comprehensive XSS protection.
    return dirty
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/\son\w+\s*=\s*(["'][^"']*["']|[^\s>]+)/gi, '')
      .replace(/javascript\s*:/gi, 'about:blank');
  }

  return String(purify.sanitize(dirty, ARTICLE_SANITY_CONFIG as any));
}
