-- Migration: Add User Isolation and RLS Policies
-- Purpose: Enable multi-user data privacy with Row Level Security
-- Date: 2026-03-21

-- 1. Add user_id column to prescriptions table
ALTER TABLE prescriptions
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. Create index on user_id for faster queries
CREATE INDEX IF NOT EXISTS idx_prescriptions_user_id ON prescriptions(user_id);

-- 3. Enable Row Level Security on prescriptions table
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;

-- 4. Drop existing policies if any (to recreate them)
DROP POLICY IF EXISTS prescriptions_select_policy ON prescriptions;
DROP POLICY IF EXISTS prescriptions_insert_policy ON prescriptions;
DROP POLICY IF EXISTS prescriptions_update_policy ON prescriptions;
DROP POLICY IF EXISTS prescriptions_delete_policy ON prescriptions;

-- 5. Create RLS policies for prescriptions table
-- SELECT: Users can only see their own prescriptions
CREATE POLICY prescriptions_select_policy ON prescriptions
  FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT: Users can only create prescriptions for themselves
CREATE POLICY prescriptions_insert_policy ON prescriptions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: Users can only update their own prescriptions
CREATE POLICY prescriptions_update_policy ON prescriptions
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE: Users can only delete their own prescriptions
CREATE POLICY prescriptions_delete_policy ON prescriptions
  FOR DELETE
  USING (auth.uid() = user_id);

-- 6. Add user_id column to medicine_doses table (if exists)
-- This tracks dose adherence per user
ALTER TABLE IF EXISTS medicine_doses
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- 7-9. Configure medicine_doses ONLY if the table exists
DO $$
BEGIN
  IF to_regclass('public.medicine_doses') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_medicine_doses_user_id ON public.medicine_doses(user_id);
    ALTER TABLE public.medicine_doses ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS medicine_doses_select_policy ON public.medicine_doses;
    DROP POLICY IF EXISTS medicine_doses_insert_policy ON public.medicine_doses;
    DROP POLICY IF EXISTS medicine_doses_update_policy ON public.medicine_doses;
    DROP POLICY IF EXISTS medicine_doses_delete_policy ON public.medicine_doses;

    CREATE POLICY medicine_doses_select_policy ON public.medicine_doses
      FOR SELECT
      USING (auth.uid() = user_id);

    CREATE POLICY medicine_doses_insert_policy ON public.medicine_doses
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);

    CREATE POLICY medicine_doses_update_policy ON public.medicine_doses
      FOR UPDATE
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);

    CREATE POLICY medicine_doses_delete_policy ON public.medicine_doses
      FOR DELETE
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- 10. Populate user_id for existing prescriptions (if any anon users)
-- NOTE: This sets user_id to auth.uid() for current session
-- Existing prescriptions without user_id will not be accessible after RLS is enabled
-- To safely migrate, either:
--   a) Delete all prescriptions before enabling RLS, OR
--   b) Assign user_id manually for important records
UPDATE prescriptions
SET user_id = auth.uid()
WHERE user_id IS NULL AND auth.uid() IS NOT NULL;

-- 11. Summary of Changes:
-- - prescriptions table now has user_id foreign key
-- - medicines table (if referenced) should have user_id in same way
-- - RLS enabled: each user can ONLY see/edit/delete their own data
-- - auth.uid() function automatically returns current logged-in user
-- - ON DELETE CASCADE: deleting user also deletes all their prescriptions
-- - Indexes created for performance: queries filter by user_id efficiently

-- 12. Verification Queries (run after migration):
-- SELECT COUNT(*) FROM prescriptions WHERE user_id = auth.uid();
-- SELECT COUNT(*) FROM medicine_doses WHERE user_id = auth.uid();

-- 13. Ensure allergy profile table exists for Milestone 4
CREATE TABLE IF NOT EXISTS public.allergies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  allergy text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_allergies_user_id ON public.allergies(user_id);
ALTER TABLE public.allergies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS allergies_select_policy ON public.allergies;
DROP POLICY IF EXISTS allergies_insert_policy ON public.allergies;
DROP POLICY IF EXISTS allergies_update_policy ON public.allergies;
DROP POLICY IF EXISTS allergies_delete_policy ON public.allergies;

CREATE POLICY allergies_select_policy ON public.allergies
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY allergies_insert_policy ON public.allergies
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY allergies_update_policy ON public.allergies
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY allergies_delete_policy ON public.allergies
  FOR DELETE
  USING (auth.uid() = user_id);

-- 14. Ensure storage bucket and policies support authenticated uploads
INSERT INTO storage.buckets (id, name, public)
VALUES ('prescriptions', 'prescriptions', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS storage_prescriptions_insert_anon ON storage.objects;
DROP POLICY IF EXISTS storage_prescriptions_select_anon ON storage.objects;
DROP POLICY IF EXISTS storage_prescriptions_insert_auth ON storage.objects;
DROP POLICY IF EXISTS storage_prescriptions_select_auth ON storage.objects;

CREATE POLICY storage_prescriptions_insert_anon ON storage.objects
  FOR INSERT TO anon
  WITH CHECK (bucket_id = 'prescriptions');

CREATE POLICY storage_prescriptions_select_anon ON storage.objects
  FOR SELECT TO anon
  USING (bucket_id = 'prescriptions');

CREATE POLICY storage_prescriptions_insert_auth ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'prescriptions');

CREATE POLICY storage_prescriptions_select_auth ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'prescriptions');
