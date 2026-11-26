/**
 * The GeoPacts - Edge CORS & Origin Validation Helper
 * 
 * Strict Origin Validation:
 * - Restricts cross-origin requests to configured SITE_URL and canonical production domains.
 * - Rejects unauthorized origins on sensitive APIs.
 * - Emits `Vary: Origin` to ensure cache isolation across origins.
 */

import type { Env } from '../types';

const ALLOWED_ORIGIN_PATTERNS = [
  /^https?:\/\/localhost(:\d+)?$/,
  /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
  /^https:\/\/(www\.)?thegeopacts\.com$/,
  /^https:\/\/(www\.)?geopacts\.com$/,
  /^https:\/\/[a-z0-9-]+\.pages\.dev$/,
  /^https:\/\/ais-dev-[a-z0-9-]+\.run\.app$/
];

export function isAllowedOrigin(origin: string | null, env: Env): boolean {
  if (!origin) return false;

  const siteUrl = (env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (siteUrl) {
    try {
      const siteOrigin = new URL(siteUrl).origin.toLowerCase();
      if (origin.toLowerCase() === siteOrigin) return true;
    } catch {
      // Ignore URL parse error
    }
  }

  return ALLOWED_ORIGIN_PATTERNS.some(pattern => pattern.test(origin));
}

export function buildCorsHeaders(
  request: Request,
  env: Env,
  allowedMethods: string[] = ['GET', 'HEAD', 'OPTIONS']
): Record<string, string> {
  const origin = request.headers.get('Origin');
  const allowed = isAllowedOrigin(origin, env);

  const headers: Record<string, string> = {
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': allowedMethods.join(', '),
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
    'Access-Control-Max-Age': '86400'
  };

  if (allowed && origin) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Credentials'] = 'true';
  }

  return headers;
}

export function handleCorsPreflight(
  request: Request,
  env: Env,
  allowedMethods: string[] = ['GET', 'HEAD', 'OPTIONS']
): Response | null {
  if (request.method === 'OPTIONS') {
    const corsHeaders = buildCorsHeaders(request, env, allowedMethods);
    return new Response(null, {
      status: 204,
      headers: corsHeaders
    });
  }
  return null;
}
