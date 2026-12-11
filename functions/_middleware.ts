import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from './types';
import { handleArticlePrerender, handleHomepagePrerender } from './utils/renderArticle.ts';
import { checkRateLimit, buildRateLimitResponse } from './utils/rateLimit.ts';

// Legitimate search engines, social platforms, and search console inspection tools that must NEVER be blocked
const ALLOWED_BOTS = /googlebot|google-inspectiontool|bingbot|bingpreview|facebookexternalhit|twitterbot|linkedinbot|whatsapp|slackbot|discordbot|telegrambot|redditbot|applebot|yandexbot|duckduckbot|baiduspider|qwantify|pinterest|vkshare|facebot/i;

// Scrapers and automated scripting clients to block on /article/* and /api/*
const SCRAPER_REGEX = /python-requests|scrapy|curl|wget|httpclient|go-http-client|libwww|java\/|okhttp|aiohttp|node-fetch|axios/i;

// General search engine / spider pattern for bot prerendering
const GENERAL_BOT_REGEX = /bot|crawler|spider/i;

const CSP_REPORT_ONLY_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.adsterra.com https://*.doubleclick.net https://alwingulla.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' https:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.adsterra.com",
  "frame-src 'self' https://challenges.cloudflare.com https://www.youtube.com https://player.vimeo.com https://*.doubleclick.net https://googleads.g.doubleclick.net https://*.googlesyndication.com https://tpc.googlesyndication.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
  "report-uri /api/csp-report",
  "report-to csp-endpoint"
].join('; ');

function applySecurityHeaders(headers: Headers): void {
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-XSS-Protection', '1; mode=block');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  headers.set('X-Permitted-Cross-Domain-Policies', 'none');
  headers.set('Content-Security-Policy-Report-Only', CSP_REPORT_ONLY_HEADER);
  headers.set('Reporting-Endpoints', 'csp-endpoint="/api/csp-report"');
}

// Suspicious URL traversal & probe pattern detection
const MALICIOUS_PATH_PATTERN = /(?:\.\.|\/\.\/|%2e%2e|%2f\.\.|%00|\0|\\x00|\/etc\/passwd|\.env|\.git)/i;

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const userAgent = (context.request.headers.get('user-agent') || '').trim();

  // 0. Gracefully block malicious traversal probes or null byte injection
  if (MALICIOUS_PATH_PATTERN.test(url.pathname) || MALICIOUS_PATH_PATTERN.test(url.search)) {
    const badReqHeaders = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Robots-Tag': 'noindex, nofollow, noarchive'
    });
    applySecurityHeaders(badReqHeaders);
    return new Response(JSON.stringify({ error: 'Bad Request', message: 'Malformed request path detected.' }), {
      status: 400,
      headers: badReqHeaders
    });
  }

  // 1. API Rate Limiting for /api/*
  if (url.pathname.startsWith('/api/')) {
    // Exempt /api/csp-report from standard API rate limiter (it has its own)
    if (url.pathname !== '/api/csp-report') {
      const rl = await checkRateLimit(context.request, {
        maxRequests: 120,
        windowSeconds: 60,
        prefix: 'api-general'
      });
      if (!rl.allowed) {
        return buildRateLimitResponse(rl.resetSeconds, 120);
      }
    }
  }

  // 2. Security & Bot-detection specifically for /article/*
  if (url.pathname.startsWith('/article/')) {
    // Block empty User-Agent
    if (!userAgent) {
      return new Response('Forbidden', {
        status: 403,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    const isAllowedBot = ALLOWED_BOTS.test(userAgent);

    // Block scraper user-agents, but NEVER block legitimate search/social bots
    if (SCRAPER_REGEX.test(userAgent) && !isAllowedBot) {
      return new Response('Forbidden', {
        status: 403,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    // Bot-detection: serve prerendered HTML with Cloudflare Cache API
    if (isAllowedBot || GENERAL_BOT_REGEX.test(userAgent)) {
      const rawSlug = url.pathname.replace(/^\/article\//, '').split('/')[0].split('?')[0];
      const cacheKey = `${url.origin}/article/${encodeURIComponent(rawSlug)}`;
      const cache = typeof caches !== 'undefined' ? (caches as any).default : null;

      if (cache) {
        try {
          const cached = await cache.match(cacheKey);
          if (cached) {
            return cached;
          }
        } catch {
          // ignore cache lookup error
        }
      }

      const response = await handleArticlePrerender(rawSlug, context.env, context.request);

      if (cache) {
        try {
          if (response.status === 200) {
            const cachedHeaders = new Headers({
              ...Object.fromEntries(response.headers.entries()),
              'Cache-Control': 'public, max-age=600, s-maxage=1800, stale-while-revalidate=86400',
              'Vary': 'User-Agent'
            });
            applySecurityHeaders(cachedHeaders);

            const cached200 = new Response(response.body, {
              status: 200,
              headers: cachedHeaders
            });
            if (context.waitUntil) {
              context.waitUntil(cache.put(cacheKey, cached200.clone()));
            } else {
              await cache.put(cacheKey, cached200.clone());
            }
            return cached200;
          } else if (response.status === 404) {
            const cachedHeaders = new Headers({
              ...Object.fromEntries(response.headers.entries()),
              'Cache-Control': 'public, max-age=60, s-maxage=60',
              'Vary': 'User-Agent'
            });
            applySecurityHeaders(cachedHeaders);

            const cached404 = new Response(response.body, {
              status: 404,
              headers: cachedHeaders
            });
            if (context.waitUntil) {
              context.waitUntil(cache.put(cacheKey, cached404.clone()));
            } else {
              await cache.put(cacheKey, cached404.clone());
            }
            return cached404;
          }
        } catch {
          // ignore cache put error
        }
      }

      const headers = new Headers(response.headers);
      headers.set('Vary', 'User-Agent');
      applySecurityHeaders(headers);
      return new Response(response.body, { status: response.status, headers });
    }
  }

  // 3. Homepage bot prerender: legitimate search/social bots requesting /
  // get prerendered HTML (title, canonical, OG tags, latest article links)
  // instead of the empty SPA shell. Human visitors are unaffected.
  if (url.pathname === '/' && userAgent && (ALLOWED_BOTS.test(userAgent) || GENERAL_BOT_REGEX.test(userAgent))) {
    const cacheKey = `${url.origin}/__bot_homepage__`;
    const cache = typeof caches !== 'undefined' ? (caches as any).default : null;

    if (cache) {
      try {
        const cached = await cache.match(cacheKey);
        if (cached) {
          return cached;
        }
      } catch {
        // ignore cache lookup error
      }
    }

    const response = await handleHomepagePrerender(context.env, context.request);
    const headers = new Headers(response.headers);
    headers.set('Vary', 'User-Agent');
    applySecurityHeaders(headers);
    const botResponse = new Response(response.body, { status: response.status, headers });

    if (cache && botResponse.status === 200) {
      try {
        if (context.waitUntil) {
          context.waitUntil(cache.put(cacheKey, botResponse.clone()));
        } else {
          await cache.put(cacheKey, botResponse.clone());
        }
      } catch {
        // ignore cache put error
      }
    }

    return botResponse;
  }

  // Normal human visitors fall through to the SPA client
  const res = await context.next();
  const headers = new Headers(res.headers);
  if (url.pathname.startsWith('/article/') || url.pathname === '/') {
    headers.set('Vary', 'User-Agent');
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  }
  applySecurityHeaders(headers);

  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers
  });
};
