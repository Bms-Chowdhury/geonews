/**
 * The GeoPacts - Client-side Image Optimization Engine
 * Supabase Storage Free Tier Optimizer (1 GB storage, 5 GB/month egress)
 * 
 * Rules applied:
 * 1. File validation (type checking, max size 10MB)
 * 2. Canvas-based resizing in browser: max width 1200px (preserve aspect ratio, never upscale)
 * 3. Modern format conversion: WebP at quality ~0.8.
 *    If result is over 200 KB, retry with lower quality down to 0.6.
 *    Skip re-compression for files that are already WebP and under 200 KB.
 *    Do not touch SVG/GIF.
 * 4. Generate small thumbnail: max width 400px, WebP, quality 0.75, suffix "-thumb"
 * 5. Clean lowercase file names from original name (slugify, ASCII only, plus short random suffix)
 * 6. User feedback formatted strings in English & Bengali ("Compressed 3.2 MB -> 140 KB")
 */

export interface OptimizedImageResult {
  file: File;
  blob: Blob;
  previewUrl: string;
  thumbnailFile?: File;
  thumbnailBlob?: Blob;
  thumbnailPreviewUrl?: string;
  width: number;
  height: number;
  thumbWidth?: number;
  thumbHeight?: number;
  originalSize: number;
  compressedSize: number;
  compressionRatio: string;
  storagePath: string;
  thumbStoragePath: string;
  mimeType: string;
  filename: string;
  thumbFilename: string;
  formattedMessageEn: string;
  formattedMessageBn: string;
  isUntouched?: boolean;
}

export interface ImageOptimizationOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // default 0.8
  targetMaxSizeBytes?: number; // default 200 KB
  thumbMaxWidth?: number; // default 400px
  thumbQuality?: number; // default 0.75
}

export { uploadImageToSupabaseStorage } from './supabase';

/**
 * Validates selected file before processing
 */
