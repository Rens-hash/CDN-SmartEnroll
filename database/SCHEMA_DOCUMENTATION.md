# SMART ENROLL Database Schema Documentation

## Overview

The SMART ENROLL database consists of 28 tables organized into logical groups for managing users, academic structure, enrollment, requirements, public landing-page content, and system operations.

## Table Groups

### 1. User Management (3 tables)
- `users` - Core user accounts with roles
- `student_profiles` - Student-specific information
- `admin_profiles` - Administrator/staff information

### 2. Academic Structure (5 tables)
- `academic_years` - Academic year periods
- `semesters` - Semester definitions
- `departments` - Academic departments
- `programs` - Degree programs
- `year_levels` - Year level definitions

### 3. Curriculum (4 tables)
- `subjects` - Course/subject catalog
- `subject_prerequisites` - Subject dependencies
- `curricula` - Program curriculum structure
- `curriculum_subjects` - Subjects in each curriculum

### 4. Schedule & Sections (5 tables)
- `instructors` - Faculty members
- `classrooms` - Physical classroom resources
- `sections` - Student groupings
- `class_schedules` - Actual class schedules
- Tracks which subjects are offered when and where

### 5. Enrollment (3 tables)
- `enrollment_periods` - When enrollment is open
- `enrollment_applications` - Student applications
- `enrollment_subjects` - Subject selections per application

### 6. Requirements (3 tables)
- `requirement_definitions` - What documents are required
- `requirement_assignments` - Requirements per program/level
- `student_documents` - Uploaded documents

### 7. System (3 tables)
- `notifications` - User notifications
- `audit_logs` - System activity tracking
- `enrollment_status_history` - Application status changes

### 8. Public Site Content (2 tables)
- `landing_page_content` - Editable text and feature content for the public landing page
- `landing_page_news` - Published and draft news posts displayed on the landing page

## Detailed Table Descriptions

### users

Core user authentication table, extends Supabase auth.users.

**Columns:**
- `id` (UUID, PK) - References auth.users(id)
- `email` (TEXT, UNIQUE) - User email
- `role` (TEXT) - User role: 'admin', 'registrar', 'student'
- `is_active` (BOOLEAN) - Account status
- `created_at`, `updated_at` (TIMESTAMPTZ)

**Purpose:** Links Supabase authentication to application roles

**Security:** RLS enabled. Users can view their own record, admins can view all.

---

### student_profiles

Comprehensive student information.

**Key Columns:**
- `id` (UUID, PK)
- `user_id` (UUID, FK) - References users(id)
- `student_number` (TEXT, UNIQUE) - Official student ID
- `student_classification` (TEXT) - New, continuing, transferee, or returning student
- Personal info: names, DOB, gender, civil status
- Contact: phone, email, complete address
- `created_at`, `updated_at`

**Purpose:** Stores all student demographic and contact information

**Security:** Students see only their own profile, admin/registrar see all.

---

### admin_profiles

Administrator and staff information.

**Key Columns:**
- `id` (UUID, PK)
- `user_id` (UUID, FK)
- `first_name`, `last_name`
- `position` - Job title
- `contact_number`

**Purpose:** Tracks admin/registrar staff details

---

### programs

Degree programs offered by the institution.

**Key Columns:**
- `id` (UUID, PK)
- `department_id` (UUID, FK)
- `name` - Full program name (e.g., "Bachelor of Science in Computer Science")
- `code` (TEXT, UNIQUE) - Short code (e.g., "BSCS")
- `duration_years` (INTEGER) - Typical program length
- `is_active` (BOOLEAN)

**Purpose:** Define available degree programs

---

### subjects

Course catalog with all available subjects.

**Key Columns:**
- `id` (UUID, PK)
- `code` (TEXT, UNIQUE) - Subject code (e.g., "CS 101")
- `description` - Subject name
- `lecture_units` (DECIMAL) - Lecture credit hours
- `lab_units` (DECIMAL) - Laboratory credit hours
- `total_units` (GENERATED) - Auto-calculated sum
- `is_active` (BOOLEAN)

**Purpose:** Master list of all courses

**Note:** `total_units` is auto-computed from lecture + lab units

---

### class_schedules

Actual scheduled classes with time, place, and instructor.

