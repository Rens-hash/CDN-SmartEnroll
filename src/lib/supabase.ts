import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

// Check if credentials are valid before creating client
const hasValidCredentials = 
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'your_supabase_project_url' && 
  supabaseAnonKey !== 'your_supabase_anon_key' &&
  (supabaseUrl.startsWith('http://') || supabaseUrl.startsWith('https://'))

if (!hasValidCredentials) {
  console.warn(
    'Supabase configuration is missing or invalid. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the deployment environment.'
  )
}

// Use dummy values if credentials are invalid to prevent crash
const validUrl = hasValidCredentials ? supabaseUrl : 'https://placeholder.supabase.co'
const validKey = hasValidCredentials ? supabaseAnonKey : 'placeholder-key'

export const supabase = createClient(validUrl, validKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})

// Export flag to check if Supabase is properly configured
export const isSupabaseConfigured = hasValidCredentials

// Helper function to get the current user
export const getCurrentUser = async () => {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.user || null
}

// Helper function to get user profile with role
export const getUserProfile = async () => {
  const user = await getCurrentUser()
  if (!user) return null

  // Check if user is admin/registrar
  const { data: adminProfile } = await supabase
    .from('admin_profiles')
    .select('*, users(role)')
    .eq('user_id', user.id)
    .single()

  if (adminProfile) {
    return {
      ...adminProfile,
      email: user.email,
      role: adminProfile.users.role
    }
  }

  // Check if user is student
  const { data: studentProfile } = await supabase
    .from('student_profiles')
    .select('*, users(role)')
    .eq('user_id', user.id)
    .single()

  if (studentProfile) {
    return {
      ...studentProfile,
      email: user.email,
      role: studentProfile.users.role
    }
  }

  return null
}

// Sign out helper
export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}
