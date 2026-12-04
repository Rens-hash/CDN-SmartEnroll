# Authentication System Documentation

## Overview

The SMART ENROLL authentication system uses Supabase Auth for secure user authentication with role-based access control (RBAC).

## User Roles

The system supports three user roles:

1. **Student** - Can register, enroll, upload documents, and track enrollment status
2. **Registrar** - Can view and manage enrollment applications, verify documents
3. **Admin** - Full system access including configuration and user management

## Authentication Flow

### Student Registration

1. Student fills registration form with:
   - Personal information (name, DOB, gender, etc.)
   - Contact information (email, phone, address)
   - Account credentials (password)

2. Supabase sends a one-time email confirmation code.
3. Student enters the code in the registration page.
4. The system creates the student profile after the code is verified. A database trigger
   creates the matching `users` record when the Auth user is created.

5. Student is redirected to the login page.

6. After login, student accesses the student dashboard.

The Supabase **Confirm signup** email template must contain `{{ .Token }}` to send a
code rather than relying on a confirmation link. Hosted projects must enable email
confirmations and configure SMTP for reliable delivery. Local development uses
`supabase/templates/confirmation.html`.

### Admin/Registrar Registration

Admin and registrar accounts are created manually by system administrators through:

1. Creating auth user in Supabase Dashboard
2. Running SQL to create user and admin_profile records
3. Credentials are provided to the staff member

### Login Flow

1. User enters email and password
2. Supabase Auth validates credentials
3. System fetches user role from `users` table
4. User is redirected based on role:
   - Student → `/student/dashboard`
   - Admin/Registrar → `/admin/dashboard`

### Session Management

- Sessions are managed by Supabase Auth
- Automatic session refresh
- Persistent sessions across browser refreshes
- Session stored in browser localStorage

## Components

### AuthContext (`src/lib/AuthContext.tsx`)

Provides authentication state to entire application:

```typescript
interface AuthContextType {
  user: User | null           // Supabase auth user
  session: Session | null     // Current session
  role: UserRole | null       // User's role
  loading: boolean            // Loading state
  signIn: (email, password) => Promise<void>
  signUp: (email, password, role) => Promise<void>
  signOut: () => Promise<void>
}
```

**Usage:**
```typescript
const { user, role, signIn, signOut } = useAuth()
```

### ProtectedRoute (`src/components/common/ProtectedRoute.tsx`)

Protects routes based on user role:

```typescript
<ProtectedRoute allowedRoles={['student']}>
  <StudentDashboard />
</ProtectedRoute>
```

**Features:**
- Shows loading screen while checking auth
- Redirects unauthenticated users to login
- Redirects users without required role to their dashboard
- Prevents unauthorized access

## Services

### authService (`src/services/authService.ts`)

Core authentication operations:

**Functions:**
- `signIn(email, password)` - Authenticate user
- `signUp(signUpData)` - Create new user
- `registerStudent(data)` - Start student registration and send a confirmation code
- `verifyStudentRegistration(data, token)` - Verify the code and save the student profile
- `resendStudentRegistrationCode(email)` - Resend the signup code
- `signOut()` - End session
- `getUserRole(userId)` - Get user's role
- `getUserProfile(userId, role)` - Get complete profile
- `updatePassword(newPassword)` - Change password
- `resetPassword(email)` - Send reset email
- `checkEmailExists(email)` - Check if email registered
- `verifySession()` - Validate current session
- `refreshSession()` - Refresh session token

### userService (`src/services/userService.ts`)

User profile management:

**Functions:**
- `getStudentProfile(userId)` - Fetch student profile
- `updateStudentProfile(userId, updates)` - Update profile
- `getAllStudents(filters)` - List students (admin only)
- `assignStudentNumber(studentId, number)` - Assign ID number
- `deactivateStudent(userId)` - Disable account
- `activateStudent(userId)` - Enable account

## Hooks

### useAuth

Access authentication state and functions:

