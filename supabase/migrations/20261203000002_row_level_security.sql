-- SMART ENROLL Database Schema
-- Migration 002: Row Level Security (RLS) Policies
-- Description: Implements security policies to restrict data access based on user roles

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.year_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_prerequisites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curricula ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instructors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classrooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requirement_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requirement_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollment_status_history ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- HELPER FUNCTIONS FOR RLS
-- ============================================================================

-- Function to get current user's role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
    SELECT role FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role = 'admin'
    );
$$ LANGUAGE sql SECURITY DEFINER;

-- Function to check if user is admin or registrar
CREATE OR REPLACE FUNCTION is_admin_or_registrar()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role IN ('admin', 'registrar')
    );
$$ LANGUAGE sql SECURITY DEFINER;

-- Function to check if user is a student
CREATE OR REPLACE FUNCTION is_student()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.users 
        WHERE id = auth.uid() AND role = 'student'
    );
$$ LANGUAGE sql SECURITY DEFINER;

-- Function to get student profile ID from auth user
CREATE OR REPLACE FUNCTION get_student_profile_id()
RETURNS UUID AS $$
    SELECT id FROM public.student_profiles WHERE user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- ============================================================================
-- USERS TABLE POLICIES
-- ============================================================================

-- Users can view their own record
CREATE POLICY "Users can view own record"
    ON public.users FOR SELECT
    USING (id = auth.uid());

-- Admins can view all users
CREATE POLICY "Admins can view all users"
    ON public.users FOR SELECT
    USING (is_admin());

-- Users can update their own record
CREATE POLICY "Users can update own record"
    ON public.users FOR UPDATE
    USING (id = auth.uid());

-- ============================================================================
-- STUDENT PROFILES POLICIES
-- ============================================================================

-- Students can view their own profile
CREATE POLICY "Students can view own profile"
    ON public.student_profiles FOR SELECT
    USING (user_id = auth.uid());

-- Admin/Registrar can view all student profiles
CREATE POLICY "Admin can view all student profiles"
    ON public.student_profiles FOR SELECT
    USING (is_admin_or_registrar());

-- Students can insert their own profile
CREATE POLICY "Students can insert own profile"
    ON public.student_profiles FOR INSERT
    WITH CHECK (user_id = auth.uid());

-- Students can update their own profile
CREATE POLICY "Students can update own profile"
    ON public.student_profiles FOR UPDATE
    USING (user_id = auth.uid());

-- Admin can update any student profile
CREATE POLICY "Admin can update student profiles"
    ON public.student_profiles FOR UPDATE
    USING (is_admin());

-- ============================================================================
-- ADMIN PROFILES POLICIES
-- ============================================================================

-- Admin users can view their own profile
CREATE POLICY "Admin can view own profile"
    ON public.admin_profiles FOR SELECT
    USING (user_id = auth.uid());

-- Admins can view all admin profiles
CREATE POLICY "Admin can view all admin profiles"
    ON public.admin_profiles FOR SELECT
    USING (is_admin());

-- Only admins can insert admin profiles
CREATE POLICY "Admin can insert admin profiles"
    ON public.admin_profiles FOR INSERT
    WITH CHECK (is_admin());

-- Only admins can update admin profiles
CREATE POLICY "Admin can update admin profiles"
    ON public.admin_profiles FOR UPDATE
    USING (is_admin());

-- ============================================================================
-- ACADEMIC DATA POLICIES (Read-only for students, full access for admin)
-- ============================================================================

-- Academic Years
CREATE POLICY "Everyone can view academic years"
    ON public.academic_years FOR SELECT
    USING (true);

CREATE POLICY "Admin can manage academic years"
    ON public.academic_years FOR ALL
    USING (is_admin());

-- Semesters
CREATE POLICY "Everyone can view semesters"
    ON public.semesters FOR SELECT
    USING (true);

CREATE POLICY "Admin can manage semesters"
    ON public.semesters FOR ALL
    USING (is_admin());

-- Departments
CREATE POLICY "Everyone can view active departments"
    ON public.departments FOR SELECT
    USING (is_active = true OR is_admin_or_registrar());

CREATE POLICY "Admin can manage departments"
    ON public.departments FOR ALL
    USING (is_admin());

-- Programs
CREATE POLICY "Everyone can view active programs"
    ON public.programs FOR SELECT
    USING (is_active = true OR is_admin_or_registrar());

CREATE POLICY "Admin can manage programs"
    ON public.programs FOR ALL
    USING (is_admin());

-- Year Levels
CREATE POLICY "Everyone can view year levels"
    ON public.year_levels FOR SELECT
    USING (true);

