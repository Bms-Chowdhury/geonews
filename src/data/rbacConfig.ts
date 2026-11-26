import { UserRole, PermissionKey, AppUser } from '../types';

export const ALL_PERMISSIONS: PermissionKey[] = [
  'articles.create',
  'articles.read',
  'articles.update',
  'articles.delete',
  'articles.publish',
  'articles.unpublish',
  'articles.schedule',
  'articles.reschedule',
  'articles.archive',
  'articles.restore',
  'articles.permanent_delete',
  'articles.manage_all',
  'revisions.read',
  'revisions.create',
  'revisions.restore',
  'revisions.manage_all',
  'media.create',
  'media.read',
  'media.update',
  'media.delete',
  'media.manage_all',
  'categories.create',
  'categories.read',
  'categories.update',
  'categories.delete',
  'categories.manage_all',
  'tags.create',
  'tags.read',
  'tags.update',
  'tags.delete',
  'tags.manage_all',
  'authors.create',
  'authors.read',
  'authors.update',
  'authors.delete',
  'authors.manage_all',
  'comments.read',
  'comments.moderate',
  'comments.delete',
  'comments.restore',
  'comments.manage_all',
  'users.create',
  'users.read',
  'users.update',
  'users.disable',
  'users.delete',
  'users.manage_all',
  'roles.read',
  'roles.assign',
  'roles.update',
  'roles.manage',
  'settings.read',
  'settings.update',
  'seo.read',
  'seo.update',
  'feeds.read',
  'feeds.manage',
  'ads.create',
  'ads.read',
  'ads.update',
  'ads.delete',
  'ads.manage',
  'sponsors.create',
  'sponsors.read',
  'sponsors.update',
  'sponsors.delete',
  'sponsors.manage',
  'editorial.read',
  'editorial.update',
  'corrections.create',
  'corrections.read',
  'corrections.update',
  'corrections.delete',
  'audit_logs.read',
  'audit_logs.export',
  'security.read',
  'security.manage',
  'system.read',
  'system.manage'
];

export const ROLE_PERMISSIONS: Record<UserRole, PermissionKey[]> = {
  super_admin: ALL_PERMISSIONS,
  admin: [
    'articles.create',
    'articles.read',
    'articles.update',
    'articles.delete',
    'articles.publish',
    'articles.unpublish',
    'articles.schedule',
    'articles.reschedule',
    'articles.archive',
    'articles.restore',
    'revisions.read',
    'revisions.create',
    'media.create',
    'media.read',
    'media.update',
    'media.delete',
    'categories.read',
    'tags.read',
    'authors.read',
    'comments.read',
    'comments.moderate',
    'ads.read',
    'editorial.read',
    'corrections.create',
    'corrections.read'
  ]
};

/**
 * Future-proof permission check helper:
 * Evaluates whether a user account has the required permission.
 * Denies by default if user is inactive or permission is not explicitly granted.
 */
export function hasPermission(user: AppUser | null | undefined, permission: PermissionKey): boolean {
  if (!user || !user.active) {
    return false;
  }
  const permissions = ROLE_PERMISSIONS[user.role] || [];
  return permissions.includes(permission);
}

