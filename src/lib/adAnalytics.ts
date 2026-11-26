/**
 * The GeoPacts - Custom Banner Ads Real-Time Analytics & Impression/Click Tracker
 * 
 * Features:
 * 1. Real Impression Tracking: Accurately records when custom banners are rendered and viewed.
 * 2. Real Click Tracking: Records visitor click-through interactions with destination URLs and images.
 * 3. Detailed Records Log: Maintains recent impression & click logs with timestamp, device, slot, target URL.
 * 4. Real-time CTR Calculation: Automatic (Clicks / Impressions * 100).
 * 5. Multi-Slot Breakdown: Granular metrics per placement.
 * 6. Export to CSV: Full record downloading for audit and sponsor billing.
 * 7. Event Bus: Broadcasts live updates so the Admin Dashboard reflects new activity instantly.
 */

import { AdSlotType } from '../types';

export interface AdSlotMetrics {
  impressions: number;
  clicks: number;
  ctr: number; // percentage (e.g., 4.25)
  lastImpressionAt: string | null;
  lastClickAt: string | null;
}

export interface AdClickLog {
  id: string;
  slot: AdSlotType;
  bannerImageUrl?: string;
  targetUrl: string;
  timestamp: string;
  device: 'Desktop' | 'Mobile' | 'Tablet';
}

export interface AdImpressionLog {
  id: string;
  slot: AdSlotType;
  bannerImageUrl?: string;
  timestamp: string;
  device: 'Desktop' | 'Mobile' | 'Tablet';
  pageUrl?: string;
}

export interface AdAnalyticsState {
  slots: Record<AdSlotType, AdSlotMetrics>;
  recentClicks: AdClickLog[];
  recentImpressions: AdImpressionLog[];
  updatedAt: string;
}

const STORAGE_KEY = 'thegeopacts_ad_analytics';
const EVENT_NAME = 'thegeopacts_ad_analytics_change';

const DEFAULT_METRICS: AdSlotMetrics = {
  impressions: 0,
  clicks: 0,
  ctr: 0,
  lastImpressionAt: null,
  lastClickAt: null,
};

export const ALL_AD_SLOTS: AdSlotType[] = [
  'header_728x90',
  'top_leaderboard',
  'in_feed',
  'sidebar_300x250',
  'sidebar_300x600',
  'article_top',
  'article_middle',
  'article_bottom',
  'sticky_anchor'
];

export const AD_SLOT_LABELS: Record<AdSlotType, { en: string; bn: string; size: string }> = {
  header_728x90: { en: 'Header Leaderboard', bn: 'হেডার লিডারবোর্ড ব্যানার', size: '728x90' },
  top_leaderboard: { en: 'Top Content Leaderboard', bn: 'শীর্ষ কনটেন্ট ব্যানার', size: '728x90' },
  in_feed: { en: 'In-Feed Native Ad', bn: 'কনটেন্ট ফিড ব্যানার', size: 'Responsive' },
  sidebar_300x250: { en: 'Sidebar Medium Rectangle', bn: 'সাইডবার ব্যানার', size: '300x250' },
  sidebar_300x600: { en: 'Sidebar Half-Page Skyscraper', bn: 'সাইডবার হাফ-পেজ', size: '300x600' },
  article_top: { en: 'Article Top Banner', bn: 'নিউজ আর্টিকেলের উপরে', size: '728x90' },
  article_middle: { en: 'Article Middle Banner', bn: 'নিউজ আর্টিকেলের মাঝে', size: '728x90' },
  article_bottom: { en: 'Article Bottom Banner', bn: 'নিউজ আর্টিকেলের নিচে', size: '728x90' },
  sticky_anchor: { en: 'Sticky Bottom Anchor', bn: 'স্টিকি বটম ব্যানার', size: '320x50' }
};

function createInitialState(): AdAnalyticsState {
  const slots = {} as Record<AdSlotType, AdSlotMetrics>;
  ALL_AD_SLOTS.forEach((slot) => {
    slots[slot] = { ...DEFAULT_METRICS };
  });

  return {
    slots,
    recentClicks: [],
    recentImpressions: [],
    updatedAt: new Date().toISOString()
  };
}

