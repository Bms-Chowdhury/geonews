/**
 * The GeoPacts - Complete Content & Newsroom Backup Engine
 * 
 * Provides:
 * 1. Complete Newsroom Dump (JSON Archive): Articles, Local Drafts, Media, Taxonomy, Ads, Users.
 * 2. Granular Articles Export (CSV & JSON): Excel-ready with UTF-8 BOM for Bengali & English.
 * 3. Media Metadata Export (CSV & JSON).
 * 4. Categories & Taxonomy Export (JSON).
 * 5. Backup Verification & Safe File Parser.
 * 6. Local Restoration & Draft Re-hydration.
 */

import type { Post, Category, MediaItem, AdSettings, AppUser } from '../types.ts';

const DRAFTS_STORAGE_KEY = 'thegeopacts_article_drafts';

export function getStoredDrafts(): any[] {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(DRAFTS_STORAGE_KEY) : null;
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveDraftLocally(draft: any): any[] {
  try {
    const current = getStoredDrafts();
    const draftId = draft.id || `draft-${Date.now()}`;
    const updatedDraft = {
      ...draft,
      id: draftId,
      status: 'draft',
      updatedAt: new Date().toISOString()
    };
    const existingIndex = current.findIndex((d: any) => d.id === draftId);
    let updatedList: any[];
    if (existingIndex >= 0) {
      updatedList = [...current];
      updatedList[existingIndex] = updatedDraft;
    } else {
      updatedList = [updatedDraft, ...current];
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(updatedList));
    }
    return updatedList;
  } catch {
    return getStoredDrafts();
  }
}

export interface BackupMetadata {
  version: string;
  exportedAt: string;
  exportedAtFormatted: string;
  exportedBy: string;
  source: string;
  summary: {
    totalArticles: number;
    publishedArticles: number;
    draftArticles: number;
    totalCategories: number;
    totalMediaItems: number;
    totalUsers: number;
    hasAdSettings: boolean;
    localDraftsCount: number;
  };
}

export interface ContentBackupPayload {
  thegeopacts_backup_version: string;
  metadata: BackupMetadata;
  content: {
    articles: Post[];
    localDrafts: Post[];
    categories: Category[];
    media: MediaItem[];
    adSettings?: AdSettings;
    adAnalytics?: any;
    users?: Partial<AppUser>[];
  };
}

/**
 * Trigger browser file download helper
 */
export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generate complete newsroom content backup payload
 */
export function createContentBackupPayload(params: {
  articles: Post[];
  categories: Category[];
  media: MediaItem[];
  adSettings?: AdSettings;
  adAnalytics?: any;
  users?: AppUser[];
  currentUser?: AppUser;
}): ContentBackupPayload {
  const { articles, categories, media, adSettings, adAnalytics, users, currentUser } = params;
  const localDrafts = getStoredDrafts();
  const now = new Date();

  const metadata: BackupMetadata = {
    version: '2.5.0',
    exportedAt: now.toISOString(),
    exportedAtFormatted: now.toLocaleString('bn-BD', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }),
    exportedBy: currentUser?.name || 'Newsroom Admin',
    source: 'The GeoPacts Intelligence Newsroom & Wire',
    summary: {
      totalArticles: articles.length,
      publishedArticles: articles.filter(a => a.status === 'published').length,
      draftArticles: articles.filter(a => a.status === 'draft').length,
      totalCategories: categories.length,
      totalMediaItems: media.length,
      totalUsers: users?.length || 0,
      hasAdSettings: Boolean(adSettings),
      localDraftsCount: localDrafts.length
    }
  };

  // Strip sensitive passwords / hashes and mask email/internal IDs unless exported by SuperAdmin
  const isSuperAdmin = currentUser?.role === 'super_admin';
  const sanitizedUsers = users?.map(u => ({
    id: isSuperAdmin ? u.id : 'usr_anonymized',
    name: u.name,
    email: isSuperAdmin ? u.email : (u.email ? `${u.email.slice(0, 2)}***@***` : ''),
    role: u.role,
    title: u.title,
    createdAt: u.createdAt
  }));

  return {
    thegeopacts_backup_version: '2.5.0',
    metadata,
    content: {
      articles,
      localDrafts,
      categories,
      media,
      adSettings,
      adAnalytics,
      users: sanitizedUsers
    }
  };
}

