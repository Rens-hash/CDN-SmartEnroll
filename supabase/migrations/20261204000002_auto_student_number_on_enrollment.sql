CREATE OR REPLACE FUNCTION public.assign_student_number_for_enrollment()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_profile_id UUID;
    v_student_number TEXT;
    v_year TEXT := TO_CHAR(CURRENT_DATE, 'YYYY');
    v_next_number INTEGER;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    SELECT id, student_number
    INTO v_profile_id, v_student_number
    FROM public.student_profiles
    WHERE user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Student profile not found';
    END IF;

    IF v_student_number IS NOT NULL THEN
        RETURN v_student_number;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.enrollment_applications
        WHERE student_id = v_profile_id
          AND status IN ('in_progress', 'for_revision')
          AND student_classification IN ('new', 'transferee')
    ) THEN
        RAISE EXCEPTION 'A student number can only be assigned to a new enrollment' USING ERRCODE = '42501';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtextextended('student-number:' || v_year, 0)
    );

    SELECT COALESCE(
        MAX(SUBSTRING(student_number FROM 6)::INTEGER),
        0
    ) + 1
    INTO v_next_number
    FROM public.student_profiles
    WHERE student_number ~ ('^' || v_year || '-[0-9]{4}$');

    IF v_next_number > 9999 THEN
        RAISE EXCEPTION 'No student numbers remain for this year';
    END IF;

    v_student_number := v_year || '-' || LPAD(v_next_number::TEXT, 4, '0');

    UPDATE public.student_profiles
    SET student_number = v_student_number
    WHERE id = v_profile_id
      AND student_number IS NULL;

    RETURN v_student_number;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_student_number_for_enrollment() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.assign_student_number_for_enrollment() TO authenticated;