```typescript
const { user, role, loading, signIn, signOut } = useAuth()
```

### useProfile (`src/hooks/useProfile.ts`)

Access current user's profile:

```typescript
const { profile, loading, error, refetchProfile, isStudent, isAdmin } = useProfile()
```

**Returns:**
- `profile` - Full profile data (StudentProfile | AdminProfile)
- `loading` - Loading state
- `error` - Error message if any
- `refetchProfile()` - Manually refresh profile
- `isStudent`, `isAdmin`, `isRegistrar` - Role checks

## Row Level Security (RLS)

All database tables have RLS policies that enforce access control:

### Student Policies
- Students can view/update only their own profiles
- Students can view/update only their own enrollment applications
- Students can view/update applications only in editable status
- Students can view/upload only their own documents

### Admin/Registrar Policies
- Can view all student profiles and applications
- Can update enrollment application statuses
- Can verify/reject student documents
- Registrars have same permissions as admins for enrollment operations

### Public Policies
- Anyone can view active programs, subjects, and schedules
- Anyone can view open enrollment periods

## Security Best Practices

### Password Requirements
- Minimum 6 characters (Supabase default)
- Recommended: 8+ characters with mix of upper, lower, numbers

### Session Security
- Sessions expire after inactivity
- Automatic refresh before expiration
- Sessions cleared on logout
- No sensitive data in localStorage

### Input Validation
- Server-side validation via RLS policies
- Client-side validation for UX
- Email format validation
- Phone number format validation
- SQL injection prevention via parameterized queries

### File Upload Security
- File type validation (jpg, jpeg, png, pdf)
- File size limits (2-10 MB depending on requirement)
- Files stored in private storage bucket
- Access controlled via storage policies

## Error Handling

### Common Errors

**Invalid Credentials**
```
Message: "Invalid email or password"
Code: INVALID_CREDENTIALS
```

**Email Already Exists**
```
Message: "This email address is already registered"
Code: EMAIL_EXISTS
```

**Permission Denied**
```
Message: "You do not have permission to perform this action"
Code: PERMISSION_DENIED
```

**Session Expired**
```
Message: "Your session has expired. Please log in again."
Code: SESSION_EXPIRED
```

### Error Handling Utilities

Use `parseSupabaseError` from `src/utils/errorHandler.ts`:

```typescript
try {
  await signIn(email, password)
} catch (error) {
  const { message, code } = parseSupabaseError(error)
  setError(message)
}
```

## Testing Authentication

### Test Student Account

Create via registration page or SQL:
```sql
-- See database/seeds/002_admin_user.sql for admin setup
-- Student accounts created via registration form
```

### Test Login Flow

1. Navigate to `/login`
2. Enter credentials
3. Verify redirect to correct dashboard
4. Check role-specific navigation appears
5. Verify protected routes are blocked for other roles

### Test Session Persistence

1. Login
2. Refresh page
3. Verify user remains logged in
4. Navigate to protected route
5. Verify access granted

### Test Logout

1. Click logout button
2. Verify redirect to login page
3. Attempt to access protected route
4. Verify redirect to login page

## Troubleshooting

### "User not found" after registration
- Check if user record created in `users` table
- Verify student_profile record created
- Check Supabase Auth dashboard for auth user

### "Permission denied" errors
- Verify RLS policies are set up correctly
- Check user role is correct in `users` table
- Confirm session is valid (not expired)

### Session not persisting
- Check browser localStorage is enabled
- Verify Supabase credentials in `.env` are correct
- Check for console errors during auth

### Cannot access admin routes as admin
- Verify role is 'admin' or 'registrar' in users table
- Check allowedRoles array in ProtectedRoute
- Confirm admin_profile record exists

## API Reference

See inline documentation in:
- `src/services/authService.ts`
- `src/services/userService.ts`
- `src/lib/AuthContext.tsx`

## Environment Variables

Required in `.env`:
```
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

Never commit real credentials to version control!

---

**Last Updated**: December 2024  
**Version**: 1.0
