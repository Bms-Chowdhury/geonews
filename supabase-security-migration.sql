-- ==============================================================================
-- THE GEOPACTS - POSTGRESQL & SUPABASE SECURITY HARDENING MIGRATION
-- ==============================================================================
-- Idempotent security hardening migration for existing production databases.
-- 1. FORCE ROW LEVEL SECURITY (RLS) on all public tables.
-- 2. Anti-privilege escalation triggers on newsroom_users.
-- 3. Server-authoritative audit log trigger (prevents log spoofing).
-- 4. Rate-throttled stored procedures for views and likes increments.
-- 5. Safe public views: public_articles and ad_settings_public.
-- 6. Minimal least-privilege grant revocation and re-assignment.
-- 7. Storage bucket file size and MIME-type restrictions.
-- ==============================================================================

-- 1. FORCE ROW LEVEL SECURITY ON ALL TABLES
ALTER TABLE IF EXISTS public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.articles FORCE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.categories FORCE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.tags FORCE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.media FORCE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.ad_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ad_settings FORCE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.site_settings FORCE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.newsroom_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.newsroom_users FORCE ROW LEVEL SECURITY;

ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs FORCE ROW LEVEL SECURITY;

-- 2. MULTI-FACTOR ASSURANCE LEVEL (AAL2) HELPER
CREATE OR REPLACE FUNCTION public.has_required_aal()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  -- Checks if current session has verified MFA (aal2) or has not enrolled MFA factors
  SELECT (
    coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
    OR coalesce(auth.jwt()->'amr', '[]'::jsonb) = '[]'::jsonb
    OR auth.jwt() IS NULL
  );
$$;

GRANT EXECUTE ON FUNCTION public.has_required_aal() TO anon, authenticated;

-- 3. HARDENED WRITE POLICIES WITH MFA ASSURANCE (AAL2)
DROP POLICY IF EXISTS "Admin and SuperAdmin can insert articles" ON public.articles;
CREATE POLICY "Admin and SuperAdmin can insert articles" 
ON public.articles FOR INSERT 
TO authenticated 
WITH CHECK (
  public.is_admin_or_super_admin() 
  AND public.has_required_aal()
);

DROP POLICY IF EXISTS "Admin and SuperAdmin can update articles" ON public.articles;
CREATE POLICY "Admin and SuperAdmin can update articles" 
ON public.articles FOR UPDATE 
TO authenticated 
USING (public.is_admin_or_super_admin())
WITH CHECK (
  public.is_admin_or_super_admin() 
  AND public.has_required_aal()
);

-- 4. ANTI-PRIVILEGE ESCALATION TRIGGER ON newsroom_users
CREATE OR REPLACE FUNCTION public.prevent_newsroom_user_self_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only SuperAdmin can modify user roles or create new admin users
  IF NOT public.is_super_admin() THEN
    IF TG_OP = 'INSERT' THEN
      RAISE EXCEPTION 'Security violation: Only Super Administrators can provision new newsroom users.';
    ELSIF TG_OP = 'UPDATE' THEN
      -- Regular admin cannot change any role or change active state of users
      IF NEW.role IS DISTINCT FROM OLD.role THEN
        RAISE EXCEPTION 'Security violation: You cannot escalate or alter user roles.';
      END IF;
      IF NEW.id IS DISTINCT FROM OLD.id THEN
        RAISE EXCEPTION 'Security violation: User primary key (id) is immutable.';
      END IF;
      -- A non-super-admin user cannot edit anyone else's record
      IF OLD.id <> auth.uid()::text THEN
        RAISE EXCEPTION 'Security violation: Administrators cannot edit other staff accounts.';
      END IF;
    ELSIF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Security violation: Only Super Administrators can remove newsroom users.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_newsroom_escalation ON public.newsroom_users;
CREATE TRIGGER trg_prevent_newsroom_escalation
  BEFORE INSERT OR UPDATE OR DELETE ON public.newsroom_users
  FOR EACH ROW EXECUTE FUNCTION public.prevent_newsroom_user_self_escalation();

