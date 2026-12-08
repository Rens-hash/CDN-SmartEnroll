# SMART ENROLL Database

This directory contains all database-related files for the SMART ENROLL system.

## Directory Structure

```
database/
├── migrations/
│   ├── 001_initial_schema.sql      # Creates all tables, indexes, triggers
│   ├── 002_row_level_security.sql  # Sets up RLS policies
│   ├── 003_student_registration_access.sql # Grants API access for registration
│   ├── 004_create_student_user_on_signup.sql # Creates student roles during Auth signup
│   ├── 005_storage_and_user_role_access.sql # Configures private document storage
│   ├── 006_auto_student_number_on_enrollment.sql # Assigns unique IDs to new students
│   ├── 007_google_student_registration.sql # Creates student roles for Google OAuth users
│   ├── 008_notification_workflows.sql # Adds in-app notification workflows
│   ├── 009_landing_page_content.sql # Enables admin-managed homepage content and news
│   ├── 010_landing_hero_image.sql # Adds landing-page hero image settings
│   ├── 011_fix_academic_years_and_reference_numbers.sql # Keeps active years and submission references unique
│   ├── 012_student_classification_and_academic_standing.sql # Stores profile classification and enrollment standing
│   ├── 013_student_id_availability_check.sql # Checks entered IDs without exposing other profiles
│   ├── 014_student_educational_history.sql # Stores school history from enrollment form
│   └── 015_registration_form_details.sql # Adds the remaining registration form details
├── seeds/
│   ├── 001_base_data.sql           # Base data (semesters, programs, etc.)
│   └── 002_admin_user.sql          # Local admin and registrar accounts
├── SETUP_GUIDE.md                   # Step-by-step setup instructions
├── SCHEMA_DOCUMENTATION.md          # Complete schema reference
└── README.md                        # This file
```

## Quick Start

### Local Supabase

With Docker Desktop running, start the local stack and apply migrations plus base data:

```bash
npx supabase start
npx supabase db reset
npx supabase db query --file database/seeds/002_admin_user.sql
```

The final command creates these development-only accounts:

- Admin: `admin@cdn.edu.ph` / `Admin@CDN2024`
- Registrar: `registrar@cdn.edu.ph` / `Registrar@CDN2024`

The account seed is intentionally excluded from Supabase's configured seed list so
`db push --include-seed` cannot send its default passwords to a hosted project.
Do not use these passwords on a shared or production project.

### Hosted Supabase

1. **Read** [`SETUP_GUIDE.md`](./SETUP_GUIDE.md) for complete setup instructions
2. **Run** migrations in order (001 through 015)
3. **Seed** base data (001_base_data.sql)
4. **Create** admin and registrar Auth users with secure, unique passwords

## Database Technology

- **Platform**: Supabase (PostgreSQL 15+)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **Security**: Row Level Security (RLS) enabled on all tables

## Schema Overview

The database consists of **28 tables** organized into 8 logical groups:

### 1. User Management
- users, student_profiles, admin_profiles

### 2. Academic Structure  
- academic_years, semesters, departments, programs, year_levels

### 3. Curriculum
- subjects, subject_prerequisites, curricula, curriculum_subjects

### 4. Schedule & Sections
- instructors, classrooms, sections, class_schedules

### 5. Enrollment
- enrollment_periods, enrollment_applications, enrollment_subjects

### 6. Requirements
- requirement_definitions, requirement_assignments, student_documents

### 7. System
- notifications, audit_logs, enrollment_status_history

### 8. Public Site Content
- landing_page_content, landing_page_news

## Key Features

✅ **Comprehensive Schema** - All enrollment workflow tables  
✅ **Row Level Security** - Proper access control for all roles  
✅ **Automated Triggers** - Reference numbers, status tracking, enrollment counts  
✅ **Audit Trail** - Complete history of changes and actions  
✅ **Flexible Requirements** - Configurable per student classification  
✅ **Schedule Validation** - Conflict detection built-in  
✅ **Prerequisite Tracking** - Subject dependencies enforced  

## Documentation

- **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** - Complete setup walkthrough with step-by-step instructions
- **[SCHEMA_DOCUMENTATION.md](./SCHEMA_DOCUMENTATION.md)** - Detailed table descriptions, relationships, and RLS policies

## Security

All tables have Row Level Security (RLS) enabled with policies for:

- **Students**: Access only their own data
- **Registrar**: View and manage enrollment applications
- **Admin**: Full system access and configuration
- **Public**: View active academic programs and schedules

## Migrations

Run migrations in numerical order:

```bash
# 1. Initial schema (creates all tables)
database/migrations/001_initial_schema.sql

# 2. Row level security (sets up access control)
database/migrations/002_row_level_security.sql

# 3. Student registration API access
database/migrations/003_student_registration_access.sql

# 4. Create student user rows from Auth signup metadata
database/migrations/004_create_student_user_on_signup.sql

# 5. Configure private document storage and role lookup access
database/migrations/005_storage_and_user_role_access.sql

# 6. Enable automatic student-number assignment during enrollment
database/migrations/006_auto_student_number_on_enrollment.sql

# 7. Create student role records for Google OAuth signup
database/migrations/007_google_student_registration.sql

# 8. Add automated notification workflows
database/migrations/008_notification_workflows.sql

# 9. Add admin-managed public landing content and news
database/migrations/009_landing_page_content.sql

# 10. Add landing-page hero image settings
database/migrations/010_landing_hero_image.sql

# 11. Keep one active academic year and generate unique submission references
database/migrations/011_fix_academic_years_and_reference_numbers.sql

# 12. Store student classification on profiles and academic standing on enrollments
database/migrations/012_student_classification_and_academic_standing.sql

# 13. Check student ID availability securely
database/migrations/013_student_id_availability_check.sql

# 14. Store elementary, junior high, and senior high school history
database/migrations/014_student_educational_history.sql

# 15. Store additional details from the registration form
database/migrations/015_registration_form_details.sql
```

### Google student registration

After applying migration 007, enable Google under **Authentication → Providers → Google**
in Supabase and enter the OAuth client ID and secret from Google Cloud Console. In the
Google OAuth client, add Supabase's callback URL shown in the provider settings as an
authorized redirect URI (usually `https://<project-ref>.supabase.co/auth/v1/callback`).
Add each app origin to **Authentication → URL Configuration → Redirect URLs**, including
the production registration URL and local development URL
(`http://localhost:3000/register?oauth=google`). The app sends users back to
`/register?oauth=google` to complete required student profile details.

## Seeds

Seed files populate initial data:

```bash
# 1. Base data (required)
database/seeds/001_base_data.sql

# 2. Local admin and registrar accounts (development only)
database/seeds/002_admin_user.sql
```

## Support

For questions or issues:

1. Check [SETUP_GUIDE.md](./SETUP_GUIDE.md) troubleshooting section
2. Review [SCHEMA_DOCUMENTATION.md](./SCHEMA_DOCUMENTATION.md) for schema details
3. Test queries in Supabase SQL Editor
4. Check Supabase logs and RLS policies

---

**Database Version**: 1.0  
**Last Updated**: December 2024
