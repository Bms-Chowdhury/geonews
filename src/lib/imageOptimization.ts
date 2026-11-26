import React from 'react';

/**
 * High-Performance Image Optimization & CDN Helper
 * Supabase Storage Free Tier Optimizer (1 GB storage, 5 GB/month egress)
 * 
 * Features:
 * 1. Automatic modern format negotiation (WebP / AVIF via auto=format)
 * 2. Viewport-targeted width resizing (drops image payload from 1200px ~300KB down to 400px ~25KB)
 * 3. Thumbnail routing: Uses small WebP thumbnail (suffix "-thumb.webp") in list views, cards, and grids
 * 4. Fallback resilience: If thumbnail does not exist for older uploads, smoothly falls back to original URL
 * 5. Full image preservation: Full resolution preserved on article page, hero/featured image, and og:image
 */

export interface ImageOptimizationOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'avif' | 'auto';
  fit?: 'crop' | 'clip' | 'max';
  useThumbnail?: boolean;
}

/**
 * Resolves small thumbnail URL (max-width 400px WebP with -thumb suffix)
 * Preserves SVG and GIF files untouched.
 */
export function getThumbnailUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') {
    return 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=400&auto=format&fit=crop&q=75';
  }

  // Unsplash CDN thumbnail
  if (url.includes('images.unsplash.com')) {
    return getOptimizedImageUrl(url, { width: 400, quality: 75 });
  }

  // Do not touch SVG or GIF
  const isSvg = url.toLowerCase().includes('.svg');
  const isGif = url.toLowerCase().includes('.gif');
  if (isSvg || isGif) {
    return url;
  }

  // If already a thumbnail, return as-is
  if (url.includes('-thumb.webp') || url.includes('-thumb.')) {
    return url;
  }

  // Replace .webp extension with -thumb.webp (handles query params if present)
  if (url.includes('.webp')) {
    return url.replace(/\.webp(\?.*)?$/, '-thumb.webp$1');
  }

  return url;
}

/**
 * Error handler for <img> elements loading thumbnails.
 * If a thumbnail file does not exist (e.g. for older images uploaded before thumbnail support),
 * it seamlessly and safely falls back to the original full-size image URL.
 */
export function handleThumbnailError(originalUrl?: string) {
  return (e: React.SyntheticEvent<HTMLImageElement>) => {
    const target = e.currentTarget;
    if (originalUrl && target.src !== originalUrl && target.dataset.fallbackTried !== 'true') {
      target.dataset.fallbackTried = 'true';
      target.src = originalUrl;
    }
  };
}

/**
 * Optimizes an image URL for the requested display size and quality.
 * Intelligently routes card/list views to thumbnails and Unsplash CDN parameters.
 */
export function getOptimizedImageUrl(
  url?: string | null,
  options: ImageOptimizationOptions = {}
): string {
  if (!url || typeof url !== 'string') {
    return 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=75';
  }

  // If thumbnail is explicitly requested, or for card/list sizes (width <= 480), route to thumbnail
  if (options.useThumbnail || (options.width && options.width <= 480)) {
    if (url.includes('images.unsplash.com')) {
      // Proceed with Unsplash width logic below
    } else {
      return getThumbnailUrl(url);
    }
  }

  // Optimize Unsplash images
  if (url.includes('images.unsplash.com')) {
    try {
      const urlObj = new URL(url);
      const width = options.width || 600;
      const quality = options.quality || 75;
      const fit = options.fit || 'crop';

      urlObj.searchParams.set('w', width.toString());
      if (options.height) {
        urlObj.searchParams.set('h', options.height.toString());
      }
      urlObj.searchParams.set('q', quality.toString());
      urlObj.searchParams.set('auto', 'format');
      urlObj.searchParams.set('fit', fit);

      if (options.format && options.format !== 'auto') {
        urlObj.searchParams.set('fm', options.format);
      }

      return urlObj.toString();
    } catch {
      const w = options.width || 600;
      const q = options.quality || 75;
      let clean = url.replace(/[?&]w=\d+/, '').replace(/[?&]q=\d+/, '');
      const separator = clean.includes('?') ? '&' : '?';
      return `${clean}${separator}w=${w}&auto=format&fit=crop&q=${q}`;
    }
  }

  return url;
}

/**
 * Generates a standard HTML responsive srcset string for high-DPI and mobile displays.
 */
export function getImageSrcSet(
  url?: string | null,
  widths: number[] = [320, 480, 640, 960]
): string {
  if (!url || !url.includes('images.unsplash.com')) {
    return '';
  }

  return widths
    .map((w) => `${getOptimizedImageUrl(url, { width: w, quality: 75 })} ${w}w`)
    .join(', ');
}
