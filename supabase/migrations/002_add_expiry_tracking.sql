-- Migration: Add Expiry Date Tracking to Medicines
-- This migration extends the prescriptions table to better support expiry date tracking

-- NOTE: The medicines array in prescriptions table is stored as JSONB.
-- Each medicine object in the array now includes an optional expiryDate field (YYYY-MM-DD format)

-- Example medicine object after migration:
-- {
--   "id": "med-123",
--   "name": "Paracetamol",
--   "dosage": "500mg",
--   "expiryDate": "2026-06-15",
--   "frequency": "Three times daily",
--   "schedule": ["morning", "afternoon", "night"],
--   ... other fields
-- }

-- Create index for faster queries on expiry dates (if needed for future queries)
CREATE INDEX IF NOT EXISTS idx_prescriptions_medicines_expiry 
ON public.prescriptions 
USING GIN (medicines)
WHERE medicines IS NOT NULL;

-- Optional: Create a view for medicines with expiry information
-- This can be used for future analytics or reporting
CREATE OR REPLACE VIEW medicines_with_expiry AS
SELECT 
  p.id as prescription_id,
  p.created_at,
  medicines.elem as medicine_data,
  (medicines.elem->>'name') as medicine_name,
  (medicines.elem->>'expiryDate') as expiry_date
FROM public.prescriptions p,
LATERAL jsonb_array_elements(p.medicines) AS medicines(elem)
WHERE (medicines.elem->>'expiryDate') IS NOT NULL;

-- Add comment to document the schema change
COMMENT ON TABLE public.prescriptions IS 'Prescriptions with extracted medicines. Each medicine can include an expiryDate field in YYYY-MM-DD format.';
