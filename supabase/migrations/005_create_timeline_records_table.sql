-- Migration: Create Timeline Records Table
-- Purpose: Store all medical events (prescriptions, lab reports, schedules) in a central timeline
-- Date: 2026-03-22

-- 1. Create records_timeline table
CREATE TABLE IF NOT EXISTS public.records_timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (record_type IN ('prescription', 'lab_report', 'schedule')),
  reference_id text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  meta jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_records_timeline_user_id ON public.records_timeline(user_id);
CREATE INDEX IF NOT EXISTS idx_records_timeline_type ON public.records_timeline(record_type);
CREATE INDEX IF NOT EXISTS idx_records_timeline_occurred_at ON public.records_timeline(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_records_timeline_user_type ON public.records_timeline(user_id, record_type);

-- 3. Enable RLS on records_timeline
ALTER TABLE public.records_timeline ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS policies
-- Allow users to read only their own timeline records
CREATE POLICY records_timeline_select_policy ON public.records_timeline
  FOR SELECT
  USING (auth.uid() = user_id);

-- Allow users to insert their own timeline records
CREATE POLICY records_timeline_insert_policy ON public.records_timeline
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own timeline records
CREATE POLICY records_timeline_update_policy ON public.records_timeline
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their own timeline records
CREATE POLICY records_timeline_delete_policy ON public.records_timeline
  FOR DELETE
  USING (auth.uid() = user_id);

-- 5. Create function to automatically add timeline records when prescriptions are created
-- This trigger fires after a prescription is inserted
CREATE OR REPLACE FUNCTION public.add_prescription_to_timeline()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.records_timeline (user_id, record_type, reference_id, occurred_at, meta)
  VALUES (
    NEW.user_id,
    'prescription',
    NEW.id,
    NEW.created_at,
    jsonb_build_object(
      'medicines_count', ((NEW.medicines::text)::jsonb -> 0) IS NOT NULL,
      'extracted_text_preview', SUBSTRING(NEW.extracted_text, 1, 100),
      'confidence_score', 75
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. Drop existing trigger if it exists
DROP TRIGGER IF EXISTS prescription_timeline_trigger ON public.prescriptions;

-- 7. Create trigger for prescriptions table
CREATE TRIGGER prescription_timeline_trigger
  AFTER INSERT ON public.prescriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.add_prescription_to_timeline();

-- 8. Add function to automatically add lab report timeline records
CREATE OR REPLACE FUNCTION public.add_lab_report_to_timeline()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.records_timeline (user_id, record_type, reference_id, occurred_at, meta)
  VALUES (
    NEW.user_id,
    'lab_report',
    NEW.id,
    NEW.created_at,
    jsonb_build_object(
      'file_name', NEW.file_name,
      'source_type', NEW.source_type
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 9. Create trigger for lab_reports table (if it exists)
-- Note: This is conditional as lab_reports table may not exist yet
DO $$
BEGIN
  IF to_regclass('public.lab_reports') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS lab_report_timeline_trigger ON public.lab_reports;
    
    CREATE TRIGGER lab_report_timeline_trigger
      AFTER INSERT ON public.lab_reports
      FOR EACH ROW
      EXECUTE FUNCTION public.add_lab_report_to_timeline();
  END IF;
END $$;

-- 10. Migration verification queries
-- SELECT COUNT(*) FROM public.records_timeline;
-- SELECT * FROM public.records_timeline WHERE user_id = auth.uid() ORDER BY occurred_at DESC LIMIT 10;
-- SELECT record_type, COUNT(*) as count FROM public.records_timeline WHERE user_id = auth.uid() GROUP BY record_type;
