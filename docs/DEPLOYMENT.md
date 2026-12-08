# Deployment Guide

This guide walks you through deploying the SMART ENROLL web-based enrollment portal to production.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Setup](#database-setup)
4. [Application Deployment](#application-deployment)
5. [Post-Deployment](#post-deployment)
6. [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Services

- **Supabase Account**: [Sign up at supabase.com](https://supabase.com)
- **Hosting Platform** (choose one):
  - Vercel (recommended for Vite apps)
  - Netlify
  - AWS Amplify
  - Custom VPS/Server

### Required Tools

- Node.js 18+ and npm/yarn
- Git
- Text editor
- Terminal/Command line

## Environment Setup

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create new project
2. Note your project credentials:
   - Project URL
   - Anon (public) key
   - Service role key (keep secret!)

### 2. Configure Environment Variables

Create `.env.production` file:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here

# Application Configuration
VITE_APP_NAME=SMART ENROLL
VITE_SCHOOL_NAME=Colegio de Naujan
```

**Important**: Never commit this file to version control!

### 3. Update Environment Variables on Hosting Platform

#### Vercel:
```bash
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
```

#### Netlify:
Add in Site Settings → Environment Variables

#### Custom Server:
Add to your deployment script or `.env` file

## Database Setup

### 1. Run Database Migrations

Navigate to Supabase SQL Editor and run scripts in order:

```bash
# Run all migrations in order for a new project (001 through 015).
# On an existing project, run only migrations that have not yet been applied.
database/migrations/001_initial_schema.sql
database/migrations/002_row_level_security.sql
database/migrations/003_student_registration_access.sql
database/migrations/004_create_student_user_on_signup.sql
database/migrations/005_storage_and_user_role_access.sql
database/migrations/006_auto_student_number_on_enrollment.sql
database/migrations/007_google_student_registration.sql
database/migrations/008_notification_workflows.sql
database/migrations/009_landing_page_content.sql
database/migrations/010_landing_hero_image.sql
database/migrations/011_fix_academic_years_and_reference_numbers.sql
database/migrations/012_student_classification_and_academic_standing.sql
database/migrations/013_student_id_availability_check.sql
database/migrations/014_student_educational_history.sql
database/migrations/015_registration_form_details.sql
```

The landing page reads `landing_page_content` and `landing_page_news`. A 404 for
requests to either table usually means migration 009 has not been applied to the
Supabase project configured in the deployed app. Apply
`database/migrations/009_landing_page_content.sql` in that project's SQL Editor. If
the migration succeeded but the API still reports the tables as missing, run
`NOTIFY pgrst, 'reload schema';` in the SQL Editor and reload the app.

Migration 011 ensures only one academic year can be active and generates enrollment
reference numbers with an atomic counter to prevent duplicate submission keys.

### 2. Seed Base Data

Run seed scripts:

```bash
# Base data (semesters, year levels, departments, etc.)
database/seeds/001_base_data.sql

# Admin user (follow instructions in file)
database/seeds/002_admin_user.sql
```

### 3. Configure Storage

In Supabase Dashboard:

1. Go to **Storage** section
2. Create bucket: `enrollment-documents`
3. Settings:
   - **Public**: OFF (private bucket)
   - **File size limit**: 5MB
   - **Allowed MIME types**: `application/pdf`, `image/jpeg`, `image/png`

### 4. Enable Realtime (Optional)

For notification system:

1. Go to **Database** → **Replication**
2. Enable replication for `notifications` table

## Application Deployment

### Option 1: Vercel (Recommended)

#### Via CLI:

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

#### Via GitHub Integration:

1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Click "New Project"
4. Import your repository
5. Configure:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: Add from `.env.production`
6. Click "Deploy"

### Option 2: Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Build
npm run build

# Deploy
netlify deploy --prod
```

Or use drag-and-drop:
1. Build: `npm run build`
2. Go to [netlify.com](https://netlify.com)
3. Drag `dist` folder to deploy

### Option 3: Custom Server (Nginx)

#### Build Application:

```bash
npm run build
```

#### Nginx Configuration:

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    # SSL Configuration
    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    
    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    root /var/www/smart-enroll/dist;
    index index.html;
    
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

#### Deploy:

```bash
# Copy build files
sudo cp -r dist/* /var/www/smart-enroll/

# Restart Nginx
sudo systemctl restart nginx
```

## Post-Deployment

### 1. Create Admin Account

Use the SQL from `database/seeds/002_admin_user.sql` or:

1. Register as student
2. Manually update user role in Supabase:
   ```sql
   UPDATE users 
   SET role = 'admin' 
   WHERE email = 'admin@colegiodeNaujan.edu.ph';
   ```

### 2. Configure System Settings

Login as admin and:

1. **Create Academic Year**:
   - Go to: Admin → Enrollment Period
   - Add academic year (e.g., "2024-2025")

2. **Create Enrollment Period**:
   - Set start and end dates
   - Activate period

3. **Configure Programs**:
   - Go to: Admin → Programs
   - Add departments
   - Add programs with correct departments

4. **Add Subjects**:
   - Go to: Admin → Subjects
   - Add subjects with units

5. **Configure Requirements**:
   - Go to: Admin → Requirements
   - Add required documents
   - Set applicable student types

6. **Create Sections**:
   - Go to: Admin → Schedules
   - Add sections with instructors and classrooms
   - Add class schedules

### 3. Test Complete Workflow

#### Student Workflow:
1. Register new student account
2. Complete enrollment form (Steps 1-4)
3. Upload requirements (Step 5)
4. Select subjects (Step 6)
5. Review and submit (Step 7)

#### Admin Workflow:
1. Review enrollment application
2. Verify uploaded documents
3. Approve/reject application
4. Assign student number
5. Mark as officially enrolled

### 4. Configure Security

#### Enable Email Verification:
In Supabase Dashboard:
1. Go to **Authentication** → **Settings**
2. Enable "Confirm email"
3. Configure SMTP settings

#### Set Auth Policies:
- Password requirements
- Session timeout
- Maximum login attempts

### 5. Set Up Backups

#### Automatic Database Backups:
Supabase provides automatic backups on paid plans.

#### Manual Backups:
```bash
# Export database
pg_dump -h db.project.supabase.co -U postgres -d postgres > backup.sql

# Schedule with cron (daily at 2 AM)
0 2 * * * pg_dump -h db.project.supabase.co -U postgres -d postgres > /backups/$(date +\%Y\%m\%d).sql
```

### 6. Set Up Monitoring

Consider integrating:
- **Error tracking**: Sentry, Rollbar
- **Analytics**: Google Analytics, Plausible
- **Uptime monitoring**: UptimeRobot, Pingdom
- **Log management**: Supabase logs, LogRocket

## Production Checklist

### Pre-Launch:

- [ ] All environment variables configured
- [ ] Database migrations applied
- [ ] Seed data loaded
- [ ] Admin account created
- [ ] SSL/HTTPS configured
- [ ] Domain name configured
- [ ] Email service configured (SMTP)
- [ ] Backup system in place
- [ ] Monitoring tools set up

### Security:

- [ ] RLS policies enabled
- [ ] Service role key secured (never exposed)
- [ ] CORS configured properly
- [ ] Rate limiting active
- [ ] Security headers configured
- [ ] File upload limits enforced
- [ ] Input validation working
- [ ] Authentication tested

### Functionality:

- [ ] Student registration works
- [ ] Student login works
- [ ] Admin login works
- [ ] Enrollment workflow complete (all 7 steps)
- [ ] Document upload/download works
- [ ] Notifications working
- [ ] Reports generate correctly
- [ ] All CRUD operations tested

### Performance:

- [ ] Static assets cached
- [ ] Images optimized
- [ ] Database indexed
- [ ] No console errors
- [ ] Fast page loads (<3s)

## Troubleshooting

### Database Connection Issues

**Problem**: "Failed to fetch"

**Solutions**:
1. Check Supabase project is active
2. Verify URL and anon key in `.env`
3. Check database connection in Supabase dashboard
4. Ensure RLS policies allow access

### Authentication Not Working

**Problem**: "User not authenticated"

**Solutions**:
1. Clear browser cache and cookies
2. Check Supabase Auth settings
3. Verify user exists in `auth.users` table
4. Check user role is set correctly

### File Upload Fails

**Problem**: "Upload failed"

**Solutions**:
1. Verify storage bucket exists
2. Check bucket is set to private
3. Ensure RLS policies on storage
4. Verify file size within limits (5MB)
5. Check file type is allowed

### Routing Issues (404)

**Problem**: Page refresh returns 404

**Solutions**:

#### Vercel:
Create `vercel.json`:
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

#### Netlify:
Create `public/_redirects`:
```
/*    /index.html   200
```

#### Nginx:
Ensure `try_files $uri $uri/ /index.html;` in config

### Build Fails

**Problem**: Build errors

**Solutions**:
1. Run `npm install` to update dependencies
2. Check for TypeScript errors: `npm run type-check`
3. Clear build cache: `rm -rf dist node_modules && npm install`
4. Check Node.js version (requires 18+)

## Maintenance

### Regular Tasks

**Daily**:
- Monitor error logs
- Check system status

**Weekly**:
- Review access logs
- Check database usage
- Monitor storage usage

**Monthly**:
- Update dependencies: `npm update`
- Security audit: `npm audit fix`
- Review and backup data

**Quarterly**:
- Test backup restoration
- Review and rotate API keys
- Performance audit

### Updates

To deploy updates:

```bash
# Pull latest code
git pull origin main

# Install dependencies
npm install

# Build
npm run build

# Deploy
vercel --prod  # or your deployment method
```

## Support

For issues or questions:
- Check documentation in `/docs` folder
- Review Supabase docs: https://supabase.com/docs
- Contact system administrator

---

**Last Updated**: December 2024  
**Version**: 1.0
