-- Keep a single active academic year. Prefer the year used by the active
-- enrollment period, then the most recent year if more than one is active.
WITH ranked_active_years AS (
    SELECT
        ay.id,
        ROW_NUMBER() OVER (
            ORDER BY
                EXISTS (
                    SELECT 1
                    FROM public.enrollment_periods ep
                    WHERE ep.academic_year_id = ay.id
                      AND ep.is_open = true
                ) DESC,
                ay.year_start DESC,
                ay.year_end DESC,
                ay.created_at DESC,
                ay.id
        ) AS active_rank
    FROM public.academic_years ay
    WHERE ay.is_active = true
)
UPDATE public.academic_years ay
SET is_active = false
FROM ranked_active_years ranked
WHERE ay.id = ranked.id
  AND ranked.active_rank > 1;

CREATE UNIQUE INDEX IF NOT EXISTS academic_years_single_active_idx
    ON public.academic_years (is_active)
    WHERE is_active = true;

-- Maintain an atomic per-year counter instead of deriving reference numbers
-- from a row count, which can collide when submissions happen concurrently.
CREATE TABLE IF NOT EXISTS public.enrollment_reference_counters (
    year_code TEXT PRIMARY KEY,
    last_value BIGINT NOT NULL CHECK (last_value >= 0)
);

REVOKE ALL ON TABLE public.enrollment_reference_counters
    FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.generate_reference_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    current_year_code TEXT;
    next_reference_number BIGINT;
BEGIN
    IF NEW.reference_number IS NOT NULL AND NEW.reference_number <> '' THEN
        RETURN NEW;
    END IF;

    current_year_code := TO_CHAR(CURRENT_DATE, 'YY');

    INSERT INTO public.enrollment_reference_counters (year_code, last_value)
    VALUES (
        current_year_code,
        COALESCE(
            (
                SELECT MAX(SUBSTRING(application.reference_number FROM 7)::BIGINT)
                FROM public.enrollment_applications AS application
                WHERE application.reference_number ~ (
                    '^EN-' || current_year_code || '-[0-9]+$'
                )
            ),
            0
        )
    )
    ON CONFLICT (year_code) DO NOTHING;

    UPDATE public.enrollment_reference_counters
    SET last_value = last_value + 1
    WHERE year_code = current_year_code
    RETURNING last_value INTO next_reference_number;

    NEW.reference_number :=
        'EN-' || current_year_code || '-' ||
        LPAD(
            next_reference_number::TEXT,
            GREATEST(6, LENGTH(next_reference_number::TEXT)),
            '0'
        );

    RETURN NEW;
END;
$$;
