# SMART ENROLL Database Setup Guide

This guide will walk you through setting up the Supabase backend for the SMART ENROLL system.

## Prerequisites

1. A Supabase account (free tier is sufficient for development)
2. A Supabase project created

## Local Development Setup

For a local Supabase stack, install and start Docker Desktop, then run from the project root:

```bash
npx supabase start
npx supabase db reset
npx supabase db query --file database/seeds/002_admin_user.sql
```

This applies migrations and base data, then creates these local-only accounts:

- Admin: `admin@cdn.edu.ph` / `Admin@CDN2024`
- Registrar: `registrar@cdn.edu.ph` / `Registrar@CDN2024`

The default passwords are for local development only. Do not use them on a hosted or production project.

## Step 1: Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign in or create an account
3. Click "New Project"
4. Fill in the project details:
   - **Name**: SMART ENROLL
   - **Database Password**: (save this securely)
   - **Region**: Choose closest to your location
   - **Pricing Plan**: Free (or paid as needed)
5. Click "Create new project"
6. Wait for the project to be provisioned (2-3 minutes)

## Step 2: Get Project Credentials

1. In your Supabase project dashboard, go to **Settings** > **API**
2. Copy the following values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public** key (long string)
3. Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_project_url_here
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

### Vercel deployment

Vercel does not read your local `.env` file. In the Vercel dashboard, open the project,
go to **Settings → Environment Variables**, and add `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` using the Project URL and anon/public key from Supabase
**Project Settings → API**. Select the environments where the app should run
(Production and Preview as needed), save, and redeploy so Vite can include the values
in the new build. Only use the anon/public key in this frontend; never use the
service-role key.

## Step 3: Run Database Migrations

Execute the SQL migration files in order using the Supabase SQL Editor:

### 3.1. Initial Schema

1. Go to **SQL Editor** in your Supabase dashboard
2. Click **New Query**
3. Copy and paste the contents of `database/migrations/001_initial_schema.sql`
4. Click **Run** (or press Ctrl+Enter)
5. Wait for completion (should see "Success. No rows returned")

This creates all tables, relationships, indexes, triggers, and functions.

### 3.2. Row Level Security

1. Create another new query
2. Copy and paste the contents of `database/migrations/002_row_level_security.sql`
3. Click **Run**
4. This enables RLS and creates all security policies

### 3.3. Student Registration Access

1. Create another new query
2. Copy and paste the contents of `database/migrations/003_student_registration_access.sql`
3. Click **Run**
4. This grants the authenticated API role table access and allows students to insert
   only their own `users` record during registration.

### 3.4. Create Student User Records During Signup

1. Create another new query
2. Copy and paste the contents of `database/migrations/004_create_student_user_on_signup.sql`
3. Click **Run**
4. This creates a student's `users` row from trusted Auth signup processing, including
   when email confirmation is required.

### 3.5. Configure Document Storage and Role Lookup

1. Create another new query
2. Copy and paste the contents of `database/migrations/005_storage_and_user_role_access.sql`
3. Click **Run**
4. This creates the private `student-documents` bucket, configures its upload policies,
   and grants authenticated users access to read their own role.

### 3.6. Enable Automatic Student Number Assignment

1. Create another new query
2. Copy and paste the contents of `database/migrations/006_auto_student_number_on_enrollment.sql`
3. Click **Run**
4. New and transferee students will receive the next available `YYYY-NNNN` number
   for the current year after saving their enrollment.

### 3.7. Enable Google Student Registration

1. Copy and run `database/migrations/007_google_student_registration.sql` in the SQL Editor.
   This creates a student role record when a user first signs up with Google.
2. In Google Cloud Console, create a Web application OAuth client and add the Supabase
   callback URL shown in the Supabase Google provider settings as an authorized redirect
   URI (usually `https://<project-ref>.supabase.co/auth/v1/callback`).
3. In Supabase, open **Authentication → Providers → Google**, enable the provider, and
   enter the OAuth client ID and client secret. Keep the secret in Supabase; never put it
   in the frontend or `.env` file.
4. In Supabase **Authentication → URL Configuration → Redirect URLs**, allow the app's
   registration callback URL for each environment, such as
   `http://localhost:3000/register?oauth=google` for local development and
   `https://your-domain.example/register?oauth=google` for production.