/**
 * Download Complete Content Backup as formatted JSON archive
 */
export function downloadFullContentBackup(params: {
  articles: Post[];
  categories: Category[];
  media: MediaItem[];
  adSettings?: AdSettings;
  adAnalytics?: any;
  users?: AppUser[];
  currentUser?: AppUser;
}): { success: boolean; filename: string; sizeBytes: number } {
  const payload = createContentBackupPayload(params);
  const jsonString = JSON.stringify(payload, null, 2);
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `thegeopacts-full-content-backup-${dateStr}.json`;

  triggerFileDownload(jsonString, filename, 'application/json;charset=utf-8');

  return {
    success: true,
    filename,
    sizeBytes: new Blob([jsonString]).size
  };
}

/**
 * Escape field for CSV
 */
function escapeCsv(field: any): string {
  if (field === null || field === undefined) return '""';
  const stringified = String(field).replace(/"/g, '""');
  return `"${stringified}"`;
}

/**
 * Download Articles as Excel-compatible CSV with UTF-8 BOM
 */
export function downloadArticlesCsv(articles: Post[]): { success: boolean; filename: string; count: number } {
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `thegeopacts-articles-${dateStr}.csv`;

  const headers = [
    'ID',
    'Title (EN)',
    'Title (BN)',
    'Slug',
    'Category',
    'Category Slug',
    'Status',
    'Author Name',
    'Author Name (BN)',
    'Date',
    'Views',
    'Likes',
    'Image URL',
    'Tags',
    'Read Time',
    'Excerpt (EN)',
    'Excerpt (BN)',
    'SEO Title',
    'SEO Description',
    'Focus Keyword'
  ];

  const rows = articles.map(a => [
    escapeCsv(a.id),
    escapeCsv(a.title),
    escapeCsv(a.titleBn || a.title),
    escapeCsv(a.slug || a.id),
    escapeCsv(a.category),
    escapeCsv(a.categorySlug),
    escapeCsv(a.status || 'published'),
    escapeCsv(a.author?.name || 'Editorial Board'),
    escapeCsv(a.author?.nameBn || a.author?.name || 'সম্পাদকীয় বোর্ড'),
    escapeCsv(a.date),
    escapeCsv(a.views || 0),
    escapeCsv(a.likes || 0),
    escapeCsv(a.imageUrl),
    escapeCsv(Array.isArray(a.tags) ? a.tags.join(', ') : ''),
    escapeCsv(a.readTime),
    escapeCsv(a.excerpt),
    escapeCsv(a.excerptBn || a.excerpt),
    escapeCsv(a.seoTitle || a.title),
    escapeCsv(a.seoDescription || a.excerpt),
    escapeCsv(a.focusKeyword || '')
  ]);

  // \uFEFF is UTF-8 Byte Order Mark (BOM), required for Microsoft Excel / Calc to display Bengali script correctly
  const csvContent = '\uFEFF' + [
    headers.join(','),
    ...rows.map(r => r.join(','))
  ].join('\r\n');

  triggerFileDownload(csvContent, filename, 'text/csv;charset=utf-8');

  return {
    success: true,
    filename,
    count: articles.length
  };
}

/**
 * Download Articles as JSON
 */
export function downloadArticlesJson(articles: Post[]): { success: boolean; filename: string; count: number } {
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `thegeopacts-articles-${dateStr}.json`;
  const content = JSON.stringify(articles, null, 2);

  triggerFileDownload(content, filename, 'application/json;charset=utf-8');

  return {
    success: true,
    filename,
    count: articles.length
  };
}

/**
 * Download Media Metadata as CSV
 */
export function downloadMediaCsv(media: MediaItem[]): { success: boolean; filename: string; count: number } {
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `thegeopacts-media-library-${dateStr}.csv`;

  const headers = [
    'ID',
    'Filename',
    'URL',
    'Storage Path',
    'Alt Text',
    'Caption',
    'Credit',
    'MIME Type',
    'Size (KB)',
    'Created At'
  ];

  const rows = media.map(m => [
    escapeCsv(m.id),
    escapeCsv(m.filename),
    escapeCsv(m.url),
    escapeCsv(m.storagePath || ''),
    escapeCsv(m.altText),
    escapeCsv(m.caption || ''),
    escapeCsv(m.credit || ''),
    escapeCsv(m.mimeType || 'image/webp'),
    escapeCsv(Math.round((m.sizeBytes || 0) / 1024)),
    escapeCsv(m.createdAt)
  ]);

  const csvContent = '\uFEFF' + [
    headers.join(','),
    ...rows.map(r => r.join(','))
  ].join('\r\n');

  triggerFileDownload(csvContent, filename, 'text/csv;charset=utf-8');

  return {
    success: true,
    filename,
    count: media.length
  };
}

/**
 * Download Categories as JSON
 */
export function downloadCategoriesJson(categories: Category[]): { success: boolean; filename: string; count: number } {
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `thegeopacts-categories-${dateStr}.json`;
  const content = JSON.stringify(categories, null, 2);

  triggerFileDownload(content, filename, 'application/json;charset=utf-8');

  return {
    success: true,
    filename,
    count: categories.length
  };
}

export interface BackupValidationResult {
  isValid: boolean;
  version?: string;
  exportedAt?: string;
  exportedBy?: string;
  articlesCount: number;
  categoriesCount: number;
  mediaCount: number;
  hasAdSettings: boolean;
  data?: ContentBackupPayload;
  rawArticles?: Post[];
  error?: string;
}

/**
 * Safely parse and validate an uploaded backup file (.json)
 */
export async function parseAndValidateBackupFile(file: File): Promise<BackupValidationResult> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);

    // Case 1: Standard The GeoPacts Full Backup Archive
    if (parsed.thegeopacts_backup_version && parsed.content) {
      const articles = Array.isArray(parsed.content.articles) ? parsed.content.articles : [];
      const categories = Array.isArray(parsed.content.categories) ? parsed.content.categories : [];
      const media = Array.isArray(parsed.content.media) ? parsed.content.media : [];

      return {
        isValid: true,
        version: parsed.thegeopacts_backup_version,
        exportedAt: parsed.metadata?.exportedAt,
        exportedBy: parsed.metadata?.exportedBy,
        articlesCount: articles.length,
        categoriesCount: categories.length,
        mediaCount: media.length,
        hasAdSettings: Boolean(parsed.content.adSettings),
        data: parsed,
        rawArticles: articles
      };
    }

    // Case 2: Standalone Articles JSON array
    if (Array.isArray(parsed) && parsed.length > 0 && (parsed[0].title || parsed[0].id)) {
      return {
        isValid: true,
        version: 'articles-array',
        articlesCount: parsed.length,
        categoriesCount: 0,
        mediaCount: 0,
        hasAdSettings: false,
        rawArticles: parsed
      };
    }

    return {
      isValid: false,
      articlesCount: 0,
      categoriesCount: 0,
      mediaCount: 0,
      hasAdSettings: false,
      error: 'Invalid backup file format. Expected a valid GeoPacts backup JSON archive or articles array.'
    };
  } catch (err: any) {
    return {
      isValid: false,
      articlesCount: 0,
      categoriesCount: 0,
      mediaCount: 0,
      hasAdSettings: false,
      error: `Failed to parse JSON file: ${err?.message || 'Syntax error'}`
    };
  }
}

/**
 * Restore articles from backup into local drafts / storage
 */
export function restoreArticlesToDrafts(articles: Post[]): { restoredCount: number } {
  let count = 0;
  for (const article of articles) {
    if (article && article.id) {
      saveDraftLocally({
        ...article,
        status: article.status || 'draft'
      });
      count++;
    }
  }
  return { restoredCount: count };
}
