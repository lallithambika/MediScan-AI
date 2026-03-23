-- Migration: Fix RLS policies for image uploads and add user isolation
-- Purpose: Allow both authenticated and anonymous users to upload images
-- Date: 2026-03-22

-- 1. Add user_id column to prescriptions table if not exists
ALTER TABLE public.prescriptions
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. Create index on user_id for better query performance
CREATE INDEX IF NOT EXISTS idx_prescriptions_user_id ON public.prescriptions(user_id);

-- 3. Drop old RLS policies on prescriptions table
DROP POLICY IF EXISTS "Allow anon read prescriptions" ON public.prescriptions;
DROP POLICY IF EXISTS "Allow anon insert prescriptions" ON public.prescriptions;

-- 4. Create new RLS policies for prescriptions table

-- Anonymous users can read all (for backwards compatibility) and insert with null user_id
CREATE POLICY "Allow anon read prescriptions"
ON public.prescriptions
FOR SELECT
TO anon
USING (true);

CREATE POLICY "Allow anon insert prescriptions"
ON public.prescriptions
FOR INSERT
TO anon
WITH CHECK (user_id IS NULL);

-- Authenticated users can only read their own prescriptions
CREATE POLICY "Allow users read own prescriptions"
ON public.prescriptions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Authenticated users can insert prescriptions for themselves
CREATE POLICY "Allow users insert own prescriptions"
ON public.prescriptions
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Authenticated users can update their own prescriptions
CREATE POLICY "Allow users update own prescriptions"
ON public.prescriptions
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Authenticated users can delete their own prescriptions
CREATE POLICY "Allow users delete own prescriptions"
ON public.prescriptions
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 5. Fix storage bucket RLS policies for prescriptions

-- Drop old anonymous-only policies
DROP POLICY IF EXISTS "Allow anon upload prescription objects" ON storage.objects;
DROP POLICY IF EXISTS "Allow anon read prescription objects" ON storage.objects;

-- Create policies that allow both anon and authenticated users to upload/read
CREATE POLICY "Allow upload prescription objects"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'prescriptions');

CREATE POLICY "Allow read prescription objects"
ON storage.objects
FOR SELECT
USING (bucket_id = 'prescriptions');

-- Create policy to allow users to delete their own objects
CREATE POLICY "Allow delete own prescription objects"
ON storage.objects
FOR DELETE
USING (bucket_id = 'prescriptions' AND auth.uid() = owner);

-- 6. Ensure RLS is enabled on storage
-- Note: RLS on storage.objects is global and controlled via Supabase dashboard
-- But our policies above should cover the needs

-- 7. Create index on storage owner for efficient deletion queries
-- ALTER TABLE storage.objects ADD INDEX IF NOT EXISTS idx_storage_owner ON owner;
-- Note: This is managed by Supabase and doesn't need manual indexing

-- 8. Verify the migration worked
-- Run these queries to check:
-- SELECT COUNT(*) as total_prescriptions FROM public.prescriptions;
-- SELECT COUNT(*) as total_with_user_id FROM public.prescriptions WHERE user_id IS NOT NULL;
-- SELECT COUNT(*) as total_without_user_id FROM public.prescriptions WHERE user_id IS NULL;
