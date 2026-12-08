ALTER TABLE public.student_profiles
    ADD COLUMN IF NOT EXISTS student_classification TEXT;

-- Existing classification values can be recovered from each student's latest application.
WITH latest_classifications AS (
    SELECT DISTINCT ON (application.student_id)
        application.student_id,
        application.student_classification
    FROM public.enrollment_applications AS application
    ORDER BY application.student_id, application.created_at DESC, application.id DESC
)
UPDATE public.student_profiles AS profile
SET student_classification = latest.student_classification
FROM latest_classifications AS latest
WHERE profile.id = latest.student_id
  AND profile.student_classification IS NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'student_profiles_classification_check'
          AND conrelid = 'public.student_profiles'::regclass
    ) THEN
        ALTER TABLE public.student_profiles
            ADD CONSTRAINT student_profiles_classification_check
            CHECK (
                student_classification IS NULL
                OR student_classification IN ('new', 'old', 'transferee', 'returning')
            );
    END IF;
END;
$$;

ALTER TABLE public.enrollment_applications
    ADD COLUMN IF NOT EXISTS academic_standing TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'enrollment_applications_academic_standing_check'
          AND conrelid = 'public.enrollment_applications'::regclass
    ) THEN
        ALTER TABLE public.enrollment_applications
            ADD CONSTRAINT enrollment_applications_academic_standing_check
            CHECK (
                academic_standing IS NULL
                OR academic_standing IN ('regular', 'irregular')
            );
    END IF;
END;
$$;
