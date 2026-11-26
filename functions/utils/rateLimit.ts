/**
 * The GeoPacts - Edge Rate Limiter
 * 
 * Provides per-IP request throttling for API endpoints using Cloudflare Cache API
 * or in-memory fallback during local testing.
 * 
 * Default limits:
 * - Public list/detail APIs: 120 req / minute per IP
 * - Login guard & sensitive operations: 5 attempts / 15 minutes per IP
 */

interface RateLimitConfig {
  maxRequests: number;
  windowSeconds: number;
  prefix?: string;
}

// In-memory bucket cache fallback for non-Cloudflare environments / local tests
const inMemoryBuckets = new Map<string, { count: number; expiresAt: number }>();

export function getClientIp(request: Request): string {
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  if (cfConnectingIp) return cfConnectingIp.trim();

  const xForwardedFor = request.headers.get('x-forwarded-for');
  if (xForwardedFor) {
    const first = xForwardedFor.split(',')[0].trim();
    if (first) return first;
  }

  const trueClientIp = request.headers.get('true-client-ip');
  if (trueClientIp) return trueClientIp.trim();

  return '127.0.0.1';
}

export async function checkRateLimit(
  request: Request,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number; resetSeconds: number }> {
  const ip = getClientIp(request);
  const prefix = config.prefix || 'rl';
  const now = Math.floor(Date.now() / 1000);
  const windowKey = `${prefix}:${ip}:${Math.floor(now / config.windowSeconds)}`;

  // Use Cloudflare Cache API if available
  const cache = typeof caches !== 'undefined' ? (caches as any).default : null;

  if (cache) {
    try {
      const syntheticUrl = `https://rate-limit.internal/${encodeURIComponent(windowKey)}`;
      const cachedResponse = await cache.match(syntheticUrl);

      let currentCount = 0;
      if (cachedResponse) {
        const text = await cachedResponse.text();
        currentCount = parseInt(text, 10) || 0;
      }

      if (currentCount >= config.maxRequests) {
        const resetSeconds = config.windowSeconds - (now % config.windowSeconds);
        return {
          allowed: false,
          remaining: 0,
          resetSeconds
        };
      }

      currentCount += 1;
      const ttl = config.windowSeconds - (now % config.windowSeconds) + 5;
      const newResponse = new Response(currentCount.toString(), {
        headers: {
          'Cache-Control': `public, max-age=${ttl}`,
          'Content-Type': 'text/plain'
        }
      });

      await cache.put(syntheticUrl, newResponse);

      return {
        allowed: true,
        remaining: Math.max(0, config.maxRequests - currentCount),
        resetSeconds: config.windowSeconds - (now % config.windowSeconds)
      };
    } catch {
      // Fallback to in-memory on cache error
    }
  }

  // In-memory fallback
  const record = inMemoryBuckets.get(windowKey);
  const currentCount = (record && record.expiresAt > now) ? record.count : 0;

  if (currentCount >= config.maxRequests) {
    const resetSeconds = (record ? record.expiresAt : now + config.windowSeconds) - now;
    return {
      allowed: false,
      remaining: 0,
      resetSeconds: Math.max(1, resetSeconds)
    };
  }

  const nextCount = currentCount + 1;
  const expiresAt = now + config.windowSeconds;
  inMemoryBuckets.set(windowKey, { count: nextCount, expiresAt });

  // Clean old entries occasionally
  if (inMemoryBuckets.size > 2000) {
    for (const [key, val] of inMemoryBuckets.entries()) {
      if (val.expiresAt <= now) {
        inMemoryBuckets.delete(key);
      }
    }
  }

  return {
    allowed: true,
    remaining: config.maxRequests - nextCount,
    resetSeconds: config.windowSeconds
  };
}

export function buildRateLimitResponse(resetSeconds: number, maxRequests = 120): Response {
  return new Response(
    JSON.stringify({
      error: 'Too Many Requests',
      message: `Rate limit exceeded. Please retry after ${resetSeconds} seconds.`,
      retryAfterSeconds: resetSeconds
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Retry-After': resetSeconds.toString(),
        'RateLimit-Limit': maxRequests.toString(),
        'RateLimit-Remaining': '0',
        'RateLimit-Reset': resetSeconds.toString(),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow, noarchive'
      }
    }
  );
}
