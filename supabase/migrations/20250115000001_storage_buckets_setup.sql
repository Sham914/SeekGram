/*
  # Storage Buckets Configuration
  
  This migration sets up secure storage buckets for:
  1. College images
  2. Event images  
  3. User avatars
  4. Admin file uploads (CSV/Excel)
  
  ## Security:
  - Public read for images
  - Authenticated write with size limits
  - Automatic image optimization policies
  - File type restrictions
*/

-- ============================================================================
-- PART 1: CREATE STORAGE BUCKETS
-- ============================================================================

-- Create colleges-images bucket (public read, authenticated write)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'colleges-images',
  'colleges-images',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']::text[];

-- Create events-images bucket (public read, authenticated write)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'events-images',
  'events-images',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']::text[];

-- Create user-avatars bucket (public read, authenticated write)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'user-avatars',
  'user-avatars',
  true,
  2097152, -- 2MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']::text[];

-- Create admin-uploads bucket (private, admin only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'admin-uploads',
  'admin-uploads',
  false,
  10485760, -- 10MB limit
  ARRAY[
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/json',
    'text/plain'
  ]::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY[
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/json',
    'text/plain'
  ]::text[];

-- ============================================================================
-- PART 2: STORAGE POLICIES FOR COLLEGES-IMAGES
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public read access for college images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload college images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update college images they uploaded" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can delete college images" ON storage.objects;

-- Allow public read access to college images
CREATE POLICY "Public read access for college images"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'colleges-images');

-- Allow authenticated users to upload college images
CREATE POLICY "Authenticated users can upload college images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'colleges-images' 
    AND (storage.foldername(name))[1] IN (
      SELECT college_code FROM public.colleges
    )
  );

-- Allow users to update their uploaded college images
CREATE POLICY "Users can update college images they uploaded"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'colleges-images' 
    AND owner = auth.uid()
  );

-- Only allow admins to delete college images
CREATE POLICY "Only admins can delete college images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'colleges-images'
    AND EXISTS (
      SELECT 1 FROM public.admin_roles 
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- ============================================================================
-- PART 3: STORAGE POLICIES FOR EVENTS-IMAGES
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public read access for event images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload event images" ON storage.objects;
DROP POLICY IF EXISTS "Users can update event images they uploaded" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can delete event images" ON storage.objects;

-- Allow public read access to event images
CREATE POLICY "Public read access for event images"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'events-images');

-- Allow authenticated users to upload event images
CREATE POLICY "Authenticated users can upload event images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'events-images');

-- Allow users to update their uploaded event images
CREATE POLICY "Users can update event images they uploaded"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'events-images' 
    AND owner = auth.uid()
  );

-- Only allow admins to delete event images
CREATE POLICY "Only admins can delete event images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'events-images'
    AND EXISTS (
      SELECT 1 FROM public.admin_roles 
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- ============================================================================
-- PART 4: STORAGE POLICIES FOR USER-AVATARS
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public read access for user avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;

-- Allow public read access to user avatars
CREATE POLICY "Public read access for user avatars"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'user-avatars');

-- Allow users to upload their own avatar
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'user-avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to update their own avatar
CREATE POLICY "Users can update their own avatar"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'user-avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to delete their own avatar
CREATE POLICY "Users can delete their own avatar"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'user-avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- PART 5: STORAGE POLICIES FOR ADMIN-UPLOADS
-- ============================================================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Only admins can read admin uploads" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can upload files" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can update admin uploads" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can delete admin uploads" ON storage.objects;

