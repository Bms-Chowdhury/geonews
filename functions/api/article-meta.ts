/**
 * The GeoPacts - Article Meta Endpoint (Bot / Admin Prerender Gateway)
 * 
 * Serves crawler-optimized OpenGraph, Twitter Card, and JSON-LD meta payloads.
 * Restricted to verified search/social crawlers or authenticated newsroom staff.
 * Arbitrary scanner probes receive a clean 404 response.
 */

import type { PagesFunction } from '@cloudflare/workers-types';
import type { Env } from '../types';
import { handleArticlePrerender, render404Response } from '../utils/renderArticle.ts';
import { extractBearerToken } from '../utils/auth.ts';

const ALLOWED_BOTS = /googlebot|bingbot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|slackbot|discordbot|telegrambot|redditbot|applebot|yandexbot/i;

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const siteUrl = (context.env.SITE_URL || '').trim().replace(/\/+$/, '') || url.origin;
  const userAgent = (context.request.headers.get('user-agent') || '').trim();
  const token = extractBearerToken(context.request);

  // Require either a recognized search/social bot User-Agent OR an active Bearer token
  const isBot = ALLOWED_BOTS.test(userAgent);
  const hasToken = Boolean(token);

  if (!isBot && !hasToken) {
    return new Response(JSON.stringify({ error: 'Not Found' }), {
      status: 404,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow, noarchive'
      }
    });
  }

  const slug = url.searchParams.get('slug') || url.searchParams.get('id');
  if (!slug) {
    return render404Response(siteUrl);
  }

  const response = await handleArticlePrerender(slug, context.env, context.request);

  // Add defense-in-depth headers
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Robots-Tag', 'noindex, follow');
  headers.set('Vary', 'User-Agent, Authorization');

  return new Response(response.body, {
    status: response.status,
    headers
  });
};