CREATE POLICY "Admin can manage year levels"
    ON public.year_levels FOR ALL
    USING (is_admin());

-- ============================================================================
-- SUBJECT AND CURRICULUM POLICIES
-- ============================================================================

-- Subjects
CREATE POLICY "Everyone can view active subjects"
    ON public.subjects FOR SELECT
    USING (is_active = true OR is_admin_or_registrar());

CREATE POLICY "Admin can manage subjects"
    ON public.subjects FOR ALL
    USING (is_admin());

-- Subject Prerequisites
CREATE POLICY "Everyone can view prerequisites"
    ON public.subject_prerequisites FOR SELECT
    USING (true);

CREATE POLICY "Admin can manage prerequisites"
    ON public.subject_prerequisites FOR ALL
    USING (is_admin());

-- Curricula
CREATE POLICY "Everyone can view active curricula"
    ON public.curricula FOR SELECT
    USING (is_active = true OR is_admin_or_registrar());

CREATE POLICY "Admin can manage curricula"
    ON public.curricula FOR ALL
    USING (is_admin());

-- Curriculum Subjects
CREATE POLICY "Everyone can view curriculum subjects"
    ON public.curriculum_subjects FOR SELECT
    USING (true);

CREATE POLICY "Admin can manage curriculum subjects"
    ON public.curriculum_subjects FOR ALL
    USING (is_admin());

-- ============================================================================
-- SCHEDULE AND SECTION POLICIES
-- ============================================================================

-- Instructors
CREATE POLICY "Everyone can view active instructors"
    ON public.instructors FOR SELECT
    USING (is_active = true OR is_admin_or_registrar());

CREATE POLICY "Admin can manage instructors"
    ON public.instructors FOR ALL
    USING (is_admin());

-- Classrooms
CREATE POLICY "Everyone can view active classrooms"
    ON public.classrooms FOR SELECT
    USING (is_active = true OR is_admin_or_registrar());

CREATE POLICY "Admin can manage classrooms"
    ON public.classrooms FOR ALL
    USING (is_admin());

-- Sections
CREATE POLICY "Everyone can view active sections"
    ON public.sections FOR SELECT
    USING (is_active = true OR is_admin_or_registrar());

CREATE POLICY "Admin can manage sections"
    ON public.sections FOR ALL
    USING (is_admin());

-- Class Schedules
CREATE POLICY "Everyone can view class schedules"
    ON public.class_schedules FOR SELECT
    USING (true);

CREATE POLICY "Admin can manage class schedules"
    ON public.class_schedules FOR ALL
    USING (is_admin());

-- ============================================================================
-- ENROLLMENT PERIOD POLICIES
-- ============================================================================

CREATE POLICY "Everyone can view open enrollment periods"
    ON public.enrollment_periods FOR SELECT
    USING (is_open = true OR is_admin_or_registrar());

CREATE POLICY "Admin can manage enrollment periods"
    ON public.enrollment_periods FOR ALL
    USING (is_admin());

-- ============================================================================
-- ENROLLMENT APPLICATION POLICIES
-- ============================================================================

-- Students can view their own applications
CREATE POLICY "Students can view own applications"
    ON public.enrollment_applications FOR SELECT
    USING (student_id = get_student_profile_id());

-- Admin/Registrar can view all applications
CREATE POLICY "Admin can view all applications"
    ON public.enrollment_applications FOR SELECT
    USING (is_admin_or_registrar());

-- Students can insert their own applications
CREATE POLICY "Students can insert own applications"
    ON public.enrollment_applications FOR INSERT
    WITH CHECK (student_id = get_student_profile_id());

-- Students can update their own applications (only if not submitted)
CREATE POLICY "Students can update own applications"
    ON public.enrollment_applications FOR UPDATE
    USING (
        student_id = get_student_profile_id() 
        AND status IN ('not_started', 'in_progress', 'for_revision')
    );

-- Admin/Registrar can update any application
CREATE POLICY "Admin can update applications"
    ON public.enrollment_applications FOR UPDATE
    USING (is_admin_or_registrar());

-- ============================================================================
-- ENROLLMENT SUBJECTS POLICIES
-- ============================================================================

-- Students can view their own enrollment subjects
CREATE POLICY "Students can view own enrollment subjects"
    ON public.enrollment_subjects FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.enrollment_applications
            WHERE id = enrollment_application_id
            AND student_id = get_student_profile_id()
        )
    );

-- Admin can view all enrollment subjects
CREATE POLICY "Admin can view all enrollment subjects"
    ON public.enrollment_subjects FOR SELECT
    USING (is_admin_or_registrar());

