-- SMART ENROLL Database Schema
-- Migration 001: Initial Schema Setup
-- Description: Creates all tables for the enrollment system with proper relationships and constraints

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- USER MANAGEMENT TABLES
-- ============================================================================

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'registrar', 'student')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Student profiles
CREATE TABLE IF NOT EXISTS public.student_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    student_number TEXT UNIQUE,
    first_name TEXT NOT NULL,
    middle_name TEXT,
    last_name TEXT NOT NULL,
    date_of_birth DATE NOT NULL,
    gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
    civil_status TEXT NOT NULL CHECK (civil_status IN ('Single', 'Married', 'Widowed', 'Separated')),
    nationality TEXT NOT NULL DEFAULT 'Filipino',
    contact_number TEXT NOT NULL,
    email TEXT NOT NULL,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    province TEXT NOT NULL,
    postal_code TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Admin profiles
CREATE TABLE IF NOT EXISTS public.admin_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    position TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- ACADEMIC STRUCTURE TABLES
-- ============================================================================

-- Academic years
CREATE TABLE IF NOT EXISTS public.academic_years (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    year_start INTEGER NOT NULL,
    year_end INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(year_start, year_end)
);

-- Semesters
CREATE TABLE IF NOT EXISTS public.semesters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Departments
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Programs
CREATE TABLE IF NOT EXISTS public.programs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    duration_years INTEGER NOT NULL DEFAULT 4,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Year levels
CREATE TABLE IF NOT EXISTS public.year_levels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    level INTEGER UNIQUE NOT NULL,
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- SUBJECT AND CURRICULUM TABLES
-- ============================================================================

-- Subjects
CREATE TABLE IF NOT EXISTS public.subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT UNIQUE NOT NULL,
    description TEXT NOT NULL,
    lecture_units DECIMAL(3,1) NOT NULL DEFAULT 0,
    lab_units DECIMAL(3,1) NOT NULL DEFAULT 0,
    total_units DECIMAL(3,1) GENERATED ALWAYS AS (lecture_units + lab_units) STORED,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Subject prerequisites
CREATE TABLE IF NOT EXISTS public.subject_prerequisites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    prerequisite_subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(subject_id, prerequisite_subject_id),
    CHECK (subject_id != prerequisite_subject_id)
);

-- Curriculum
CREATE TABLE IF NOT EXISTS public.curricula (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
    year_level_id UUID NOT NULL REFERENCES public.year_levels(id) ON DELETE RESTRICT,
    semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
    academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(program_id, year_level_id, semester_id, academic_year_id)
);

-- Curriculum subjects
CREATE TABLE IF NOT EXISTS public.curriculum_subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    curriculum_id UUID NOT NULL REFERENCES public.curricula(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
    is_required BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(curriculum_id, subject_id)
);

-- ============================================================================
-- SCHEDULE AND SECTION TABLES
-- ============================================================================

-- Instructors
CREATE TABLE IF NOT EXISTS public.instructors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Classrooms
CREATE TABLE IF NOT EXISTS public.classrooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_code TEXT UNIQUE NOT NULL,
    building TEXT NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 40,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sections
CREATE TABLE IF NOT EXISTS public.sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
    year_level_id UUID NOT NULL REFERENCES public.year_levels(id) ON DELETE RESTRICT,
    semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
    academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
    max_students INTEGER NOT NULL DEFAULT 40,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(name, program_id, semester_id, academic_year_id)
);

-- Class schedules
CREATE TABLE IF NOT EXISTS public.class_schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    section_id UUID NOT NULL REFERENCES public.sections(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
    instructor_id UUID REFERENCES public.instructors(id) ON DELETE SET NULL,
    classroom_id UUID REFERENCES public.classrooms(id) ON DELETE SET NULL,
    day_of_week TEXT NOT NULL CHECK (day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    enrolled_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CHECK (end_time > start_time)
);

-- ============================================================================
-- ENROLLMENT TABLES
-- ============================================================================

-- Enrollment periods
CREATE TABLE IF NOT EXISTS public.enrollment_periods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE CASCADE,
    semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
    opening_date TIMESTAMP WITH TIME ZONE NOT NULL,
    closing_date TIMESTAMP WITH TIME ZONE NOT NULL,
    allowed_classifications TEXT[] NOT NULL DEFAULT ARRAY['new', 'old', 'transferee', 'returning'],
    is_open BOOLEAN DEFAULT false,
    announcement TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CHECK (closing_date > opening_date)
);

