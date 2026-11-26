import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from '../types';
import { purgeEdgeCache } from '../utils/cachePurge.ts';
import { verifyAdminRequest } from '../utils/auth.ts';
import { checkRateLimit, buildRateLimitResponse } from '../utils/rateLimit.ts';
import { validatePurgePayload } from '../utils/validation.ts';

const MAX_PURGE_URLS = 50;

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
  // 1. Rate limiting: max 20 purge requests per minute per IP
  const rl = await checkRateLimit(context.request, {
    maxRequests: 20,
    windowSeconds: 60,
    prefix: 'api-purge'
  });
  if (!rl.allowed) {
    return buildRateLimitResponse(rl.resetSeconds);
  }

  // 2. Strict Authentication & Authorization: requires active admin with aal2 verification
  const authResult = await verifyAdminRequest(context.request, context.env, {
    requireAal2: true
  });
  if (!authResult.success) {
    return jsonResponse({ error: authResult.error }, authResult.status || 401);
  }

  const siteUrl = (context.env.SITE_URL || '').trim().replace(/\/+$/, '') || new URL(context.request.url).origin;
  let siteHost = '';
  try {
    siteHost = new URL(siteUrl).host.toLowerCase();
  } catch {
    siteHost = siteUrl.replace(/^https?:\/\//, '').split('/')[0].toLowerCase();
  }

  try {
    const rawBody = (await context.request.json().catch(() => ({}))) as Record<string, any>;
    const validation = validatePurgePayload(rawBody);
    if (!validation.valid || !validation.data) {
      return jsonResponse({ error: validation.error || 'Invalid request payload.' }, 400);
    }

    const { slug, urls, url } = validation.data;

    let targetUrls: string[] = [];
    if (Array.isArray(urls)) {
      targetUrls = urls;
    } else if (typeof url === 'string' && url.trim()) {
      targetUrls = [url.trim()];
    }

    if (targetUrls.length > MAX_PURGE_URLS) {
      return jsonResponse({
        error: `Purge limit exceeded: Maximum ${MAX_PURGE_URLS} URLs allowed per request.`
      }, 400);
    }

    // Host validation
    for (const rawUrl of targetUrls) {
      try {
        const parsed = new URL(rawUrl);
        if (siteHost && parsed.host.toLowerCase() !== siteHost) {
          return jsonResponse({
            error: `Rejected: URL host does not match configured site host.`
          }, 400);
        }
      } catch {
        return jsonResponse({ error: `Rejected: Invalid URL format.` }, 400);
      }
    }

    const purged = await purgeEdgeCache(siteUrl, slug, targetUrls);

    return jsonResponse({
      success: true,
      purgedCount: purged.length,
      purged
    }, 200);
  } catch {
    return jsonResponse({
      error: 'Failed to purge edge cache.'
    }, 500);
  }
};

export const onRequest: PagesFunction<Env> = async (context) => {
  if (context.request.method === 'POST') {
    return onRequestPost(context);
  }
  return new Response(JSON.stringify({ error: 'Method not allowed. Use POST to purge edge cache.' }), {
    status: 405,
    headers: {
      'Allow': 'POST',
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
};
