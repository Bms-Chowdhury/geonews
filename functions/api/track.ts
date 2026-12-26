/**
 * The GeoPacts - Lightweight pageview tracking (visitor stats)
 *
 * POST /api/track  { slug: string }  -> article view
 * POST /api/track  { home: true }    -> homepage view
 *
 * Counting happens in the Supabase security-definer RPC
 * public.track_pageview (see visitor-stats-rpc.sql, run once in the
 * Supabase SQL Editor). It increments articles.views for the slug and
 * maintains daily totals in public.site_settings config.stats:
 *   { "2026-12-14": { total: n, home: n, articles: { slug: n } } }
 * Days older than 60 are pruned, using the Asia/Rangoon calendar day.
 *
 * The RPC is the only write path and can do nothing except increment
 * those counters, so this endpoint needs only the public anon key —
 * no service-role secret in the Pages environment. Until the SQL has
 * been run, the RPC does not exist and this returns 503 instead of
 * pretending to count. Counts start from the day counting first
 * works; there is no historical data. GA4 remains the source of
 * truth for analytics.
 */

import { createClient } from '@supabase/supabase-js';
import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from '../types';
import { checkRateLimit, buildRateLimitResponse } from '../utils/rateLimit.ts';

const BOT_UA =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegram|discord|preview|headless|lighthouse|pingdom|uptimerobot|curl|wget|python-requests|go-http/i;

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,199}$/i;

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

/** Trim whitespace and one pair of surrounding quotes from an env value
 * (dashboard copy-paste can add either, which silently breaks auth). */
function cleanEnv(value: string | undefined): string {
  if (!value) return '';
  let v = value.trim();
  if (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) {
    v = v.slice(1, -1).trim();
  }
  return v;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const ua = context.request.headers.get('user-agent') || '';
  if (!ua || BOT_UA.test(ua)) {
    return jsonResponse({ ok: false, ignored: 'bot' }, 200);
  }

  const rl = await checkRateLimit(context.request, {
    maxRequests: 60,
    windowSeconds: 60,
    prefix: 'track'
  });
  if (!rl.allowed) {
    return buildRateLimitResponse(rl.resetSeconds);
  }

  let body: Record<string, any> = {};
  try {
    body = (await context.request.json()) as Record<string, any>;
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON body.' }, 400);
  }

  const SOURCES = ['google', 'bing', 'facebook', 'threads', 'instagram', 'x', 'other', 'direct'];
  const source = SOURCES.includes(body.source) ? body.source : 'direct';
  const isHome = body.home === true;
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  if (!isHome && !SLUG_RE.test(slug)) {
    return jsonResponse({ ok: false, error: 'Invalid slug.' }, 400);
  }

  const supabaseUrl = (
    cleanEnv(context.env.SUPABASE_URL) || cleanEnv(context.env.VITE_SUPABASE_URL)
  ).replace(/\/+$/, '');
  const anonKey =
    cleanEnv(context.env.SUPABASE_ANON_KEY) || cleanEnv(context.env.VITE_SUPABASE_ANON_KEY);
  if (!supabaseUrl || !anonKey) {
    return jsonResponse({ ok: false, error: 'Tracking not configured.' }, 503);
  }

  const supabase = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  try {
    // New RPC signature records the traffic source; until the updated
    // SQL is run, fall back to the original signature so counting
    // never breaks.
    let { data, error } = await supabase.rpc('track_pageview', {
      p_slug: isHome ? null : slug,
      p_home: isHome,
      p_source: source
    });
    if (error && (error.code === 'PGRST202' || /p_source|function/i.test(error.message || ''))) {
      ({ data, error } = await supabase.rpc('track_pageview', {
        p_slug: isHome ? null : slug,
        p_home: isHome
      }));
    }
    if (error) {
      // Most likely the one-time SQL has not been run yet
      // (PGRST202: function not found). Say so, never fake a count.
      return jsonResponse(
        { ok: false, error: 'Tracking unavailable.', error_code: error.code || null },
        503
      );
    }

    const result = (data || {}) as Record<string, any>;
    if (result.ok !== true) {
      const status =
        result.error === 'Article not found.' ? 404 : result.error === 'Invalid slug.' ? 400 : 503;
      return jsonResponse({ ok: false, error: result.error || 'Tracking unavailable.' }, status);
    }

    return jsonResponse({ ok: true, day: result.day, total: result.total }, 200);
  } catch {
    return jsonResponse({ ok: false, error: 'Tracking failed.' }, 500);
  }
};
