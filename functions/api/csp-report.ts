/**
 * The GeoPacts - CSP Violation Reporting Endpoint
 * 
 * Accepts Content-Security-Policy violation telemetry:
 * - Method: POST only
 * - Payload size limit: 8KB
 * - Rate limited: max 60 reports / minute per IP
 * - Response: 204 No Content with no-store
 */

import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from '../types';
import { checkRateLimit, buildRateLimitResponse } from '../utils/rateLimit.ts';

const MAX_PAYLOAD_BYTES = 8192; // 8 KB

export const onRequestPost: PagesFunction<Env> = async (context) => {
  // 1. Rate limiting
  const rl = await checkRateLimit(context.request, {
    maxRequests: 60,
    windowSeconds: 60,
    prefix: 'csp-report'
  });

  if (!rl.allowed) {
    return buildRateLimitResponse(rl.resetSeconds);
  }

  // 2. Validate payload size
  const contentLength = parseInt(context.request.headers.get('content-length') || '0', 10);
  if (contentLength > MAX_PAYLOAD_BYTES) {
    return new Response(JSON.stringify({ error: 'Payload Too Large' }), {
      status: 413,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  }

  try {
    const raw = await context.request.text();
    if (raw.length > MAX_PAYLOAD_BYTES) {
      return new Response(JSON.stringify({ error: 'Payload Too Large' }), {
        status: 413,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      });
    }

    // Safely parse JSON or CSP report format
    let report: any = null;
    try {
      report = JSON.parse(raw);
    } catch {
      // Non-JSON report is ignored safely
    }

    // In production, reports can be forwarded to monitoring / telemetry sinks.
    // For now, return 204 No Content to acknowledge the browser
    return new Response(null, {
      status: 204,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow, noarchive'
      }
    });
  } catch {
    return new Response(null, {
      status: 204,
      headers: { 'Cache-Control': 'no-store' }
    });
  }
};

export const onRequest: PagesFunction<Env> = async (context) => {
  if (context.request.method === 'POST') {
    return onRequestPost(context);
  }
  return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
    status: 405,
    headers: {
      'Allow': 'POST',
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
};
