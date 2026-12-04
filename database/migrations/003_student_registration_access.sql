-- Grant API table access required by the application.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Students may create only their own student user record.
CREATE POLICY "Students can register own user record"
    ON public.users FOR INSERT
    TO authenticated
    WITH CHECK (id = auth.uid() AND role = 'student');