-- Enrollment applications
CREATE TABLE IF NOT EXISTS public.enrollment_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference_number TEXT UNIQUE NOT NULL,
    student_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
    academic_year_id UUID NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
    semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
    program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
    year_level_id UUID NOT NULL REFERENCES public.year_levels(id) ON DELETE RESTRICT,
    student_classification TEXT NOT NULL CHECK (student_classification IN ('new', 'old', 'transferee', 'returning')),
    status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN (
        'not_started', 'in_progress', 'submitted', 'under_review', 
        'requirements_incomplete', 'for_revision', 'approved', 
        'officially_enrolled', 'rejected'
    )),
    
    -- Previous school information
    previous_school TEXT,
    previous_course TEXT,
    previous_student_number TEXT,
    
    -- Parent/Guardian information
    parent_guardian_name TEXT NOT NULL,
    parent_guardian_relationship TEXT NOT NULL,
    parent_guardian_contact TEXT NOT NULL,
    parent_guardian_address TEXT NOT NULL,
    
    -- Emergency contact
    emergency_contact_name TEXT NOT NULL,
    emergency_contact_number TEXT NOT NULL,
    
    -- Educational background
    previous_school_name TEXT,
    previous_school_address TEXT,
    last_year_level TEXT,
    previous_academic_year TEXT,
    
    -- Timestamps and review
    submitted_at TIMESTAMP WITH TIME ZONE,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    approval_remarks TEXT,
    
    total_units DECIMAL(5,1) DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enrollment subjects (selected subjects for each enrollment)
CREATE TABLE IF NOT EXISTS public.enrollment_subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    enrollment_application_id UUID NOT NULL REFERENCES public.enrollment_applications(id) ON DELETE CASCADE,
    class_schedule_id UUID NOT NULL REFERENCES public.class_schedules(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(enrollment_application_id, class_schedule_id)
);

-- ============================================================================
-- REQUIREMENTS TABLES
-- ============================================================================

-- Requirement definitions
CREATE TABLE IF NOT EXISTS public.requirement_definitions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    required_for_new BOOLEAN DEFAULT false,
    required_for_old BOOLEAN DEFAULT false,
    required_for_transferee BOOLEAN DEFAULT false,
    required_for_returning BOOLEAN DEFAULT false,
    accepted_formats TEXT[] NOT NULL DEFAULT ARRAY['jpg', 'jpeg', 'png', 'pdf'],
    max_file_size_mb INTEGER NOT NULL DEFAULT 5,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Requirement assignments (program/year level specific requirements)
CREATE TABLE IF NOT EXISTS public.requirement_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requirement_definition_id UUID NOT NULL REFERENCES public.requirement_definitions(id) ON DELETE CASCADE,
    program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
    year_level_id UUID REFERENCES public.year_levels(id) ON DELETE CASCADE,
    is_mandatory BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Student documents
CREATE TABLE IF NOT EXISTS public.student_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
    enrollment_application_id UUID NOT NULL REFERENCES public.enrollment_applications(id) ON DELETE CASCADE,
    requirement_definition_id UUID NOT NULL REFERENCES public.requirement_definitions(id) ON DELETE RESTRICT,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    file_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN (
        'not_submitted', 'submitted', 'pending_verification', 
        'verified', 'rejected', 'needs_resubmission'
    )),
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    verified_at TIMESTAMP WITH TIME ZONE,
    verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    rejection_reason TEXT,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- NOTIFICATION AND AUDIT TABLES
-- ============================================================================

-- Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
    is_read BOOLEAN DEFAULT false,
    link TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    old_values JSONB,
    new_values JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enrollment status history
CREATE TABLE IF NOT EXISTS public.enrollment_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    enrollment_application_id UUID NOT NULL REFERENCES public.enrollment_applications(id) ON DELETE CASCADE,
    previous_status TEXT NOT NULL,
    new_status TEXT NOT NULL,
    changed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Users
CREATE INDEX idx_users_email ON public.users(email);
CREATE INDEX idx_users_role ON public.users(role);

-- Student profiles
CREATE INDEX idx_student_profiles_user_id ON public.student_profiles(user_id);
CREATE INDEX idx_student_profiles_student_number ON public.student_profiles(student_number);

-- Admin profiles
CREATE INDEX idx_admin_profiles_user_id ON public.admin_profiles(user_id);

-- Programs
CREATE INDEX idx_programs_department_id ON public.programs(department_id);
CREATE INDEX idx_programs_code ON public.programs(code);

-- Subjects
CREATE INDEX idx_subjects_code ON public.subjects(code);

-- Class schedules
CREATE INDEX idx_class_schedules_section_id ON public.class_schedules(section_id);
CREATE INDEX idx_class_schedules_subject_id ON public.class_schedules(subject_id);
CREATE INDEX idx_class_schedules_instructor_id ON public.class_schedules(instructor_id);
CREATE INDEX idx_class_schedules_classroom_id ON public.class_schedules(classroom_id);

