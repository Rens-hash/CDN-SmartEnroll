# Security Documentation

## Overview

This document outlines the security features, best practices, and considerations for the SMART ENROLL web-based enrollment portal.

## Table of Contents

1. [Authentication & Authorization](#authentication--authorization)
2. [Data Protection](#data-protection)
3. [Row Level Security (RLS)](#row-level-security-rls)
4. [Input Validation](#input-validation)
5. [File Upload Security](#file-upload-security)
6. [API Security](#api-security)
7. [Environment Variables](#environment-variables)
8. [Security Best Practices](#security-best-practices)
9. [Incident Response](#incident-response)

## Authentication & Authorization

### Role-Based Access Control (RBAC)

The system implements three user roles:

- **Student**: Can manage their own enrollment, upload documents, select subjects
- **Admin**: Full system access including student management, enrollment review, configuration
- **Registrar**: Document verification and enrollment approval (uses admin role)

### Authentication Flow

1. **Registration**: Students register with email/password
   - Password must meet strength requirements (min 8 chars, uppercase, lowercase, number)
   - Email verification recommended in production
   - Student profile automatically created

2. **Login**: Email/password authentication via Supabase Auth
   - JWT tokens for session management
   - Automatic token refresh
   - Role-based redirect after login

3. **Session Management**:
   - Sessions expire after inactivity
   - Tokens stored securely in httpOnly cookies (Supabase default)
   - Sign out clears all session data

### Protected Routes

All application routes are protected via `ProtectedRoute` component:
- Checks authentication status
- Validates user role
- Redirects unauthorized users to login

## Data Protection

### Personal Information

Student personal data is protected through:
- **Encryption at rest**: Supabase PostgreSQL database encryption
- **Encryption in transit**: HTTPS/TLS for all API calls
- **Access control**: RLS policies ensure users only access their own data
- **Data minimization**: Only collect necessary information

### Sensitive Data Handling

- **Passwords**: Hashed using bcrypt (Supabase Auth default)
- **Documents**: Stored in private Supabase Storage bucket with RLS
- **Student Numbers**: Auto-generated to prevent enumeration attacks
- **Reference Numbers**: UUID-based for unpredictability

## Row Level Security (RLS)

### Implementation

All database tables have RLS policies defined in `database/migrations/002_row_level_security.sql`:

**Students**:
- Can read/update their own profile
- Can read/create/update their own enrollment applications
- Can manage their own documents and subject selections

**Admins**:
- Full read/write access to all tables
- Can manage all student data and configurations

**Public**:
- No direct table access without authentication

### Key RLS Policies

```sql
-- Students can only see their own data
CREATE POLICY "Students can view own profile" ON student_profiles
  FOR SELECT USING (auth.uid() = user_id);

-- Admins have full access
CREATE POLICY "Admins have full access" ON student_profiles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin'
    )
  );
```

## Input Validation

### Client-Side Validation

Located in `src/utils/validation.ts`:

- **Email**: RFC 5322 compliant validation
- **Phone**: Philippine format validation
- **Password**: Strength requirements (8+ chars, mixed case, numbers)
- **Files**: Type and size validation
- **Dates**: Format and range validation

### Server-Side Validation

Supabase enforces:
- Database constraints (NOT NULL, UNIQUE, FOREIGN KEY)
- Type checking (PostgreSQL types)
- RLS policies (access control)

### SQL Injection Prevention

- **Parameterized queries**: All Supabase client queries use parameters
- **No raw SQL**: Application never constructs SQL strings
- **Type safety**: TypeScript provides compile-time type checking

## File Upload Security

### Document Upload Restrictions

Implemented in `src/services/documentService.ts`:

```typescript
// Allowed file types
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png']

// Max file size: 5MB
const MAX_FILE_SIZE = 5 * 1024 * 1024
```

### Storage Security

- **Private bucket**: Documents not publicly accessible
- **Signed URLs**: Temporary access URLs with expiration
- **Path validation**: Prevent directory traversal attacks
- **User isolation**: Students can only access their own files

### Upload Process

1. Client-side validation (type, size)
2. Upload to Supabase Storage with RLS
3. Create database record linking file to student
4. Admin verification required before acceptance

## API Security

### Supabase Client Configuration

```typescript
// src/lib/supabase.ts
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
```

### API Best Practices

- **Anonymous key**: Only public operations allowed
- **Service role key**: NEVER exposed to client
- **RLS enforcement**: All data access controlled by policies
- **Rate limiting**: Supabase provides built-in rate limiting

### CORS Configuration

Configure allowed origins in Supabase dashboard:
- Production domain only
- No wildcard (*) origins in production

## Environment Variables

### Required Variables

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key

# DO NOT EXPOSE
# SUPABASE_SERVICE_ROLE_KEY=your_service_key  # Server-side only!
```

### Security Considerations

- **Never commit secrets**: Use `.gitignore` for `.env` files
- **Environment-specific configs**: Different keys for dev/staging/prod
- **Key rotation**: Regularly rotate API keys
- **Minimal permissions**: Use anon key with RLS, not service role key

## Security Best Practices

### For Administrators

1. **Strong Passwords**: Enforce password policies
2. **Regular Audits**: Review audit logs regularly
3. **Principle of Least Privilege**: Grant minimum required permissions
4. **Backup Data**: Regular database backups
5. **Monitor Activity**: Check for suspicious patterns

### For Developers

1. **Keep Dependencies Updated**: Regular `npm audit` and updates
2. **Code Reviews**: Review all security-related code
3. **Input Sanitization**: Validate all user inputs
4. **Error Handling**: Don't expose sensitive info in errors
5. **Logging**: Log security events (login attempts, access denials)

### For Students

1. **Secure Passwords**: Use strong, unique passwords
2. **Sign Out**: Always sign out on shared computers
3. **Verify URLs**: Check you're on the official domain
4. **Report Issues**: Report suspicious activity immediately

## Incident Response

### Security Incident Procedure

1. **Detection**: Monitor logs and user reports
2. **Containment**: 
   - Disable compromised accounts
   - Revoke suspicious sessions
   - Block malicious IPs (if applicable)
3. **Investigation**:
   - Review audit logs
   - Identify affected data
   - Determine attack vector
4. **Recovery**:
   - Reset passwords
   - Restore from backups if needed
   - Apply security patches
5. **Prevention**:
   - Update security measures
   - Document lessons learned
   - Train staff on new procedures

### Contact Information

- **System Administrator**: admin@colegiodeNaujan.edu.ph
- **IT Support**: support@colegiodeNaujan.edu.ph
- **Emergency**: Contact school administration immediately

## Compliance Considerations

### Data Privacy (Philippines Data Privacy Act of 2012)

- Obtain student consent for data collection
- Provide privacy notice
- Allow students to access/correct their data
- Implement data retention policies
- Report breaches to National Privacy Commission

### Academic Records

- Maintain data integrity
- Ensure audit trail for all changes
- Secure storage of sensitive academic data
- Access restricted to authorized personnel only

## Security Checklist

### Before Deployment

- [ ] All environment variables configured
- [ ] RLS policies enabled on all tables
- [ ] Service role key never exposed to client
- [ ] HTTPS/TLS configured
- [ ] CORS properly configured
- [ ] File upload limits enforced
- [ ] Input validation on all forms
- [ ] Error messages don't expose sensitive info
- [ ] Database backups configured
- [ ] Rate limiting enabled
- [ ] Monitoring and logging active
- [ ] Security headers configured
- [ ] Dependencies audited and updated

### Regular Maintenance

- [ ] Review access logs weekly
- [ ] Update dependencies monthly
- [ ] Rotate API keys quarterly
- [ ] Security audit annually
- [ ] Backup testing quarterly
- [ ] Incident response drill annually

## Additional Resources

- [Supabase Security Best Practices](https://supabase.com/docs/guides/auth/row-level-security)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Philippines Data Privacy Act](https://www.privacy.gov.ph/)

---

**Last Updated**: December 2024  
**Version**: 1.0