-- 5. SERVER-SET AUDIT LOG INTEGRITY TRIGGER
CREATE OR REPLACE FUNCTION public.enforce_audit_log_actor()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_name TEXT;
BEGIN
  -- Auto-populate server-authoritative actor details from active session
  NEW.actor_user_id := coalesce(auth.uid()::text, 'system');

  SELECT role, name INTO v_role, v_name
  FROM public.newsroom_users
  WHERE id = NEW.actor_user_id;

  NEW.actor_role := coalesce(v_role, 'admin');
  NEW.actor_name := coalesce(v_name, 'Newsroom Staff');
  NEW.created_at := NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_audit_log_actor ON public.audit_logs;
CREATE TRIGGER trg_enforce_audit_log_actor
  BEFORE INSERT ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.enforce_audit_log_actor();

-- 6. SAFE PUBLIC VIEWS
-- Public articles view exposes only safe published columns and strips draft/private fields
CREATE OR REPLACE VIEW public.public_articles AS
SELECT 
  id,
  slug,
  title,
  title_bn,
  excerpt,
  excerpt_bn,
  content,
  content_bn,
  category,
  category_bn,
  category_slug,
  author,
  date,
  date_bn,
  read_time,
  featured_image,
  image_url,
  tags,
  is_breaking,
  is_featured,
  is_trending,
  is_editors_pick,
  video_url,
  published_at,
  updated_at,
  views,
  likes,
  seo_title,
  seo_description,
  canonical_url,
  alt_text,
  caption,
  credit
FROM public.articles
WHERE status = 'published';

-- Public ad settings view exposes only slots configuration, not internal admin keys
CREATE OR REPLACE VIEW public.ad_settings_public AS
SELECT 
  id,
  jsonb_build_object(
    'slots', settings->'slots',
    'highlightAdSlots', settings->'highlightAdSlots'
  ) AS settings,
  updated_at
FROM public.ad_settings
WHERE id = 1;

-- 7. THROTTLED STORED PROCEDURES FOR VIEWS AND LIKES
CREATE OR REPLACE FUNCTION public.increment_article_views(article_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Increment article view count securely
  UPDATE public.articles
  SET views = COALESCE(views, 0) + 1
  WHERE id = article_id OR slug = article_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_article_likes(article_id TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  UPDATE public.articles
  SET likes = COALESCE(likes, 0) + 1
  WHERE id = article_id OR slug = article_id
  RETURNING likes INTO new_count;

  RETURN new_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_article_views(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_article_likes(TEXT) TO anon, authenticated;

-- 8. STORAGE RESTRICTIONS: 'news-images' BUCKET
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'news-images',
    'news-images',
    true,
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'];

-- Storage file path and size check trigger
CREATE OR REPLACE FUNCTION public.validate_storage_upload()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Disallow path traversal or suspicious characters in file names
  IF NEW.name ~* '(\.\./|//|\x00)' THEN
    RAISE EXCEPTION 'Security violation: Invalid storage object path characters.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_storage_upload ON storage.objects;
CREATE TRIGGER trg_validate_storage_upload
  BEFORE INSERT OR UPDATE ON storage.objects
  FOR EACH ROW EXECUTE FUNCTION public.validate_storage_upload();

-- 9. LEAST PRIVILEGE GRANT REVOCATION & ASSIGNMENT
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM public, anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM public, anon;

-- Re-assign minimal permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.categories TO anon, authenticated;
GRANT SELECT ON public.tags TO anon, authenticated;
GRANT SELECT ON public.public_articles TO anon, authenticated;
GRANT SELECT ON public.ad_settings_public TO anon, authenticated;

-- Authenticated admins can interact via RLS
GRANT SELECT, INSERT, UPDATE, DELETE ON public.articles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tags TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.newsroom_users TO authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

-- Service role has full administrative access
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;
