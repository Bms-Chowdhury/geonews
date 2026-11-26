import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from '../types';
import { purgeEdgeCache } from '../utils/cachePurge.ts';
import { verifyAdminRequest } from '../utils/auth.ts';
import { checkRateLimit, buildRateLimitResponse, getClientIp } from '../utils/rateLimit.ts';
import { validateNotifyIndexPayload } from '../utils/validation.ts';
import { verifyTurnstileToken } from '../utils/turnstile.ts';

const MAX_URLS_PER_SUBMISSION = 50;

function jsonResponse(data: Record<string, any>, status: number = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow, noarchive'
    }
  });
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  // 1. Rate limiting: max 10 IndexNow submissions per minute per IP
  const rl = await checkRateLimit(context.request, {
    maxRequests: 10,
    windowSeconds: 60,
    prefix: 'notify-index'
  });
  if (!rl.allowed) {
    return buildRateLimitResponse(rl.resetSeconds);
  }

  // 2. Strict Authentication and Authorization: requires active admin/super_admin with aal2 verification
  const authResult = await verifyAdminRequest(context.request, context.env, {
    requireAal2: true
  });
  if (!authResult.success) {
    return jsonResponse({ error: authResult.error }, authResult.status || 401);
  }

  // 3. Validate SITE_URL and extract canonical host
  const siteUrl = (context.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (!siteUrl) {
    return jsonResponse({ error: 'Server configuration error: SITE_URL environment variable is not defined.' }, 500);
  }

  let siteHost = '';
  try {
    siteHost = new URL(siteUrl).host.toLowerCase();
  } catch {
    siteHost = siteUrl.replace(/^https?:\/\//, '').split('/')[0].toLowerCase();
  }

  if (!siteHost) {
    return jsonResponse({ error: 'Server configuration error: Unable to determine SITE_URL host.' }, 500);
  }

  // 4. Resolve INDEXNOW_KEY (using environment variable with verified key file fallback)
  const indexNowKey = (context.env.INDEXNOW_KEY || '').trim() || 'f8a4e391b6c74d28a5e01f2c98d7e6a5';

  try {
    const rawBody = (await context.request.json().catch(() => ({}))) as Record<string, any>;
    const validation = validateNotifyIndexPayload(rawBody);
    if (!validation.valid || !validation.data) {
      return jsonResponse({ error: validation.error || 'Invalid request payload.' }, 400);
    }

    const { url, urls, slug, turnstileToken } = validation.data;

    // Optional Turnstile Bot Verification (if TURNSTILE_SECRET_KEY is configured)
    if (context.env.TURNSTILE_SECRET_KEY) {
      const clientIp = getClientIp(context.request);
      const turnstileRes = await verifyTurnstileToken(turnstileToken, context.env.TURNSTILE_SECRET_KEY, clientIp);
      if (!turnstileRes.success) {
        return jsonResponse({ error: turnstileRes.error || 'Bot verification failed.' }, 403);
      }
    }

    let targetUrls: string[] = [];

    if (Array.isArray(urls) && urls.length > 0) {
      targetUrls = urls;
    } else if (typeof url === 'string' && url.trim()) {
      targetUrls = [url.trim()];
    } else if (typeof slug === 'string' && slug.trim()) {
      targetUrls = [`${siteUrl}/article/${slug.trim()}`];
    } else {
      targetUrls = [`${siteUrl}/`];
    }

    // 5. Array size limit: reject requests with > 50 URLs
    if (targetUrls.length > MAX_URLS_PER_SUBMISSION) {
      return jsonResponse({
        error: `Submission limit exceeded: Maximum ${MAX_URLS_PER_SUBMISSION} URLs allowed per request.`
      }, 400);
    }

    // 6. Host Validation: Only accept URLs whose host strictly equals SITE_URL's host, reject everything else
    for (const rawUrl of targetUrls) {
      try {
        const parsed = new URL(rawUrl);
        if (parsed.host.toLowerCase() !== siteHost) {
          return jsonResponse({
            error: `Rejected: URL host does not match configured site host.`
          }, 400);
        }
      } catch {
        return jsonResponse({ error: `Rejected: Invalid URL format.` }, 400);
      }
    }

    const keyLocation = `${siteUrl}/${indexNowKey}.txt`;

    const indexNowPayload = {
      host: siteHost,
      key: indexNowKey,
      keyLocation,
      urlList: targetUrls
    };

    // 7. Dispatch search engine indexing notifications
    // A. IndexNow / Bing API (instant crawl cue for Bing, Yandex, Seznam, Naver)
    const indexNowEndpoints = [
      'https://api.indexnow.org/indexnow',
      'https://www.bing.com/indexnow'
    ];

    const indexNowPromises = indexNowEndpoints.map((ep) =>
      fetch(ep, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(indexNowPayload)
      }).then(async (res) => ({
        target: 'IndexNow',
        endpoint: ep,
        status: res.status,
        statusText: res.statusText
      })).catch((err) => ({
        target: 'IndexNow',
        endpoint: ep,
        status: 0,
        statusText: String(err?.message || 'Network error')
      }))
    );

    // B. Google WebSub Hub (PubSubHubbub) - Google News real-time RSS discovery hub
    const webSubForm = new URLSearchParams();
    webSubForm.append('hub.mode', 'publish');
    webSubForm.append('hub.url', `${siteUrl}/feed.xml`);

    const googleWebSubPromise = fetch('https://pubsubhubbub.appspot.com/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: webSubForm.toString()
    }).then(async (res) => ({
      target: 'GoogleWebSub',
      endpoint: 'https://pubsubhubbub.appspot.com/',
      status: res.status,
      statusText: res.statusText
    })).catch((err) => ({
      target: 'GoogleWebSub',
      endpoint: 'https://pubsubhubbub.appspot.com/',
      status: 0,
      statusText: String(err?.message || 'Network error')
    }));

    // C. Google Sitemap & News Sitemap Indexing Pings
    const googleSitemapEndpoints = [
      `https://www.google.com/ping?sitemap=${encodeURIComponent(`${siteUrl}/sitemap.xml`)}`,
      `https://www.google.com/ping?sitemap=${encodeURIComponent(`${siteUrl}/news-sitemap.xml`)}`
    ];

    const googlePingPromises = googleSitemapEndpoints.map((ep) =>
      fetch(ep, {
        method: 'GET',
        headers: { 'User-Agent': 'TheGeoPacts-Indexer/1.0' }
      }).then(async (res) => ({
        target: 'GooglePing',
        endpoint: ep,
        status: res.status,
        statusText: res.statusText
      })).catch((err) => ({
        target: 'GooglePing',
        endpoint: ep,
        status: 0,
        statusText: String(err?.message || 'Network error')
      }))
    );

    const indexingResults = await Promise.allSettled([
      ...indexNowPromises,
      googleWebSubPromise,
      ...googlePingPromises
    ]);

    const results = indexingResults.map((r) => r.status === 'fulfilled' ? r.value : { status: 0, statusText: 'Rejected' });

    // 8. Purge Cloudflare edge cache for article API, lists, bot pages, and dynamic sitemaps
    const purgedUrls = await purgeEdgeCache(siteUrl, slug, targetUrls);

    return jsonResponse({
      success: true,
      submittedUrls: targetUrls,
      host: siteHost,
      indexNowKeyConfigured: Boolean(indexNowKey),
      purgedUrls,
      results
    }, 200);
  } catch (err: any) {
    return jsonResponse({
      error: 'Failed to notify search engine indexing APIs.',
      details: err?.message
    }, 500);
  }
};

export const onRequest: PagesFunction<Env> = async (context) => {
  if (context.request.method === 'POST') {
    return onRequestPost(context);
  }
  return new Response(JSON.stringify({ error: 'Method not allowed. Use POST to submit URLs to IndexNow.' }), {
    status: 405,
    headers: {
      'Allow': 'POST',
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
};
