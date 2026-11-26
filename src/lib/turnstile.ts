/**
 * The GeoPacts - Client-side Turnstile Bot Protection Helper
 * 
 * Provides Turnstile widget initialization, token retrieval, and script injection.
 * Gracefully degrades if VITE_TURNSTILE_SITE_KEY is not configured.
 */

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        params: {
          sitekey: string;
          callback?: (token: string) => void;
          'error-callback'?: (errorCode: string) => void;
          'expired-callback'?: () => void;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'compact';
          action?: string;
        }
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
      getResponse: (widgetId?: string) => string | undefined;
    };
  }
}

const env = (import.meta as unknown as { env?: Record<string, string> }).env || {};
export const TURNSTILE_SITE_KEY = env.VITE_TURNSTILE_SITE_KEY || '';

export const isTurnstileEnabled = (): boolean => {
  return Boolean(TURNSTILE_SITE_KEY && TURNSTILE_SITE_KEY.trim() !== '');
};

let scriptLoadingPromise: Promise<void> | null = null;

export function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();

  if (scriptLoadingPromise) return scriptLoadingPromise;

  scriptLoadingPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Turnstile script')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Cloudflare Turnstile script'));
    document.head.appendChild(script);
  });

  return scriptLoadingPromise;
}