**Key Columns:**
- `id` (UUID, PK)
- `section_id` (UUID, FK)
- `subject_id` (UUID, FK)
- `instructor_id` (UUID, FK)
- `classroom_id` (UUID, FK)
- `day_of_week` (TEXT) - Day of class
- `start_time`, `end_time` (TIME) - Class period
- `enrolled_count` (INTEGER) - Current enrollment

**Purpose:** Defines when and where classes meet

**Validation:** `end_time` must be > `start_time`

**Auto-updated:** `enrolled_count` updated via trigger when students enroll

---

### enrollment_applications

Complete enrollment application with all student-submitted information.

**Key Columns:**
- `id` (UUID, PK)
- `reference_number` (TEXT, UNIQUE) - Auto-generated (e.g., "EN-24-000001")
- `student_id` (UUID, FK)
- `academic_year_id`, `semester_id` (FK)
- `program_id`, `year_level_id` (FK)
- `student_classification` - 'new', 'old', 'transferee', 'returning'
- `academic_standing` - 'regular' or 'irregular'
- School history fields for elementary intermediate, junior high, and senior high
  school names, addresses, and inclusive years
- Registration details including major, permanent address, religion, place of birth,
  parents, Indigenous group membership, and 4Ps membership/inclusive years
- Elementary primary school, college last attended, and remarks/honors
- `status` - Application status (see enum below)
- Previous school info (for transfers)
- Parent/guardian info
- Emergency contacts
- Educational background
- `submitted_at` - When submitted
- `reviewed_at`, `reviewed_by` - When/who reviewed
- `approval_remarks` - Admin comments
- `total_units` (DECIMAL)

**Status Values:**
- `not_started` - Application created but incomplete
- `in_progress` - Student actively filling out
- `submitted` - Submitted for review
- `under_review` - Being reviewed by registrar
- `requirements_incomplete` - Missing documents
- `for_revision` - Needs student corrections
- `approved` - Application approved
- `officially_enrolled` - Enrollment confirmed
- `rejected` - Application denied

**Purpose:** Central record of enrollment attempt

**Trigger:** Auto-generates reference number on insert

---

### enrollment_subjects

Selected subjects for each enrollment application.

**Key Columns:**
- `id` (UUID, PK)
- `enrollment_application_id` (UUID, FK)
- `class_schedule_id` (UUID, FK)

**Purpose:** Links enrollment applications to specific class schedules

**Validation:** Cannot select same schedule twice per application

**Side Effect:** Updates `enrolled_count` in class_schedules

---

### requirement_definitions

Configurable document requirements.

**Key Columns:**
- `id` (UUID, PK)
- `name` - Requirement name (e.g., "PSA Birth Certificate")
- `description` - Detailed description
- `required_for_new` (BOOLEAN) - Required for new students
- `required_for_old` (BOOLEAN) - Required for continuing students
- `required_for_transferee` (BOOLEAN) - Required for transfers
- `required_for_returning` (BOOLEAN) - Required for returnees
- `accepted_formats` (TEXT[]) - Array of file extensions
- `max_file_size_mb` (INTEGER)
- `is_active` (BOOLEAN)

**Purpose:** Define what documents students must submit

**Flexibility:** Can target specific student classifications

---

### student_documents

Uploaded student documents with verification status.

**Key Columns:**
- `id` (UUID, PK)
- `student_id` (UUID, FK)
- `enrollment_application_id` (UUID, FK)
- `requirement_definition_id` (UUID, FK)
- `file_name`, `file_path` - File storage info
- `file_size`, `file_type`
- `status` - Verification status (see below)
- `submitted_at` - Upload timestamp
- `verified_at`, `verified_by` - Verification info
- `rejection_reason` - Why rejected
- `remarks` - Admin notes

**Status Values:**
- `not_submitted` - Not yet uploaded
- `submitted` - Just uploaded
- `pending_verification` - Awaiting review
- `verified` - Approved by registrar
- `rejected` - Not acceptable
- `needs_resubmission` - Must upload again

**Purpose:** Track document submission and verification workflow

**Security:** Students access only their own, admins see all

---

### notifications

In-system notifications for users.

