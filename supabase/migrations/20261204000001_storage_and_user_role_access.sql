-- AuthContext reads the signed-in user's role from public.users.
GRANT SELECT ON TABLE public.users TO authenticated;

DROP POLICY IF EXISTS "Students can delete own unverified documents"
    ON public.student_documents;
CREATE POLICY "Students can delete own unverified documents"
    ON public.student_documents FOR DELETE
    TO authenticated
    USING (
        student_id = public.get_student_profile_id()
        AND status <> 'verified'
    );

-- Student documents are private and limited to the supported upload formats.
INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'student-documents',
    'student-documents',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'application/pdf']::text[]
)
ON CONFLICT (id) DO UPDATE
SET
    name = EXCLUDED.name,
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Replace the older auth.uid()-based policies: document paths use student profile IDs.
DROP POLICY IF EXISTS "Students can upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Students can view own documents" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view all documents" ON storage.objects;
DROP POLICY IF EXISTS "Students can delete own documents" ON storage.objects;

CREATE POLICY "Students can upload documents"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'student-documents'
        AND (storage.foldername(name))[1] = public.get_student_profile_id()::text
    );

CREATE POLICY "Students can view own documents"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'student-documents'
        AND (storage.foldername(name))[1] = public.get_student_profile_id()::text
    );

CREATE POLICY "Admins can view all documents"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'student-documents'
        AND public.is_admin_or_registrar()
    );

CREATE POLICY "Students can delete own documents"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'student-documents'
        AND (storage.foldername(name))[1] = public.get_student_profile_id()::text
    );