-- Students can insert their own enrollment subjects
CREATE POLICY "Students can insert own enrollment subjects"
    ON public.enrollment_subjects FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.enrollment_applications
            WHERE id = enrollment_application_id
            AND student_id = get_student_profile_id()
            AND status IN ('in_progress', 'for_revision')
        )
    );

-- Students can delete their own enrollment subjects (before submission)
CREATE POLICY "Students can delete own enrollment subjects"
    ON public.enrollment_subjects FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.enrollment_applications
            WHERE id = enrollment_application_id
            AND student_id = get_student_profile_id()
            AND status IN ('in_progress', 'for_revision')
        )
    );

-- Admin can manage enrollment subjects
CREATE POLICY "Admin can manage enrollment subjects"
    ON public.enrollment_subjects FOR ALL
    USING (is_admin());

-- ============================================================================
-- REQUIREMENT POLICIES
-- ============================================================================

-- Requirement Definitions
CREATE POLICY "Everyone can view active requirements"
    ON public.requirement_definitions FOR SELECT
    USING (is_active = true OR is_admin());

CREATE POLICY "Admin can manage requirement definitions"
    ON public.requirement_definitions FOR ALL
    USING (is_admin());

-- Requirement Assignments
CREATE POLICY "Everyone can view requirement assignments"
    ON public.requirement_assignments FOR SELECT
    USING (true);

CREATE POLICY "Admin can manage requirement assignments"
    ON public.requirement_assignments FOR ALL
    USING (is_admin());

-- Student Documents
CREATE POLICY "Students can view own documents"
    ON public.student_documents FOR SELECT
    USING (student_id = get_student_profile_id());

CREATE POLICY "Admin can view all documents"
    ON public.student_documents FOR SELECT
    USING (is_admin_or_registrar());

CREATE POLICY "Students can insert own documents"
    ON public.student_documents FOR INSERT
    WITH CHECK (student_id = get_student_profile_id());

CREATE POLICY "Students can update own documents"
    ON public.student_documents FOR UPDATE
    USING (
        student_id = get_student_profile_id()
        AND status IN ('not_submitted', 'rejected', 'needs_resubmission')
    );

CREATE POLICY "Admin can update documents"
    ON public.student_documents FOR UPDATE
    USING (is_admin_or_registrar());

-- ============================================================================
-- NOTIFICATION POLICIES
-- ============================================================================

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications"
    ON public.notifications FOR SELECT
    USING (user_id = auth.uid());

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
    ON public.notifications FOR UPDATE
    USING (user_id = auth.uid());

-- System can insert notifications for any user
CREATE POLICY "System can insert notifications"
    ON public.notifications FOR INSERT
    WITH CHECK (true);

-- Admin can view all notifications
CREATE POLICY "Admin can view all notifications"
    ON public.notifications FOR SELECT
    USING (is_admin());

-- ============================================================================
-- AUDIT LOG POLICIES
-- ============================================================================

-- Only admin can view audit logs
CREATE POLICY "Admin can view audit logs"
    ON public.audit_logs FOR SELECT
    USING (is_admin());

-- System can insert audit logs
CREATE POLICY "System can insert audit logs"
    ON public.audit_logs FOR INSERT
    WITH CHECK (true);

-- ============================================================================
-- ENROLLMENT STATUS HISTORY POLICIES
-- ============================================================================

-- Students can view their own status history
CREATE POLICY "Students can view own status history"
    ON public.enrollment_status_history FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.enrollment_applications
            WHERE id = enrollment_application_id
            AND student_id = get_student_profile_id()
        )
    );

-- Admin can view all status history
CREATE POLICY "Admin can view all status history"
    ON public.enrollment_status_history FOR SELECT
    USING (is_admin_or_registrar());

-- System can insert status history
CREATE POLICY "System can insert status history"
    ON public.enrollment_status_history FOR INSERT
    WITH CHECK (true);

-- ============================================================================
-- GRANT USAGE ON SEQUENCES
-- ============================================================================

GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON POLICY "Students can view own profile" ON public.student_profiles IS 'Students can only view their own profile data';
COMMENT ON POLICY "Admin can view all student profiles" ON public.student_profiles IS 'Administrators and registrars can view all student profiles';
COMMENT ON POLICY "Students can view own applications" ON public.enrollment_applications IS 'Students can only view their own enrollment applications';
COMMENT ON POLICY "Students can update own applications" ON public.enrollment_applications IS 'Students can update their applications only when in editable status';