5. Students can then choose **Continue with Google** on the registration page and
   complete the remaining required profile fields after returning to the app.

### 3.8. Add Notification Workflows

1. Copy and run `database/migrations/008_notification_workflows.sql` in the SQL Editor.
2. This adds the database notification workflows used by enrollment status changes.

### 3.9. Add Admin-Managed Landing Page Content

1. Copy and run `database/migrations/009_landing_page_content.sql` in the SQL Editor.
2. This creates `landing_page_content` and `landing_page_news`, adds their public-read
   and admin-write policies, and inserts the initial homepage content.
3. If the app already displays a 404 for either table, run this migration against the
   same Supabase project configured by `VITE_SUPABASE_URL`. Do not rerun earlier
   migrations on an existing project.
4. If the migration succeeds but the API still reports that a table is not found,
   run `NOTIFY pgrst, 'reload schema';` in the SQL Editor, then reload the app.

### 3.10. Fix Academic-Year Activation and Enrollment References

1. Copy and run `database/migrations/010_landing_hero_image.sql` if it has not already
   been applied.
2. Run `database/migrations/011_fix_academic_years_and_reference_numbers.sql`.
3. This enforces a single active academic year and prevents duplicate enrollment
   reference numbers when students submit applications.

### 3.11. Store Student Classification and Academic Standing

1. Copy and run `database/migrations/012_student_classification_and_academic_standing.sql`.
2. Existing profiles are backfilled from their latest enrollment application when possible.
   Students without a prior classification will be asked to complete it in their profile.
3. Existing enrollment applications keep academic standing blank because no reliable
   historical value exists; new applications ask students to choose `Regular` or `Irregular`.

### 3.12. Check Student ID Availability

1. Copy and run `database/migrations/013_student_id_availability_check.sql`.
2. This enables a privacy-safe availability check when a student enters an existing ID.
   The database's unique constraint remains the final protection against duplicate IDs.

### 3.13. Save Student School History

1. Copy and run `database/migrations/014_student_educational_history.sql`.
2. This adds fields for elementary intermediate, junior high, and senior high school
   names, addresses, and inclusive years.

### 3.14. Save Registration Form Details

1. Copy and run `database/migrations/015_registration_form_details.sql`.
2. This adds the personal, Indigenous Peoples (IP), 4Ps, major, and additional
   educational-history fields used by the student form and printout.

## Step 4: Configure Email OTP Confirmation

In the Supabase Dashboard:

1. Configure a custom SMTP provider under **Project Settings → Authentication → SMTP Settings**
   to reliably deliver verification emails.
2. Enable email confirmations under **Authentication → Providers → Email**.
3. In **Authentication → Email Templates → Confirm signup**, use `{{ .Token }}` for the
   verification code and remove the confirmation-link template content.

The local Supabase config enables email confirmation and uses the OTP template at
`supabase/templates/confirmation.html`. Restart the local Supabase stack after changing
configuration. Locally generated emails can be viewed in Inbucket at
`http://127.0.0.1:54324`.

For Gmail SMTP, enable 2-Step Verification on the Google account, then create an
App Password. Use:

- Host: `smtp.gmail.com`
- Port: `587` (TLS/STARTTLS)
- Username: your full Gmail address
- Password: the 16-character Google App Password
- Sender email: the same Gmail address

Enter the App Password directly in Supabase SMTP settings. Do not use your regular
Google password, put the App Password in the frontend environment file, or commit it
to the repository. Gmail sending limits apply; a dedicated transactional email
provider may be more suitable for production.

## Step 5: Seed Base Data

1. Create a new query
2. Copy and paste the contents of `database/seeds/001_base_data.sql`
3. Click **Run**
4. This populates:
   - Semesters
   - Year levels
   - Departments and programs
   - Sample subjects
   - Sample instructors and classrooms
   - Requirement definitions
   - Current enrollment period

## Step 6: Create Admin User

### 5.1. Create Auth User

1. Go to **Authentication** > **Users** in Supabase dashboard
2. Click **Add User** > **Create new user**
3. Fill in:
   - **Email**: `admin@cdn.edu.ph`
   - **Password**: Create a strong password (save it!)
   - **Auto Confirm User**: Enable this toggle
