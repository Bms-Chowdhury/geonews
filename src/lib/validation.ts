/**
 * The GeoPacts - Client & Database Write Input Validation Layer
 * 
 * Enforces strict runtime data validation and sanitization before dispatching
 * insert/update mutations to Supabase. Prevents malformed payloads, oversized
 * data injection, prototype pollution, and broken URLs.
 */

import { Post, ArticleStatus, Category, AdSettings } from '../types';

export interface ValidationOutput<T> {
  valid: boolean;
  sanitized?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_TITLE_LENGTH = 300;
const MIN_TITLE_LENGTH = 3;
const MAX_EXCERPT_LENGTH = 2000;
const MAX_CONTENT_LENGTH = 500000;
const MAX_URL_LENGTH = 2048;
const VALID_STATUSES: ArticleStatus[] = ['draft', 'review', 'scheduled', 'published', 'archived'];

export function isSafeUrl(val: string | undefined | null): boolean {
  if (!val || typeof val !== 'string') return true;
  const trimmed = val.trim();
  if (trimmed === '') return true;
  if (trimmed.length > MAX_URL_LENGTH) return false;
  // Allow root-relative paths or http/https URLs
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates and normalizes article payload before writing to Supabase
 */
export function validateArticleInput(post: Partial<Post>): ValidationOutput<Post> {
  const errors: Record<string, string> = {};

  if (!post || typeof post !== 'object') {
    return { valid: false, error: 'Article payload must be an object.' };
  }

  // 1. Title validation
  const title = (post.title || '').trim();
  if (!title) {
    errors.title = 'Title is required.';
  } else if (title.length < MIN_TITLE_LENGTH) {
    errors.title = `Title must be at least ${MIN_TITLE_LENGTH} characters long.`;
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.title = `Title cannot exceed ${MAX_TITLE_LENGTH} characters.`;
  }

  // 2. Slug validation
  let slug = (post.slug || '').trim().toLowerCase();
  if (slug) {
    if (!SLUG_REGEX.test(slug)) {
      errors.slug = 'Slug must only contain lowercase alphanumeric characters and hyphens.';
    } else if (slug.length > 120) {
      errors.slug = 'Slug cannot exceed 120 characters.';
    }
  } else if (title) {
    slug = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100);
  }

  // 3. Status validation
  const status = (post.status || 'published') as ArticleStatus;
  if (!VALID_STATUSES.includes(status)) {
    errors.status = `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`;
  }

  // 4. Content and Excerpt length bounds
  const content = post.content || '';
  if (content.length > MAX_CONTENT_LENGTH) {
    errors.content = `Article body exceeds maximum allowed size (${MAX_CONTENT_LENGTH} characters).`;
  }

  const excerpt = post.excerpt || '';
  if (excerpt.length > MAX_EXCERPT_LENGTH) {
    errors.excerpt = `Excerpt exceeds maximum length (${MAX_EXCERPT_LENGTH} characters).`;
  }

  // 5. URL validations
  if (post.imageUrl && !isSafeUrl(post.imageUrl)) {
    errors.imageUrl = 'Image URL must be a valid HTTP/HTTPS link or local path.';
  }
  if (post.canonicalUrl && !isSafeUrl(post.canonicalUrl)) {
    errors.canonicalUrl = 'Canonical URL must be a valid HTTP/HTTPS link.';
  }
  if (post.videoUrl && !isSafeUrl(post.videoUrl)) {
    errors.videoUrl = 'Video URL must be a valid link.';
  }

  // 6. Tags validation
  let tags: string[] = [];
  if (Array.isArray(post.tags)) {
    tags = post.tags
      .filter((t): t is string => typeof t === 'string')
      .map(t => t.trim().slice(0, 50))
      .filter(t => t.length > 0)
      .slice(0, 30);
  }

  if (Object.keys(errors).length > 0) {
    const firstError = Object.values(errors)[0];
    return {
      valid: false,
      error: `Validation error: ${firstError}`,
      fieldErrors: errors
    };
  }

  const sanitized: Post = {
    ...post as Post,
    title,
    slug: slug || `article-${Date.now()}`,
    status,
    tags,
    excerpt,
    content
  };

  return {
    valid: true,
    sanitized
  };
}

/**
 * Validates Category input before creating in database
 */
export function validateCategoryInput(category: Partial<Category>): ValidationOutput<Category> {
  const name = (category.name || '').trim();
  const slug = (category.slug || '').trim().toLowerCase();

  if (!name || name.length < 2 || name.length > 100) {
    return { valid: false, error: 'Category name must be between 2 and 100 characters.' };
  }
  if (!slug || !SLUG_REGEX.test(slug)) {
    return { valid: false, error: 'Category slug must only contain lowercase alphanumeric characters and single hyphens.' };
  }

  return {
    valid: true,
    sanitized: {
      id: category.id || slug,
      name,
      nameBn: category.nameBn || name,
      slug,
      color: category.color || 'bg-slate-700',
      description: (category.description || '').slice(0, 500)
    }
  };
}
