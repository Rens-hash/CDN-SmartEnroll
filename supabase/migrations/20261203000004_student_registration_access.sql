-- Allow a signed-up student to create only their own public user record.
GRANT INSERT ON TABLE public.users TO authenticated;

CREATE POLICY "Students can register own user record"
    ON public.users FOR INSERT
    TO authenticated
    WITH CHECK (id = auth.uid() AND role = 'student');