export function validateImageFile(file: File, maxSizeBytes = 10 * 1024 * 1024): { valid: boolean; error?: string } {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/gif',
    'image/svg+xml'
  ];
  
  const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
  const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');

  if (!allowedTypes.includes(file.type) && !isSvg && !isGif) {
    return {
      valid: false,
      error: `Unsupported file format (${file.type || 'unknown'}). Please upload a valid JPG, PNG, WebP, SVG, or GIF image.`
    };
  }

  if (file.size > maxSizeBytes) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is too large (${sizeMb} MB). Maximum allowed upload size is 10 MB.`
    };
  }

  return { valid: true };
}

/**
 * Format bytes to readable string (e.g. 3.2 MB or 140 KB)
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  if (bytes < k) return `${bytes} B`;
  if (bytes < k * k) {
    return `${Math.round(bytes / k)} KB`;
  }
  return `${(bytes / (k * k)).toFixed(decimals)} MB`;
}

/**
 * Convert western digits to Bengali numerals
 */
export function toBengaliNumerals(str: string): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return str.replace(/[0-9]/g, (d) => bnDigits[parseInt(d, 10)]);
}

/**
 * Format user-facing compression message: "Compressed 3.2 MB -> 140 KB"
 */
export function formatCompressionMessage(
  originalBytes: number,
  compressedBytes: number,
  language: 'en' | 'bn' = 'en'
): string {
  const origStr = formatBytes(originalBytes);
  const compStr = formatBytes(compressedBytes);
  if (language === 'bn') {
    return `সংকুচিত: ${toBengaliNumerals(origStr)} -> ${toBengaliNumerals(compStr)}`;
  }
  return `Compressed ${origStr} -> ${compStr}`;
}

/**
 * Clean lowercase slugified ASCII name + random suffix to avoid duplicates
 * e.g. "iran-israel-conflict-map-a1b2c3.webp" & "iran-israel-conflict-map-a1b2c3-thumb.webp"
 */
export function generateCleanFilenames(originalName: string, ext = 'webp'): {
  main: string;
  thumb: string;
  baseSlug: string;
  randomSuffix: string;
} {
  const withoutExt = originalName.replace(/\.[^/.]+$/, '');
  let baseSlug = withoutExt
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 45);

  if (!baseSlug) {
    baseSlug = 'image';
  }

  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const main = `${baseSlug}-${randomSuffix}.${ext}`;
  const thumb = `${baseSlug}-${randomSuffix}-thumb.webp`;

  return { main, thumb, baseSlug, randomSuffix };
}

/**
 * Helper to render an HTMLImageElement to canvas and export as WebP Blob
 */
async function canvasToWebpBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/webp', quality);
  });
}

/**
 * Compresses and resizes image in-browser using HTML5 Canvas according to Supabase Storage Free Tier rules
 */
export async function optimizeImage(
  file: File,
  options: ImageOptimizationOptions = {}
): Promise<OptimizedImageResult> {
  const {
    maxWidth = 1200,
    quality = 0.8,
    targetMaxSizeBytes = 200 * 1024, // 200 KB
    thumbMaxWidth = 400,
    thumbQuality = 0.75
  } = options;

  // 1. Validate
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
  const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');

  // Rule 1: Do not touch SVG/GIF
  if (isSvg || isGif) {
    const ext = isSvg ? 'svg' : 'gif';
    const names = generateCleanFilenames(file.name, ext);
    const storagePath = `${year}/${month}/article-images/${names.main}`;
    const previewUrl = URL.createObjectURL(file);
    const messageEn = `Preserved original ${ext.toUpperCase()} (${formatBytes(file.size)})`;
    const messageBn = `মূল ${ext.toUpperCase()} অপরিবর্তিত রাখা হয়েছে (${toBengaliNumerals(formatBytes(file.size))})`;

    return {
      file,
      blob: file,
      previewUrl,
      width: 0,
      height: 0,
      originalSize: file.size,
      compressedSize: file.size,
      compressionRatio: '0%',
      storagePath,
      thumbStoragePath: storagePath,
      mimeType: file.type,
      filename: names.main,
      thumbFilename: names.main,
      formattedMessageEn: messageEn,
      formattedMessageBn: messageBn,
      isUntouched: true
    };
  }

  // Load image for canvas processing
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.onload = (e) => {
      const image = new Image();
      image.onerror = () => reject(new Error('Failed to decode image data.'));
      image.onload = () => resolve(image);
      image.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });

  const names = generateCleanFilenames(file.name, 'webp');
  const storagePath = `${year}/${month}/article-images/${names.main}`;
  const thumbStoragePath = `${year}/${month}/article-images/${names.thumb}`;

  // Rule 1 & 2: Skip re-compression for files that are already WebP and under 200 KB
  const isAlreadyWebpUnderLimit =
    (file.type === 'image/webp' || file.name.toLowerCase().endsWith('.webp')) &&
    file.size <= targetMaxSizeBytes;

  let mainBlob: Blob;
  let mainFile: File;
  let finalWidth = img.width;
  let finalHeight = img.height;

  if (isAlreadyWebpUnderLimit) {
    mainBlob = file;
    mainFile = new File([file], names.main, { type: 'image/webp', lastModified: Date.now() });
  } else {
    // Resize in browser with canvas: max width 1200px (keep aspect ratio, never upscale)
    if (finalWidth > maxWidth) {
      const ratio = maxWidth / finalWidth;
      finalWidth = maxWidth;
      finalHeight = Math.round(finalHeight * ratio);
    }

    const mainCanvas = document.createElement('canvas');
    mainCanvas.width = finalWidth;
    mainCanvas.height = finalHeight;
    const ctx = mainCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('HTML Canvas 2D context is not supported in this browser.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, finalWidth, finalHeight);

    // Convert to WebP at quality ~0.8; if still over 200 KB retry with lower quality (down to 0.6)
    const testQualities = [quality, 0.75, 0.70, 0.65, 0.60];
    let candidateBlob: Blob | null = null;

    for (const q of testQualities) {
      const b = await canvasToWebpBlob(mainCanvas, q);
      if (b) {
        candidateBlob = b;
        if (b.size <= targetMaxSizeBytes || q <= 0.60) {
          break;
        }
      }
    }

    if (!candidateBlob) {
      throw new Error('Failed to generate optimized WebP image blob.');
    }

    mainBlob = candidateBlob;
    mainFile = new File([candidateBlob], names.main, {
      type: 'image/webp',
      lastModified: Date.now()
    });
  }

  // Rule 2: Generate small thumbnail (max width 400px, WebP, quality 0.75)
  let thumbWidth = img.width;
  let thumbHeight = img.height;
  if (thumbWidth > thumbMaxWidth) {
    const ratio = thumbMaxWidth / thumbWidth;
    thumbWidth = thumbMaxWidth;
    thumbHeight = Math.round(thumbHeight * ratio);
  }

  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = thumbWidth;
  thumbCanvas.height = thumbHeight;
  const thumbCtx = thumbCanvas.getContext('2d');
  let thumbBlob: Blob | null = null;
  let thumbFile: File | undefined = undefined;

  if (thumbCtx) {
    thumbCtx.imageSmoothingEnabled = true;
    thumbCtx.imageSmoothingQuality = 'high';
    thumbCtx.drawImage(img, 0, 0, thumbWidth, thumbHeight);
    thumbBlob = await canvasToWebpBlob(thumbCanvas, thumbQuality);
    if (thumbBlob) {
      thumbFile = new File([thumbBlob], names.thumb, {
        type: 'image/webp',
        lastModified: Date.now()
      });
    }
  }

  const originalSize = file.size;
  const compressedSize = mainBlob.size;
  const savingsPercent = Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100));
  const previewUrl = URL.createObjectURL(mainBlob);
  const thumbnailPreviewUrl = thumbBlob ? URL.createObjectURL(thumbBlob) : previewUrl;

  const formattedMessageEn = formatCompressionMessage(originalSize, compressedSize, 'en');
  const formattedMessageBn = formatCompressionMessage(originalSize, compressedSize, 'bn');

  return {
    file: mainFile,
    blob: mainBlob,
    previewUrl,
    thumbnailFile: thumbFile,
    thumbnailBlob: thumbBlob || undefined,
    thumbnailPreviewUrl,
    width: finalWidth,
    height: finalHeight,
    thumbWidth,
    thumbHeight,
    originalSize,
    compressedSize,
    compressionRatio: `${savingsPercent}%`,
    storagePath,
    thumbStoragePath,
    mimeType: 'image/webp',
    filename: names.main,
    thumbFilename: names.thumb,
    formattedMessageEn,
    formattedMessageBn
  };
}
