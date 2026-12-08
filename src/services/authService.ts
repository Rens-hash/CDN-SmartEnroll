import { supabase } from '../lib/supabase'
import { UserRole, StudentProfile, AdminProfile, StudentClassification } from '../types'

export interface SignUpData {
  email: string
  password: string
  role: UserRole
  firstName: string
  lastName: string
  middleName?: string
  contactNumber: string
}

export interface StudentRegistrationData extends SignUpData {
  studentClassification: StudentClassification
  dateOfBirth: string
  gender: string
  civilStatus: string
  nationality: string
  address: string
  city: string
  province: string
  postalCode?: string
}

export type StudentProfileRegistrationData = Omit<StudentRegistrationData, 'password' | 'role'>

/**
 * Sign in with email and password
 */
export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  
  if (error) throw error
  return data
}

/**
 * Start Google OAuth and return to the student registration flow.
 */
export const signInWithGoogle = async (redirectTo: string) => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: { prompt: 'select_account' },
    },
  })

  if (error) throw error
  return data
}

/**
 * Sign up a new user and create their profile
 */
export const signUp = async (signUpData: SignUpData) => {
  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: signUpData.email,
    password: signUpData.password,
    options: {
      data: { role: signUpData.role },
    },
  })

  if (authError) throw authError
  if (!authData.user) throw new Error('Failed to create user')

  if (signUpData.role !== 'student') {
    const { error: userError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email: signUpData.email,
        role: signUpData.role,
        is_active: true,
      })

    if (userError) throw userError
  }

  // Create role-specific profile
  if (signUpData.role === 'student') {
    return { user: authData.user, session: authData.session }
  } else if (signUpData.role === 'admin' || signUpData.role === 'registrar') {
    const { error: profileError } = await supabase
      .from('admin_profiles')
      .insert({
        user_id: authData.user.id,
        first_name: signUpData.firstName,
        last_name: signUpData.lastName,
        position: signUpData.role === 'admin' ? 'Administrator' : 'Registrar',
        contact_number: signUpData.contactNumber,
      })

    if (profileError) throw profileError
  }

  return { user: authData.user, session: authData.session }
}

/**
 * Register a new student with complete profile
 */
export const registerStudent = async (data: StudentRegistrationData) => {
  const { user, session } = await signUp(data)

  if (!user) throw new Error('Failed to create user')

  if (session) {
    await createStudentProfile(data, user.id)
  }

  return { user, requiresEmailConfirmation: !session }
}

const createStudentProfile = async (data: StudentProfileRegistrationData, userId: string) => {
  const { error: profileError } = await supabase
    .from('student_profiles')
    .insert({
      user_id: userId,
      student_classification: data.studentClassification,
      first_name: data.firstName,
      middle_name: data.middleName,
      last_name: data.lastName,
      date_of_birth: data.dateOfBirth,
      gender: data.gender,
      civil_status: data.civilStatus,
      nationality: data.nationality,
      contact_number: data.contactNumber,
      email: data.email,
      address: data.address,
      city: data.city,
      province: data.province,
      postal_code: data.postalCode,
    })

  if (profileError) throw profileError
}

/**
 * Complete the profile for a signed-in Google student account.
 */
export const completeGoogleStudentRegistration = async (
  data: StudentProfileRegistrationData
) => {
  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError) throw authError
  if (!authData.user) throw new Error('Please sign in with Google again to finish registration')

  const isGoogleAccount =
    authData.user.app_metadata.provider === 'google' ||
    authData.user.identities?.some((identity) => identity.provider === 'google')
  if (!isGoogleAccount) {
    throw new Error('Finish registration using the Google account you selected')
  }

  const { data: account, error: accountError } = await supabase
    .from('users')
    .select('role')
    .eq('id', authData.user.id)
    .maybeSingle()

  if (accountError) throw accountError
  if (account?.role !== 'student') {
    throw new Error('This Google account is not set up as a student account')
  }
  if (!authData.user.email) {
    throw new Error('Your Google account does not have a verified email address')
  }

  const { data: existingProfile, error: existingProfileError } = await supabase
    .from('student_profiles')
    .select('id')
    .eq('user_id', authData.user.id)
    .maybeSingle()

  if (existingProfileError) throw existingProfileError
  if (existingProfile) return authData.user

  await createStudentProfile({ ...data, email: authData.user.email }, authData.user.id)
  return authData.user
}

export const verifyStudentRegistration = async (
  data: StudentRegistrationData,
  token: string
) => {
  const { data: authData, error } = await supabase.auth.verifyOtp({
    email: data.email,
    token,
    type: 'signup',
  })

  if (error) throw error
  if (!authData.user) throw new Error('Email verification did not return a user')

  await createStudentProfile(data, authData.user.id)
  return authData.user
}

export const resendStudentRegistrationCode = async (email: string) => {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
  })

  if (error) throw error
}

/**
 * Sign out current user
 */
export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

/**
 * Get current user's role
 */
export const getUserRole = async (userId: string): Promise<UserRole | null> => {
  const { data, error } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .single()

  if (error) {
    console.error('Error fetching user role:', error)
    return null
  }

  return data?.role as UserRole
}

/**
 * Get current user's complete profile
 */
export const getUserProfile = async (userId: string, role: UserRole) => {
  if (role === 'student') {
    const { data, error } = await supabase
      .from('student_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()

    if (error) throw error
    return data as StudentProfile | null
  } else {
    const { data, error } = await supabase
      .from('admin_profiles')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error) throw error
    return data as AdminProfile
  }
}

/**
 * Update user password
 */
export const updatePassword = async (newPassword: string) => {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  })

  if (error) throw error
}

/**
 * Send password reset email
 */
export const resetPassword = async (email: string) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })

  if (error) throw error
}

/**
 * Update user email
 */
export const updateEmail = async (newEmail: string) => {
  const { error } = await supabase.auth.updateUser({
    email: newEmail,
  })

  if (error) throw error
}

/**
 * Check if email is already registered
 */
export const checkEmailExists = async (email: string): Promise<boolean> => {
  const { data, error } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .single()

  return !error && !!data
}

/**
 * Verify user session is valid
 */
export const verifySession = async () => {
  const { data: { session }, error } = await supabase.auth.getSession()
  
  if (error) throw error
  return session
}

/**
 * Refresh user session
 */
export const refreshSession = async () => {
  const { data: { session }, error } = await supabase.auth.refreshSession()
  
  if (error) throw error
  return session
}
