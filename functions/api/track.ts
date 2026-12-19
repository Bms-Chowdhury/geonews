/**
 * The GeoPacts - Lightweight pageview tracking (visitor stats)
 *
 * POST /api/track  { slug: string }  -> article view
 * POST /api/track  { home: true }    -> homepage view
 *
 * Increments articles.views for the slug and maintains daily totals in
 * public.site_settings config.stats:
 *   { "2026-12-14": { total: n, home: n, articles: { slug: n } } }
 * Days older than 60 are pruned. No schema change.
 *
 * Writes need SUPABASE_SERVICE_ROLE_KEY in the Pages environment (RLS
 * blocks anon writes). If the key is missing and the anon write is
 * rejected, this returns 503 instead of pretending to count.
 * Counts start from the day this ships; there is no historical data.
 * Read-modify-write: under heavy concurrency a count can be lost —
 * acceptable for an editorial stats view, GA4 remains the source of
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

/** Category of an API key by prefix only — never the value itself. */
function keyCategory(key: string): string {
  if (!key) return 'none';
  if (key.startsWith('sb_secret_')) return 'sb_secret';
  if (key.startsWith('sb_publishable_')) return 'sb_publishable';
  if (key.startsWith('eyJ')) return 'eyJ';
  return 'other';
}

function todayKey(): string {
  // Asia/Rangoon (UTC+06:30) calendar day, matching the newsroom's day.
  const now = new Date(Date.now() + 6.5 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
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

  const isHome = body.home === true;
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
  if (!isHome && !SLUG_RE.test(slug)) {
    return jsonResponse({ ok: false, error: 'Invalid slug.' }, 400);
  }

  const urlSource = cleanEnv(context.env.SUPABASE_URL)
    ? 'SUPABASE_URL'
    : cleanEnv(context.env.VITE_SUPABASE_URL)
      ? 'VITE_SUPABASE_URL'
      : 'none';
  const supabaseUrl = (
    cleanEnv(context.env.SUPABASE_URL) || cleanEnv(context.env.VITE_SUPABASE_URL)
  ).replace(/\/+$/, '');
  const serviceKey =
    cleanEnv(context.env.SUPABASE_SERVICE_ROLE_KEY) || cleanEnv(context.env.SUPABASE_SECRET_KEY);
  const supabaseKey =
    serviceKey || cleanEnv(context.env.SUPABASE_ANON_KEY) || cleanEnv(context.env.VITE_SUPABASE_ANON_KEY);

  // Safe diagnostics for 503s: presence/prefix-category/host only,
  // never any key value. Lets us tell "env var never reached the
  // deployment" apart from "wrong key type" apart from "RLS/grant".
  let supabaseHost = 'invalid-url';
  try {
    supabaseHost = supabaseUrl ? new URL(supabaseUrl).host : 'none';
  } catch {
    /* keep invalid-url */
  }
  const diag: Record<string, any> = {
    service_key_present: Boolean(serviceKey),
    service_key_type: keyCategory(serviceKey),
    key_used_type: keyCategory(supabaseKey),
    supabase_host: supabaseHost,
    url_source: urlSource
  };
  const errDiag = (err: any, rows?: number) => ({
    ...diag,
    supabase_error_code: err?.code || null,
    supabase_error_message: err?.message ? String(err.message).slice(0, 200) : null,
    rows_affected: rows ?? null
  });

  if (!supabaseUrl || !supabaseKey) {
    return jsonResponse({ ok: false, error: 'Tracking not configured.', diag }, 503);
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  try {
    // 1. Article view: bump articles.views (published articles only).
    if (!isHome) {
      const { data: article, error: readErr } = await supabase
        .from('articles')
        .select('id, views, status')
        .eq('slug', slug)
        .maybeSingle();
      if (readErr || !article || article.status !== 'published') {
        return jsonResponse({ ok: false, error: 'Article not found.' }, 404);
      }
      const { data: updated, error: updErr } = await supabase
        .from('articles')
        .update({ views: (article.views || 0) + 1 })
        .eq('id', article.id)
        .select('id');
      if (updErr || !updated || updated.length === 0) {
        // RLS blocked the write (no service-role key in env).
        return jsonResponse(
          { ok: false, error: 'Tracking write blocked.', diag: errDiag(updErr, updated?.length ?? 0) },
          503
        );
      }
    }

    // 2. Daily totals in site_settings config.stats (merged, never clobber).
    const { data: settings, error: setErr } = await supabase
      .from('site_settings')
      .select('config')
      .eq('id', 'primary')
      .maybeSingle();
    if (setErr || !settings) {
      return jsonResponse(
        { ok: false, error: 'Settings row not found.', diag: errDiag(setErr, settings ? 1 : 0) },
        503
      );
    }
    const config =
      (typeof settings.config === 'string' ? JSON.parse(settings.config) : settings.config) || {};
    const stats: Record<string, any> =
      config.stats && typeof config.stats === 'object' ? { ...config.stats } : {};

    const day = todayKey();
    const entry =
      stats[day] && typeof stats[day] === 'object'
        ? { ...stats[day], articles: { ...(stats[day].articles || {}) } }
        : { total: 0, home: 0, articles: {} };
    entry.total = (entry.total || 0) + 1;
    if (isHome) {
      entry.home = (entry.home || 0) + 1;
    } else {
      entry.articles[slug] = (entry.articles[slug] || 0) + 1;
    }
    stats[day] = entry;

    // Prune days older than 60.
    const cutoff = new Date(Date.now() + 6.5 * 60 * 60 * 1000 - 60 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    for (const key of Object.keys(stats)) {
      if (key < cutoff) delete stats[key];
    }

    const { data: saved, error: saveErr } = await supabase
      .from('site_settings')
      .update({ config: { ...config, stats } })
      .eq('id', 'primary')
      .select('id');
    if (saveErr || !saved || saved.length === 0) {
      return jsonResponse(
        { ok: false, error: 'Tracking write blocked.', diag: errDiag(saveErr, saved?.length ?? 0) },
        503
      );
    }

    return jsonResponse({ ok: true, day, total: entry.total }, 200);
  } catch (e: any) {
    return jsonResponse(
      {
        ok: false,
        error: 'Tracking failed.',
        diag: { ...diag, exception: e?.message ? String(e.message).slice(0, 200) : 'unknown' }
      },
      500
    );
  }
};
