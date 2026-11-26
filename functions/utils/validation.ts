/**
 * The GeoPacts - Edge API Input Validation & Sanitization Layer
 * 
 * Provides strict runtime type-checking and schema validation for Edge API payloads:
 * - Rejects prototype pollution attempts (__proto__, constructor, prototype)
 * - Enforces length boundaries, slug patterns, URL schemes, and enum constraints
 * - Prevents malformed or oversized payloads
 */

export interface ValidationResult<T> {
  valid: boolean;
  data?: T;
  error?: string;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_URL_LENGTH = 2048;
const MAX_SLUG_LENGTH = 120;
const MAX_TEXT_LENGTH = 50000;

export function hasPrototypePollution(obj: any): boolean {
  if (!obj || typeof obj !== 'object') return false;
  if ('__proto__' in obj || 'constructor' in obj || 'prototype' in obj) {
    return true;
  }
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val && typeof val === 'object') {
      if (hasPrototypePollution(val)) return true;
    }
  }
  return false;
}

export function isValidHttpUrl(val: unknown): boolean {
  if (typeof val !== 'string' || val.length > MAX_URL_LENGTH) return false;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidSlug(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_SLUG_LENGTH && SLUG_PATTERN.test(trimmed);
}

export interface NotifyIndexPayload {
  slug?: string;
  url?: string;
  urls?: string[];
  turnstileToken?: string;
}

export function validateNotifyIndexPayload(raw: unknown): ValidationResult<NotifyIndexPayload> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Invalid payload format: Expected a JSON object.' };
  }
  if (hasPrototypePollution(raw)) {
    return { valid: false, error: 'Security violation: Detected suspicious object keys.' };
  }

  const body = raw as Record<string, any>;
  const result: NotifyIndexPayload = {};

  if (body.slug !== undefined) {
    if (typeof body.slug !== 'string' || !isValidSlug(body.slug)) {
      return { valid: false, error: 'Invalid slug parameter: Must match lowercase alphanumeric and hyphens.' };
    }
    result.slug = body.slug.trim();
  }

  if (body.url !== undefined) {
    if (typeof body.url !== 'string' || !isValidHttpUrl(body.url)) {
      return { valid: false, error: 'Invalid url parameter: Must be a valid absolute HTTP/HTTPS URL.' };
    }
    result.url = body.url.trim();
  }

  if (body.urls !== undefined) {
    if (!Array.isArray(body.urls)) {
      return { valid: false, error: 'Invalid urls parameter: Must be an array of strings.' };
    }
    if (body.urls.length > 50) {
      return { valid: false, error: 'Payload limit exceeded: Maximum 50 URLs allowed per request.' };
    }
    for (const u of body.urls) {
      if (typeof u !== 'string' || !isValidHttpUrl(u)) {
        return { valid: false, error: 'Invalid URL in urls array: Must be a valid absolute HTTP/HTTPS URL.' };
      }
    }
    result.urls = body.urls.map((u: string) => u.trim());
  }

  if (body.turnstileToken !== undefined) {
    if (typeof body.turnstileToken === 'string') {
      result.turnstileToken = body.turnstileToken.trim();
    }
  }

  return { valid: true, data: result };
}

export interface PurgePayload {
  slug?: string;
  url?: string;
  urls?: string[];
}

export function validatePurgePayload(raw: unknown): ValidationResult<PurgePayload> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Invalid payload format: Expected a JSON object.' };
  }
  if (hasPrototypePollution(raw)) {
    return { valid: false, error: 'Security violation: Detected suspicious object keys.' };
  }

  const body = raw as Record<string, any>;
  const result: PurgePayload = {};

  if (body.slug !== undefined) {
    if (typeof body.slug !== 'string' || !isValidSlug(body.slug)) {
      return { valid: false, error: 'Invalid slug parameter: Must match lowercase alphanumeric and hyphens.' };
    }
    result.slug = body.slug.trim();
  }

  if (body.url !== undefined) {
    if (typeof body.url !== 'string' || !isValidHttpUrl(body.url)) {
      return { valid: false, error: 'Invalid url parameter: Must be a valid absolute HTTP/HTTPS URL.' };
    }
    result.url = body.url.trim();
  }

  if (body.urls !== undefined) {
    if (!Array.isArray(body.urls)) {
      return { valid: false, error: 'Invalid urls parameter: Must be an array of URLs.' };
    }
    if (body.urls.length > 50) {
      return { valid: false, error: 'Payload limit exceeded: Maximum 50 URLs allowed.' };
    }
    for (const u of body.urls) {
      if (typeof u !== 'string' || !isValidHttpUrl(u)) {
        return { valid: false, error: 'Invalid URL in urls list.' };
      }
    }
    result.urls = body.urls.map((u: string) => u.trim());
  }

  return { valid: true, data: result };
}

export interface LoginGuardPayload {
  action: 'check' | 'record_failure' | 'record_success';
  turnstileToken?: string;
}

export function validateLoginGuardPayload(raw: unknown): ValidationResult<LoginGuardPayload> {
  if (!raw || typeof raw !== 'object') {
    return { valid: true, data: { action: 'check' } };
  }
  if (hasPrototypePollution(raw)) {
    return { valid: false, error: 'Security violation: Detected suspicious object keys.' };
  }

  const body = raw as Record<string, any>;
  const action = body.action || 'check';
  if (action !== 'check' && action !== 'record_failure' && action !== 'record_success') {
    return { valid: false, error: 'Invalid action: Allowed values are check, record_failure, or record_success.' };
  }

  const turnstileToken = typeof body.turnstileToken === 'string'
    ? body.turnstileToken.trim()
    : typeof body['cf-turnstile-response'] === 'string'
    ? body['cf-turnstile-response'].trim()
    : undefined;

  return {
    valid: true,
    data: {
      action,
      turnstileToken
    }
  };
}