-- Enrollment applications
CREATE INDEX idx_enrollment_applications_student_id ON public.enrollment_applications(student_id);
CREATE INDEX idx_enrollment_applications_status ON public.enrollment_applications(status);
CREATE INDEX idx_enrollment_applications_academic_year ON public.enrollment_applications(academic_year_id);
CREATE INDEX idx_enrollment_applications_reference_number ON public.enrollment_applications(reference_number);

-- Student documents
CREATE INDEX idx_student_documents_student_id ON public.student_documents(student_id);
CREATE INDEX idx_student_documents_enrollment_id ON public.student_documents(enrollment_application_id);
CREATE INDEX idx_student_documents_status ON public.student_documents(status);

-- Notifications
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_is_read ON public.notifications(is_read);

-- Audit logs
CREATE INDEX idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity_type ON public.audit_logs(entity_type);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- ============================================================================
-- TRIGGERS FOR AUTOMATIC TIMESTAMPS
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at column
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_student_profiles_updated_at BEFORE UPDATE ON public.student_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_profiles_updated_at BEFORE UPDATE ON public.admin_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_programs_updated_at BEFORE UPDATE ON public.programs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON public.subjects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_instructors_updated_at BEFORE UPDATE ON public.instructors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_classrooms_updated_at BEFORE UPDATE ON public.classrooms
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sections_updated_at BEFORE UPDATE ON public.sections
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_class_schedules_updated_at BEFORE UPDATE ON public.class_schedules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_enrollment_applications_updated_at BEFORE UPDATE ON public.enrollment_applications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_student_documents_updated_at BEFORE UPDATE ON public.student_documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_requirement_definitions_updated_at BEFORE UPDATE ON public.requirement_definitions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- FUNCTION: Generate Reference Number for Enrollment Applications
-- ============================================================================

CREATE OR REPLACE FUNCTION generate_reference_number()
RETURNS TRIGGER AS $$
DECLARE
    year_code TEXT;
    sequence_num TEXT;
BEGIN
    -- Generate year code (last 2 digits of current year)
    year_code := TO_CHAR(CURRENT_DATE, 'YY');
    
    -- Generate sequence number (padded to 6 digits)
    sequence_num := LPAD(
        (SELECT COUNT(*) + 1 FROM public.enrollment_applications 
         WHERE EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE))::TEXT,
        6,
        '0'
    );
    
    -- Format: EN-YY-XXXXXX (e.g., EN-24-000001)
    NEW.reference_number := 'EN-' || year_code || '-' || sequence_num;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER generate_enrollment_reference_number
    BEFORE INSERT ON public.enrollment_applications
    FOR EACH ROW
    WHEN (NEW.reference_number IS NULL OR NEW.reference_number = '')
    EXECUTE FUNCTION generate_reference_number();

-- ============================================================================
-- FUNCTION: Track Enrollment Status Changes
-- ============================================================================

CREATE OR REPLACE FUNCTION track_enrollment_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO public.enrollment_status_history (
            enrollment_application_id,
            previous_status,
            new_status,
            changed_by
        ) VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            NEW.reviewed_by
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER track_enrollment_status
    AFTER UPDATE ON public.enrollment_applications
    FOR EACH ROW
    EXECUTE FUNCTION track_enrollment_status_change();

-- ============================================================================
-- FUNCTION: Update Enrolled Count in Class Schedules
-- ============================================================================

CREATE OR REPLACE FUNCTION update_schedule_enrolled_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.class_schedules
        SET enrolled_count = enrolled_count + 1
        WHERE id = NEW.class_schedule_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.class_schedules
        SET enrolled_count = GREATEST(0, enrolled_count - 1)
        WHERE id = OLD.class_schedule_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_enrolled_count_insert
    AFTER INSERT ON public.enrollment_subjects
    FOR EACH ROW
    EXECUTE FUNCTION update_schedule_enrolled_count();

CREATE TRIGGER update_enrolled_count_delete
    AFTER DELETE ON public.enrollment_subjects
    FOR EACH ROW
    EXECUTE FUNCTION update_schedule_enrolled_count();

-- ============================================================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE public.users IS 'Core users table linked to Supabase auth';
COMMENT ON TABLE public.student_profiles IS 'Student profile information';
COMMENT ON TABLE public.admin_profiles IS 'Administrator and staff profiles';
COMMENT ON TABLE public.enrollment_applications IS 'Student enrollment applications with complete information';
COMMENT ON TABLE public.class_schedules IS 'Class schedules with sections, subjects, and instructors';
COMMENT ON TABLE public.student_documents IS 'Uploaded student documents and requirements';
COMMENT ON TABLE public.requirement_definitions IS 'Configurable enrollment requirements';
