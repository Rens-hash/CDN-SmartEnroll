CREATE OR REPLACE FUNCTION public.notify_staff_about_activity(
    p_type TEXT,
    p_title TEXT,
    p_message TEXT,
    p_link TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    SELECT id, p_type, p_title, p_message, p_link
    FROM public.users
    WHERE role IN ('admin', 'registrar')
      AND COALESCE(is_active, true);
END;
$$;

REVOKE ALL ON FUNCTION public.notify_staff_about_activity(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.notify_staff_on_student_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NEW.role = 'student' THEN
        PERFORM public.notify_staff_about_activity(
            'info',
            'New student registration',
            'A new student account has registered. Review the student list.',
            '/admin/students'
        );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_staff_on_student_signup ON public.users;
CREATE TRIGGER notify_staff_on_student_signup
    AFTER INSERT ON public.users
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_staff_on_student_signup();

CREATE OR REPLACE FUNCTION public.notify_enrollment_status_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_student_user_id UUID;
    v_student_name TEXT;
    v_type TEXT;
    v_message TEXT;
    v_link TEXT;
BEGIN
    IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;

    SELECT sp.user_id,
           COALESCE(NULLIF(BTRIM(CONCAT_WS(' ', sp.first_name, sp.middle_name, sp.last_name)), ''), 'A student')
    INTO v_student_user_id, v_student_name
    FROM public.student_profiles AS sp
    WHERE sp.id = NEW.student_id;

    IF NEW.status IN ('submitted', 'under_review') THEN
        PERFORM public.notify_staff_about_activity(
            'info',
            'Enrollment application needs review',
            FORMAT('%s has an enrollment application ready for review.', v_student_name),
            '/admin/enrollments'
        );
    END IF;

    CASE NEW.status
        WHEN 'submitted' THEN
            v_type := 'success';
            v_message := 'Your enrollment application was submitted and is awaiting review.';
            v_link := '/student/review';
        WHEN 'under_review' THEN
            v_type := 'info';
            v_message := 'Your enrollment application is now under review.';
            v_link := '/student/review';
        WHEN 'requirements_incomplete' THEN
            v_type := 'warning';
            v_message := 'Your enrollment application needs additional requirements.';
            v_link := '/student/requirements';
        WHEN 'for_revision' THEN
            v_type := 'warning';
            v_message := 'Your enrollment application needs revision.';
            v_link := '/student/review';
        WHEN 'approved' THEN
            v_type := 'success';
            v_message := 'Your enrollment application has been approved.';
            v_link := '/student/review';
        WHEN 'officially_enrolled' THEN
            v_type := 'success';
            v_message := 'You are officially enrolled.';
            v_link := '/student/dashboard';
        WHEN 'rejected' THEN
            v_type := 'error';
            v_message := 'Your enrollment application was rejected.';
            v_link := '/student/review';
        ELSE
            RETURN NEW;
    END CASE;

    IF NULLIF(NEW.approval_remarks, '') IS NOT NULL THEN
        v_message := v_message || ' ' || NEW.approval_remarks;
    END IF;

    IF v_student_user_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, type, title, message, link)
        VALUES (
            v_student_user_id,
            v_type,
            'Enrollment status updated',
            v_message,
            v_link
        );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_enrollment_status_changes ON public.enrollment_applications;
CREATE TRIGGER notify_enrollment_status_changes
    AFTER UPDATE OF status ON public.enrollment_applications
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_enrollment_status_changes();

CREATE OR REPLACE FUNCTION public.notify_student_document_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_student_user_id UUID;
    v_student_name TEXT;
    v_requirement_name TEXT;
    v_type TEXT;
    v_title TEXT;
    v_message TEXT;
BEGIN
    SELECT sp.user_id,
           COALESCE(NULLIF(BTRIM(CONCAT_WS(' ', sp.first_name, sp.middle_name, sp.last_name)), ''), 'A student'),
           rd.name
    INTO v_student_user_id, v_student_name, v_requirement_name
    FROM public.student_profiles AS sp
    LEFT JOIN public.requirement_definitions AS rd
      ON rd.id = NEW.requirement_definition_id
    WHERE sp.id = NEW.student_id;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status IN ('submitted', 'pending_verification') THEN
            PERFORM public.notify_staff_about_activity(
                'info',
                'Student credential needs review',
                FORMAT('%s uploaded %s for review.', v_student_name, COALESCE(v_requirement_name, 'a document')),
                '/admin/enrollments'
            );
        END IF;
        RETURN NEW;
    END IF;

    IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
        RETURN NEW;
    END IF;

    IF NEW.status IN ('submitted', 'pending_verification') THEN
        PERFORM public.notify_staff_about_activity(
            'info',
            'Student credential needs review',
            FORMAT('%s resubmitted %s for review.', v_student_name, COALESCE(v_requirement_name, 'a document')),
            '/admin/enrollments'
        );
        RETURN NEW;
    END IF;

    CASE NEW.status
        WHEN 'verified' THEN
            v_type := 'success';
            v_title := 'Credential verified';
            v_message := FORMAT('Your %s credential has been verified.', COALESCE(v_requirement_name, 'uploaded'));
        WHEN 'rejected' THEN
            v_type := 'error';
            v_title := 'Credential requires attention';
            v_message := COALESCE(NULLIF(NEW.remarks, ''), NULLIF(NEW.rejection_reason, ''), 'Your credential was rejected and needs to be resubmitted.');
        WHEN 'needs_resubmission' THEN
            v_type := 'warning';
            v_title := 'Credential needs resubmission';
            v_message := COALESCE(NULLIF(NEW.remarks, ''), 'Please resubmit your credential.');
        ELSE
            RETURN NEW;
    END CASE;

    IF v_student_user_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, type, title, message, link)
        VALUES (
            v_student_user_id,
            v_type,
            v_title,
            v_message,
            '/student/requirements'
        );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notify_staff_on_student_document_upload ON public.student_documents;
CREATE TRIGGER notify_staff_on_student_document_upload
    AFTER INSERT ON public.student_documents
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_student_document_changes();

DROP TRIGGER IF EXISTS notify_student_on_document_review ON public.student_documents;
CREATE TRIGGER notify_student_on_document_review
    AFTER UPDATE OF status ON public.student_documents
    FOR EACH ROW
    EXECUTE FUNCTION public.notify_student_document_changes();

DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can delete own notifications"
    ON public.notifications FOR DELETE
    USING (user_id = auth.uid());

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_publication
        WHERE pubname = 'supabase_realtime'
    ) AND NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'notifications'
    ) THEN
        EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications';
    END IF;
END;
$$;
