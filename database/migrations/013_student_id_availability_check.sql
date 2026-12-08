-- Check availability without exposing other students' profile data through RLS.
CREATE OR REPLACE FUNCTION public.is_student_number_available(p_student_number TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT auth.uid() IS NOT NULL
       AND EXISTS (
            SELECT 1
            FROM public.student_profiles AS own_profile
            WHERE own_profile.user_id = auth.uid()
              AND own_profile.student_classification IN ('old', 'returning')
              AND own_profile.student_number IS NULL
       )
       AND NOT EXISTS (
        SELECT 1
        FROM public.student_profiles AS profile
        WHERE profile.student_number = p_student_number
          AND profile.user_id <> auth.uid()
    );
$$;

REVOKE ALL ON FUNCTION public.is_student_number_available(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_student_number_available(TEXT) TO authenticated;