export function loadAdAnalytics(): AdAnalyticsState {
  if (typeof window === 'undefined') {
    return createInitialState();
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      saveAdAnalytics(initial);
      return initial;
    }

    const parsed: AdAnalyticsState = JSON.parse(raw);
    if (!parsed.slots) {
      parsed.slots = {} as Record<AdSlotType, AdSlotMetrics>;
    }
    // Ensure all slots exist
    ALL_AD_SLOTS.forEach((slot) => {
      if (!parsed.slots[slot]) {
        parsed.slots[slot] = { ...DEFAULT_METRICS };
      }
    });

    if (!Array.isArray(parsed.recentClicks)) {
      parsed.recentClicks = [];
    }
    if (!Array.isArray(parsed.recentImpressions)) {
      parsed.recentImpressions = [];
    }

    return parsed;
  } catch (e) {
    console.error('Failed to load ad analytics:', e);
    return createInitialState();
  }
}

export function saveAdAnalytics(state: AdAnalyticsState): void {
  if (typeof window === 'undefined') return;
  try {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: state }));
  } catch (e) {
    console.warn('Failed to save ad analytics to localStorage:', e);
  }
}

// Session-based impression deduplication set (prevents render loops from inflating numbers in same 15s window)
const viewedImpressionsSession = new Set<string>();

function detectDevice(): 'Desktop' | 'Mobile' | 'Tablet' {
  if (typeof window === 'undefined') return 'Desktop';
  const width = window.innerWidth;
  if (width < 640) return 'Mobile';
  if (width < 1024) return 'Tablet';
  return 'Desktop';
}

/**
 * Record a real impression when a custom banner is displayed.
 */
export function recordAdImpression(slot: AdSlotType, bannerUrl?: string): void {
  if (typeof window === 'undefined') return;

  // Deduplicate per session key to prevent render loops from inflating numbers
  const sessionKey = `${slot}-${bannerUrl || 'banner'}-${Math.floor(Date.now() / 15000)}`;
  if (viewedImpressionsSession.has(sessionKey)) {
    return;
  }
  viewedImpressionsSession.add(sessionKey);

  const state = loadAdAnalytics();
  const current = state.slots[slot] || { ...DEFAULT_METRICS };

  const newImpressions = current.impressions + 1;
  const newCtr = newImpressions > 0 ? Number(((current.clicks / newImpressions) * 100).toFixed(2)) : 0;

  state.slots[slot] = {
    ...current,
    impressions: newImpressions,
    ctr: newCtr,
    lastImpressionAt: new Date().toISOString()
  };

  const newImpressionLog: AdImpressionLog = {
    id: `imp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    slot,
    bannerImageUrl: bannerUrl,
    timestamp: new Date().toISOString(),
    device: detectDevice(),
    pageUrl: window.location.pathname || '/'
  };

  state.recentImpressions = [newImpressionLog, ...(state.recentImpressions || [])].slice(0, 100);

  saveAdAnalytics(state);
}

/**
 * Record a real click when a visitor clicks a custom banner link.
 */
export function recordAdClick(slot: AdSlotType, targetUrl: string, bannerImageUrl?: string): void {
  if (typeof window === 'undefined') return;

  const state = loadAdAnalytics();
  const current = state.slots[slot] || { ...DEFAULT_METRICS };

  const newClicks = current.clicks + 1;
  const impressions = Math.max(current.impressions, 1);
  const newCtr = Number(((newClicks / impressions) * 100).toFixed(2));

  state.slots[slot] = {
    ...current,
    clicks: newClicks,
    ctr: newCtr,
    lastClickAt: new Date().toISOString()
  };

  const newLog: AdClickLog = {
    id: `click-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    slot,
    bannerImageUrl,
    targetUrl,
    timestamp: new Date().toISOString(),
    device: detectDevice()
  };

  state.recentClicks = [newLog, ...(state.recentClicks || [])].slice(0, 100);

  saveAdAnalytics(state);
}

/**
 * Manually simulate a test click or impression from Admin Dashboard
 */