**Key Columns:**
- `id` (UUID, PK)
- `user_id` (UUID, FK)
- `title` - Notification heading
- `message` - Notification text
- `type` - 'info', 'success', 'warning', 'error'
- `is_read` (BOOLEAN)
- `link` - Optional URL
- `created_at`

**Purpose:** Notify users of important events

**Examples:**
- "Your document was verified"
- "Enrollment application approved"
- "Missing requirement: Birth Certificate"

---

### audit_logs

System activity audit trail.

**Key Columns:**
- `id` (UUID, PK)
- `user_id` (UUID, FK)
- `action` - What was done
- `entity_type` - What type of record
- `entity_id` - Which record
- `old_values`, `new_values` (JSONB) - Change tracking
- `ip_address`, `user_agent`
- `created_at`

**Purpose:** Security and compliance tracking

**Security:** Admin-only access

---

### enrollment_status_history

Tracks all status changes for applications.

**Key Columns:**
- `id` (UUID, PK)
- `enrollment_application_id` (UUID, FK)
- `previous_status`, `new_status`
- `changed_by` (UUID, FK)
- `remarks`
- `created_at`

**Purpose:** Complete audit trail of enrollment workflow

**Trigger:** Auto-created when application status changes

---

## Relationships Diagram

```
users (1) ----< (M) student_profiles
users (1) ----< (M) admin_profiles
users (1) ----< (M) notifications

departments (1) ----< (M) programs
programs (1) ----< (M) enrollment_applications
programs (1) ----< (M) sections
programs (1) ----< (M) curricula

subjects (1) ----< (M) class_schedules
subjects (1) ----< (M) curriculum_subjects
subjects (1) ----< (M) subject_prerequisites

student_profiles (1) ----< (M) enrollment_applications
enrollment_applications (1) ----< (M) enrollment_subjects
enrollment_applications (1) ----< (M) student_documents

class_schedules (1) ----< (M) enrollment_subjects

requirement_definitions (1) ----< (M) student_documents
```

## Indexes

All foreign keys have indexes for query performance.

**Additional Indexes:**
- `users.email`, `users.role`
- `student_profiles.student_number`
- `programs.code`, `subjects.code`
- `enrollment_applications.reference_number`
- `enrollment_applications.status`
- `notifications.is_read`
- `audit_logs.created_at`

## Triggers

### Auto-Update Triggers
- `update_updated_at_column()` - Updates `updated_at` on row modification
- Applied to all tables with `updated_at` field

### Business Logic Triggers
- `generate_reference_number()` - Auto-generates enrollment reference number
- `track_enrollment_status_change()` - Records status history
- `update_schedule_enrolled_count()` - Updates class enrollment counts

## Functions

### RLS Helper Functions
- `get_user_role()` - Returns current user's role
- `is_admin()` - Checks if current user is admin
- `is_admin_or_registrar()` - Checks admin or registrar
- `is_student()` - Checks if current user is student
- `get_student_profile_id()` - Gets student profile for current user

## Row Level Security

**All tables have RLS enabled.**

### Key Policies:

**Students:**
- View only their own profiles, applications, documents
- Insert their own enrollment data
- Update applications only when in editable status

**Admin/Registrar:**
- View all student data
- Update applications and documents
- Full access to manage academic structure

**Public (authenticated):**
- View active academic programs, subjects, schedules
- View open enrollment periods

## Best Practices

1. **Never bypass RLS** - Use proper authentication
2. **Use transactions** for related inserts/updates
3. **Check status** before allowing updates
4. **Validate enrollment period** before accepting applications
5. **Verify file types** before document upload
6. **Log admin actions** in audit_logs
7. **Notify users** of important status changes

## Migration Strategy

Migrations are numbered sequentially:
- `001_initial_schema.sql` - Create all tables
- `002_row_level_security.sql` - Set up RLS policies
- `012_student_classification_and_academic_standing.sql` - Store profile classification and enrollment standing
- `013_student_id_availability_check.sql` - Check student ID availability without exposing other student profiles
- `014_student_educational_history.sql` - Save school history in enrollment applications
- `015_registration_form_details.sql` - Save remaining registration form details
- Future migrations follow pattern: `00X_description.sql`

Always test migrations in development before production!

---

**Last Updated**: December 2024  
**Version**: 1.0