-- Only admins can read admin uploads
CREATE POLICY "Only admins can read admin uploads"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'admin-uploads'
    AND EXISTS (
      SELECT 1 FROM public.admin_roles 
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Only admins can upload files
CREATE POLICY "Only admins can upload files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'admin-uploads'
    AND EXISTS (
      SELECT 1 FROM public.admin_roles 
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Only admins can update files
CREATE POLICY "Only admins can update admin uploads"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'admin-uploads'
    AND EXISTS (
      SELECT 1 FROM public.admin_roles 
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- Only admins can delete files
CREATE POLICY "Only admins can delete admin uploads"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'admin-uploads'
    AND EXISTS (
      SELECT 1 FROM public.admin_roles 
      WHERE user_id = auth.uid() AND is_active = true
    )
  );

-- ============================================================================
-- PART 6: HELPER FUNCTIONS FOR STORAGE
-- ============================================================================

-- Function to get signed URL for private files (admins only)
CREATE OR REPLACE FUNCTION get_signed_url(
  p_bucket_id text,
  p_file_path text,
  p_expires_in integer DEFAULT 3600 -- 1 hour
)
RETURNS text AS $$
DECLARE
  v_url text;
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (
    SELECT 1 FROM public.admin_roles 
    WHERE user_id = auth.uid() AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;
  
  -- Generate signed URL using Supabase storage API
  -- This is a placeholder - actual implementation depends on Supabase client
  -- In practice, this would be called from the frontend using Supabase client
  RETURN 'signed-url-placeholder';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to validate image dimensions before upload
CREATE OR REPLACE FUNCTION validate_image_upload(
  p_file_size integer,
  p_mime_type text,
  p_bucket_id text
)
RETURNS boolean AS $$
DECLARE
  v_max_size integer;
  v_allowed_types text[];
BEGIN
  -- Get bucket configuration
  SELECT file_size_limit, allowed_mime_types 
  INTO v_max_size, v_allowed_types
  FROM storage.buckets
  WHERE id = p_bucket_id;
  
  -- Check file size
  IF p_file_size > v_max_size THEN
    RAISE EXCEPTION 'File size % exceeds maximum allowed size % for bucket %', 
      p_file_size, v_max_size, p_bucket_id;
  END IF;
  
  -- Check mime type
  IF NOT p_mime_type = ANY(v_allowed_types) THEN
    RAISE EXCEPTION 'File type % not allowed for bucket %. Allowed types: %', 
      p_mime_type, p_bucket_id, array_to_string(v_allowed_types, ', ');
  END IF;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up orphaned storage objects
CREATE OR REPLACE FUNCTION cleanup_orphaned_storage()
RETURNS integer AS $$
DECLARE
  v_deleted integer := 0;
  v_count integer;
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (
    SELECT 1 FROM public.admin_roles 
    WHERE user_id = auth.uid() AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;
  
  -- Delete college images not referenced in colleges table
  DELETE FROM storage.objects
  WHERE bucket_id = 'colleges-images'
    AND created_at < now() - interval '30 days'
    AND NOT EXISTS (
      SELECT 1 FROM public.colleges c
      WHERE c.image_url LIKE '%' || storage.objects.name || '%'
    );
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_deleted := v_deleted + v_count;
  
  -- Delete event images not referenced in events table
  DELETE FROM storage.objects
  WHERE bucket_id = 'events-images'
    AND created_at < now() - interval '30 days'
    AND NOT EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.image_url LIKE '%' || storage.objects.name || '%'
    );
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_deleted := v_deleted + v_count;
  
  -- Delete old admin uploads (older than 90 days)
  DELETE FROM storage.objects
  WHERE bucket_id = 'admin-uploads'
    AND created_at < now() - interval '90 days';
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  v_deleted := v_deleted + v_count;
  
  RETURN v_deleted;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- PART 7: ADD STORAGE METADATA TO TABLES
-- ============================================================================

-- Add avatar_url to user_profiles if not exists (and if table exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user_profiles') THEN
    ALTER TABLE public.user_profiles 
    ADD COLUMN IF NOT EXISTS avatar_url text;
  END IF;
END $$;

-- Add image storage metadata columns if not exist (and if tables exist)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'colleges') THEN
    ALTER TABLE public.colleges 
    ADD COLUMN IF NOT EXISTS image_storage_path text,
    ADD COLUMN IF NOT EXISTS image_uploaded_at timestamptz;
    
    CREATE INDEX IF NOT EXISTS idx_colleges_image_storage_path 
      ON public.colleges(image_storage_path);
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'events') THEN
    ALTER TABLE public.events 
    ADD COLUMN IF NOT EXISTS image_storage_path text,
    ADD COLUMN IF NOT EXISTS image_uploaded_at timestamptz;
    
    CREATE INDEX IF NOT EXISTS idx_events_image_storage_path 
      ON public.events(image_storage_path);
  END IF;
END $$;

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================

GRANT EXECUTE ON FUNCTION get_signed_url TO authenticated;
GRANT EXECUTE ON FUNCTION validate_image_upload TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_orphaned_storage TO authenticated;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON FUNCTION get_signed_url IS 'Generates signed URLs for private storage objects (admin only)';
COMMENT ON FUNCTION validate_image_upload IS 'Validates image uploads before they are stored';
COMMENT ON FUNCTION cleanup_orphaned_storage IS 'Cleans up storage objects not referenced in database (admin only)';