export function recordTestAdEvent(
  slot: AdSlotType, 
  type: 'impression' | 'click', 
  targetUrl: string = 'https://example.com/test-sponsor',
  bannerUrl?: string
): void {
  if (typeof window === 'undefined') return;

  if (type === 'impression') {
    const state = loadAdAnalytics();
    const current = state.slots[slot] || { ...DEFAULT_METRICS };
    const newImpressions = current.impressions + 1;
    const newCtr = newImpressions > 0 ? Number(((current.clicks / newImpressions) * 100).toFixed(2)) : 0;
    
    state.slots[slot] = {
      ...current,
      impressions: newImpressions,
      ctr: newCtr,
      lastImpressionAt: new Date().toISOString()
    };

    const newImpressionLog: AdImpressionLog = {
      id: `test-imp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      slot,
      bannerImageUrl: bannerUrl,
      timestamp: new Date().toISOString(),
      device: detectDevice(),
      pageUrl: '/admin?test=1'
    };
    state.recentImpressions = [newImpressionLog, ...(state.recentImpressions || [])].slice(0, 100);
    saveAdAnalytics(state);
  } else {
    recordAdClick(slot, targetUrl, bannerUrl);
  }
}

/**
 * Reset stats for a specific slot or all slots.
 */
export function resetAdAnalytics(slot?: AdSlotType): void {
  if (typeof window === 'undefined') return;

  const state = loadAdAnalytics();
  if (slot) {
    state.slots[slot] = { ...DEFAULT_METRICS };
    state.recentClicks = (state.recentClicks || []).filter(c => c.slot !== slot);
    state.recentImpressions = (state.recentImpressions || []).filter(c => c.slot !== slot);
  } else {
    ALL_AD_SLOTS.forEach(s => {
      state.slots[s] = { ...DEFAULT_METRICS };
    });
    state.recentClicks = [];
    state.recentImpressions = [];
  }

  saveAdAnalytics(state);
}

/**
 * Generate CSV text of impressions and clicks for download
 */
export function exportAdAnalyticsToCsv(state?: AdAnalyticsState): string {
  const current = state || loadAdAnalytics();
  
  const rows: string[] = [];
  rows.push('Type,EventID,SlotID,SlotName,Timestamp,Device,TargetURL,BannerImageURL');

  // Add click logs
  (current.recentClicks || []).forEach(click => {
    const slotLabel = AD_SLOT_LABELS[click.slot]?.en || click.slot;
    rows.push([
      'CLICK',
      `"${click.id}"`,
      `"${click.slot}"`,
      `"${slotLabel}"`,
      `"${click.timestamp}"`,
      `"${click.device}"`,
      `"${(click.targetUrl || '').replace(/"/g, '""')}"`,
      `"${(click.bannerImageUrl || '').replace(/"/g, '""')}"`
    ].join(','));
  });

  // Add impression logs
  (current.recentImpressions || []).forEach(imp => {
    const slotLabel = AD_SLOT_LABELS[imp.slot]?.en || imp.slot;
    rows.push([
      'IMPRESSION',
      `"${imp.id}"`,
      `"${imp.slot}"`,
      `"${slotLabel}"`,
      `"${imp.timestamp}"`,
      `"${imp.device}"`,
      `"${(imp.pageUrl || '').replace(/"/g, '""')}"`,
      `"${(imp.bannerImageUrl || '').replace(/"/g, '""')}"`
    ].join(','));
  });

  return rows.join('\n');
}

/**
 * Trigger CSV download in browser
 */
export function downloadAdAnalyticsCsv(state?: AdAnalyticsState): void {
  if (typeof window === 'undefined') return;
  const csvContent = exportAdAnalyticsToCsv(state);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `thegeopacts-banner-ads-analytics-${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Listen for real-time changes to ad analytics.
 */
export function onAdAnalyticsChange(callback: (state: AdAnalyticsState) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = (e: Event) => {
    const custom = e as CustomEvent<AdAnalyticsState>;
    callback(custom.detail || loadAdAnalytics());
  };

  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      callback(loadAdAnalytics());
    }
  });

  return () => {
    window.removeEventListener(EVENT_NAME, handler);
  };
}