4. Click **Create User**
5. **Copy the User ID (UUID)** from the user list

### 5.2. Create Database Records

1. Go back to **SQL Editor**
2. Create a new query
3. Run the following SQL, replacing `YOUR_UUID_HERE` with the copied User ID:

```sql
-- Insert into users table
INSERT INTO public.users (id, email, role, is_active)
VALUES (
    'YOUR_UUID_HERE'::uuid,
    'admin@cdn.edu.ph',
    'admin',
    true
);

-- Create admin profile
INSERT INTO public.admin_profiles (user_id, first_name, last_name, position, contact_number)
VALUES (
    'YOUR_UUID_HERE'::uuid,
    'System',
    'Administrator',
    'System Administrator',
    '09123456789'
);
```

4. Click **Run**

### 5.3. Verify Admin User

Run this query to verify:

```sql
SELECT u.email, u.role, ap.first_name, ap.last_name, ap.position
FROM public.users u
JOIN public.admin_profiles ap ON u.id = ap.user_id
WHERE u.role = 'admin';
```

You should see the admin user record.

## Step 7: Configure Storage for Documents

The `database/migrations/005_storage_and_user_role_access.sql` migration creates the
private `student-documents` bucket, sets its 10 MB limit and accepted MIME types, and
configures student and administrator access policies. Apply it as described in Step 3.5;
do not create a public bucket or use the older `auth.uid()` folder policy.

## Step 8: Verify Database Structure

Run this query to check all tables were created:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

You should see 26 tables.

## Step 9: Test Authentication

1. Start your development server: `npm run dev`
2. Navigate to the login page
3. Try logging in with:
   - **Email**: `admin@cdn.edu.ph`
   - **Password**: (the password you set in Step 5.1)
4. You should be redirected to the admin dashboard

## Optional: Create Registrar Account

Repeat Step 5 with:
- Email: `registrar@cdn.edu.ph`
- Role: `registrar`
- Position: `College Registrar`

## Optional: Create Test Student Account

For testing, you can create a student account through the registration page or manually:

1. Create auth user in Supabase Authentication
2. Run:

```sql
INSERT INTO public.users (id, email, role, is_active)
VALUES (
    'STUDENT_UUID_HERE'::uuid,
    'student@test.com',
    'student',
    true
);

INSERT INTO public.student_profiles (
    user_id, first_name, last_name, date_of_birth, 
    gender, civil_status, nationality, contact_number, 
    email, address, city, province
)
VALUES (
    'STUDENT_UUID_HERE'::uuid,
    'Juan',
    'Dela Cruz',
    '2000-01-01',
    'Male',
    'Single',
    'Filipino',
    '09123456789',
    'student@test.com',
    '123 Main St',
    'Naujan',
    'Oriental Mindoro'
);
```

## Troubleshooting

### "relation does not exist" error
- Make sure you ran the schema migration (001_initial_schema.sql) successfully
- Check that you're in the correct project

### "permission denied" error
- Verify RLS policies are set up correctly (002_row_level_security.sql)
- Check that the user role is correct in the users table

### Cannot login
- Verify the auth user exists in Authentication > Users
- Check that the users table has a matching record
- Ensure the role is set correctly ('admin', 'registrar', or 'student')

### Storage upload fails
- Verify the storage bucket exists
- Check storage policies are configured
- Ensure bucket is NOT public for security

## Security Checklist

- [ ] Changed default admin password
- [ ] RLS enabled on all tables
- [ ] Storage bucket is private
- [ ] Storage policies configured
- [ ] `.env` file is in `.gitignore`
- [ ] Never committed real passwords to git
- [ ] Database password is stored securely

## Next Steps

After completing the database setup:

1. Continue with Task #3: Implement authentication system
2. Test student registration flow
3. Build out the enrollment forms
4. Implement document upload
5. Create admin management interfaces

## Support

For issues or questions:
- Check Supabase logs: **Logs** in dashboard
- Review RLS policies: **Database** > **Policies**
- Test queries directly in SQL Editor
- Check browser console for frontend errors

---

**Last Updated**: December 2024  
**Version**: 1.0
