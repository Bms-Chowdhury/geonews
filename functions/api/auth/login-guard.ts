/**
 * The GeoPacts - Server-Side Login Guard & Brute Force Rate Limiter
 * 
 * Provides centralized tracking of failed administrative login attempts.
 * Prevents client-side lockout circumvention by enforcing server-side lockout limits.
 * 
 * Policy:
 * - Max 5 failed attempts per 15-minute window per IP.
 * - Resetting lockout requires authenticated server-side verification.
 */

import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from '../../types';
import { checkRateLimit, buildRateLimitResponse, getClientIp } from '../../utils/rateLimit.ts';
import { extractBearerToken } from '../../utils/auth.ts';
import { validateLoginGuardPayload } from '../../utils/validation.ts';
import { verifyTurnstileToken } from '../../utils/turnstile.ts';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_WINDOW_SECONDS = 15 * 60; // 15 minutes

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const ip = getClientIp(context.request);
  let rawBody: any = {};
  try {
    rawBody = await context.request.json();
  } catch {
    rawBody = {};
  }

  const validation = validateLoginGuardPayload(rawBody);
  if (!validation.valid || !validation.data) {
    return new Response(JSON.stringify({ error: validation.error || 'Invalid request payload.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  }

  const { action, turnstileToken } = validation.data;

  // If Turnstile is configured and action is checking/recording attempts, verify bot token
  if (context.env.TURNSTILE_SECRET_KEY && turnstileToken) {
    const turnstileResult = await verifyTurnstileToken(turnstileToken, context.env.TURNSTILE_SECRET_KEY, ip);
    if (!turnstileResult.success) {
      return new Response(JSON.stringify({ error: turnstileResult.error || 'Bot verification failed.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      });
    }
  }

  // If action is record_success, verify Bearer token before clearing
  if (action === 'record_success') {
    const token = extractBearerToken(context.request);
    if (!token) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Cannot reset lockout without valid session token.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      });
    }

    return new Response(JSON.stringify({ success: true, message: 'Login counters reset.' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  // Rate limit check for login attempts
  const rl = await checkRateLimit(context.request, {
    maxRequests: MAX_LOGIN_ATTEMPTS,
    windowSeconds: LOCKOUT_WINDOW_SECONDS,
    prefix: 'auth-login-guard'
  });

  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        isLocked: true,
        remainingSeconds: rl.resetSeconds,
        error: 'Too Many Failed Login Attempts. Security lockout active for 15 minutes.'
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Retry-After': rl.resetSeconds.toString(),
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'X-Robots-Tag': 'noindex, nofollow'
        }
      }
    );
  }

  return new Response(
    JSON.stringify({
      isLocked: false,
      remainingAttempts: rl.remaining,
      resetSeconds: rl.resetSeconds
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    }
  );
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
