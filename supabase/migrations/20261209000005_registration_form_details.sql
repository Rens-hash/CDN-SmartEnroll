ALTER TABLE public.enrollment_applications
    ADD COLUMN IF NOT EXISTS major TEXT,
    ADD COLUMN IF NOT EXISTS permanent_address TEXT,
    ADD COLUMN IF NOT EXISTS religion TEXT,
    ADD COLUMN IF NOT EXISTS place_of_birth TEXT,
    ADD COLUMN IF NOT EXISTS parents TEXT,
    ADD COLUMN IF NOT EXISTS is_indigenous BOOLEAN,
    ADD COLUMN IF NOT EXISTS indigenous_group TEXT,
    ADD COLUMN IF NOT EXISTS is_4ps_member BOOLEAN,
    ADD COLUMN IF NOT EXISTS four_ps_inclusive_years TEXT,
    ADD COLUMN IF NOT EXISTS elementary_primary_school TEXT,
    ADD COLUMN IF NOT EXISTS elementary_primary_inclusive_years TEXT,
    ADD COLUMN IF NOT EXISTS college_last_attended TEXT,
    ADD COLUMN IF NOT EXISTS remarks_honor TEXT;
