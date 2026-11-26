/**
 * The GeoPacts - Server-Side Auth & MFA Verification for Edge Functions
 * 
 * Verifies Supabase Auth JWT, checks active status and role in newsroom_users,
 * and checks MFA Assurance Level (aal2) for administrative writes/purges.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Env } from '../types';

export interface VerifiedAuthUser {
  id: string;
  email: string;
  role: 'super_admin' | 'admin';
  aal: string;
  name: string;
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization') || request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function parseJwtClaims(token: string): Record<string, any> | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = atob(base64);
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

export async function verifyAdminRequest(
  request: Request,
  env: Env,
  options: { requireSuperAdmin?: boolean; requireAal2?: boolean } = {}
): Promise<{ success: boolean; user?: VerifiedAuthUser; error?: string; status?: number }> {
  const token = extractBearerToken(request);
  if (!token) {
    return {
      success: false,
      error: 'Unauthorized: Missing or invalid Authorization Bearer header.',
      status: 401
    };
  }

  const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  // Strictly prefer service role key for administrative edge checks, with anon key fallback for read-only validation
  const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return {
      success: false,
      error: 'Server configuration error: Database connection is not available.',
      status: 500
    };
  }

  let supabase: SupabaseClient;
  try {
    supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    });
  } catch {
    return {
      success: false,
      error: 'Server configuration error: Failed to initialize database client.',
      status: 500
    };
  }

  // 1. Verify token signature and user existence via Supabase Auth
  const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !user) {
    return {
      success: false,
      error: 'Unauthorized: Invalid or expired authentication token.',
      status: 401
    };
  }

  // 2. Parse claims for MFA / aal assurance
  const claims = parseJwtClaims(token) || {};
  const aal = claims.aal || 'aal1';

  if (options.requireAal2 && aal !== 'aal2') {
    // If user has MFA enrolled, they must provide aal2 session for destructive/sensitive actions
    const amr = Array.isArray(claims.amr) ? claims.amr : [];
    const hasTotpEnrolled = amr.some((m: any) => m?.method === 'totp' || m?.method === 'mfa');
    if (hasTotpEnrolled && aal !== 'aal2') {
      return {
        success: false,
        error: 'Forbidden: Multi-Factor Authentication (MFA) verification required (aal2).',
        status: 403
      };
    }
  }

  // 3. Strict database check in public.newsroom_users (must be active and have appropriate role)
  const { data: newsroomUser, error: nrErr } = await supabase
    .from('newsroom_users')
    .select('id, email, name, role, active')
    .eq('id', user.id)
    .maybeSingle();

  if (nrErr || !newsroomUser || !newsroomUser.active) {
    return {
      success: false,
      error: 'Forbidden: Insufficient privileges. Account is not registered or is inactive.',
      status: 403
    };
  }

  if (newsroomUser.role !== 'admin' && newsroomUser.role !== 'super_admin') {
    return {
      success: false,
      error: 'Forbidden: Insufficient newsroom role privileges.',
      status: 403
    };
  }

  if (options.requireSuperAdmin && newsroomUser.role !== 'super_admin') {
    return {
      success: false,
      error: 'Forbidden: Operation restricted to Super Administrators only.',
      status: 403
    };
  }

  return {
    success: true,
    user: {
      id: newsroomUser.id,
      email: newsroomUser.email,
      role: newsroomUser.role as 'super_admin' | 'admin',
      aal,
      name: newsroomUser.name || 'Newsroom Admin'
    }
  };
}
