ALTER TABLE public.enrollment_applications
    ADD COLUMN IF NOT EXISTS elementary_intermediate_school TEXT,
    ADD COLUMN IF NOT EXISTS elementary_intermediate_address TEXT,
    ADD COLUMN IF NOT EXISTS elementary_intermediate_inclusive_years TEXT,
    ADD COLUMN IF NOT EXISTS junior_high_school TEXT,
    ADD COLUMN IF NOT EXISTS junior_high_address TEXT,
    ADD COLUMN IF NOT EXISTS junior_high_inclusive_years TEXT,
    ADD COLUMN IF NOT EXISTS senior_high_school TEXT,
    ADD COLUMN IF NOT EXISTS senior_high_address TEXT,
    ADD COLUMN IF NOT EXISTS senior_high_inclusive_years TEXT;
