CREATE OR REPLACE FUNCTION public.create_student_user_on_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NEW.raw_user_meta_data ->> 'role' = 'student'
       OR NEW.raw_app_meta_data ->> 'provider' = 'google' THEN
        INSERT INTO public.users (id, email, role, is_active)
        VALUES (NEW.id, NEW.email, 'student', true)
        ON CONFLICT (id) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;
