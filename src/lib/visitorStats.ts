/**
 * The GeoPacts - Visitor stats (own counter, alongside GA4)
 *
 * trackPageview() sends one lightweight beacon per article open /
 * homepage view to /api/track, deduped per browser session. Signed-in
 * newsroom users are not counted (admin preview). Counts start from
 * the day tracking shipped — there is no historical data.
 *
 * fetchVisitorStats() reads the daily totals the endpoint maintains in
 * site_settings config.stats, for the Admin Dashboard tab.
 */

import { getSupabaseClient } from './supabase';

export interface DailyStat {
  total: number;
  home: number;
  articles: Record<string, number>;
  sources: Record<string, number>;
}

/** Where this session arrived from, classified once and kept for the
 * session so article clicks from the homepage keep the entry source. */
function sessionSource(): string {
  try {
    const saved = sessionStorage.getItem('geopacts_source');
    if (saved) return saved;
    let source = 'direct';
    const utm = new URLSearchParams(window.location.search).get('utm_source') || '';
    const ref = document.referrer || '';
    const hay = `${utm} ${ref}`.toLowerCase();
    if (/google\./.test(hay) || utm.toLowerCase() === 'google') source = 'google';
    else if (/bing\.com/.test(hay) || utm.toLowerCase() === 'bing') source = 'bing';
    else if (/threads\.(net|com)/.test(hay) || utm.toLowerCase() === 'threads') source = 'threads';
    else if (/facebook\.com|fb\.com|m\.facebook/.test(hay) || utm.toLowerCase() === 'facebook') source = 'facebook';
    else if (/instagram\.com/.test(hay) || utm.toLowerCase() === 'instagram') source = 'instagram';
    else if (/(twitter\.com|x\.com|t\.co)/.test(hay) || utm.toLowerCase() === 'x') source = 'x';
    else if (ref) {
      try {
        source = new URL(ref).hostname === window.location.hostname ? 'direct' : 'other';
      } catch { source = 'other'; }
    }
    sessionStorage.setItem('geopacts_source', source);
    return source;
  } catch {
    return 'direct';
  }
}

export type VisitorStatsMap = Record<string, DailyStat>;

function isSignedInNewsroomUser(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
        const raw = localStorage.getItem(key);
        if (raw && raw.length > 20) return true;
      }
    }
  } catch {
    // storage unavailable — count the view
  }
  return false;
}

/** One beacon per article (or homepage) per session. Fire-and-forget. */
export function trackPageview(slug: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (isSignedInNewsroomUser()) return;

    const dedupeKey = `geopacts_tracked_${slug || 'home'}`;
    if (sessionStorage.getItem(dedupeKey)) return;
    sessionStorage.setItem(dedupeKey, '1');

    const source = sessionSource();
    const payload = JSON.stringify(slug ? { slug, source } : { home: true, source });
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      if (navigator.sendBeacon('/api/track', blob)) return;
    }
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true
    }).catch(() => {});
  } catch {
    // tracking must never break reading
  }
}

/** Daily totals from site_settings config.stats (public read, RLS). */
export async function fetchVisitorStats(): Promise<VisitorStatsMap> {
  const supabase = getSupabaseClient();
  if (!supabase) return {};
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('config')
      .eq('id', 'primary')
      .maybeSingle();
    if (error || !data) return {};
    const config =
      (typeof data.config === 'string' ? JSON.parse(data.config) : data.config) || {};
    const stats = config.stats;
    if (!stats || typeof stats !== 'object') return {};
    const out: VisitorStatsMap = {};
    for (const [day, raw] of Object.entries<any>(stats)) {
      if (!raw || typeof raw !== 'object') continue;
      out[day] = {
        total: Number(raw.total) || 0,
        home: Number(raw.home) || 0,
        articles:
          raw.articles && typeof raw.articles === 'object' ? raw.articles : {},
        sources:
          raw.sources && typeof raw.sources === 'object' ? raw.sources : {}
      };
    }
    return out;
  } catch {
    return {};
  }
}

/** Asia/Rangoon (UTC+06:30) calendar day key, YYYY-MM-DD. */
export function rangoonDayKey(offsetDays: number = 0): string {
  const now = new Date(Date.now() + 6.5 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}
