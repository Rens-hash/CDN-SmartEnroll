import { supabase } from '../lib/supabase'
import { StudentProfile, AdminProfile, StudentClassification } from '../types'
import { isValidStudentNumber } from '../utils/validation'

type StudentProfileDetails = {
  student_classification: StudentClassification
  first_name: string
  middle_name: string | null
  last_name: string
  date_of_birth: string
  gender: string
  civil_status: string
  nationality: string
  contact_number: string
  email: string
  address: string
  city: string
  province: string
  postal_code: string | null
}

export const saveOwnStudentProfile = async (
  userId: string,
  details: StudentProfileDetails
): Promise<StudentProfile> => {
  const { data, error } = await supabase
    .from('student_profiles')
    .upsert({ user_id: userId, ...details }, { onConflict: 'user_id' })
    .select('*')
    .single()

  if (error) throw error
  return data as StudentProfile
}

/**
 * Get student profile by user ID
 */
export const getStudentProfile = async (userId: string): Promise<StudentProfile> => {
  const { data, error } = await supabase
    .from('student_profiles')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error) throw error
  return data as StudentProfile
}

/**
 * Update student profile
 */
export const updateStudentProfile = async (
  userId: string,
  updates: Partial<StudentProfile>
) => {
  const { data, error } = await supabase
    .from('student_profiles')
    .update(updates)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data as StudentProfile
}

/**
 * Get admin profile by user ID
 */
export const getAdminProfile = async (userId: string): Promise<AdminProfile> => {
  const { data, error } = await supabase
    .from('admin_profiles')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error) throw error
  return data as AdminProfile
}

/**
 * Update admin profile
 */
export const updateAdminProfile = async (
  userId: string,
  updates: Partial<AdminProfile>
) => {
  const { data, error } = await supabase
    .from('admin_profiles')
    .update(updates)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data as AdminProfile
}

/**
 * Check if a student ID is unique
 */
export const isStudentNumberUnique = async (studentNumber: string, excludeUserId?: string): Promise<boolean> => {
  if (excludeUserId) {
    const { data, error } = await supabase.rpc('is_student_number_available', {
      p_student_number: studentNumber,
    })

    if (error) throw error
    return data === true
  }

  let query = supabase
    .from('student_profiles')
    .select('id')
    .eq('student_number', studentNumber)

  const { data, error } = await query.limit(1).maybeSingle()
  if (error) throw error
  return data === null
}

/**
 * Save a continuing student's existing ID when their profile has none.
 */
export const saveOwnStudentNumberForEnrollment = async (
  userId: string,
  studentNumber: string
): Promise<string> => {
  const normalizedNumber = studentNumber.trim()
  if (!isValidStudentNumber(normalizedNumber)) {
    throw new Error('Enter your student ID in the YYYY-NNNN format, for example 2023-0319.')
  }

  const { data: currentProfile, error: currentProfileError } = await supabase
    .from('student_profiles')
    .select('student_number')
    .eq('user_id', userId)
    .maybeSingle()

  if (currentProfileError) throw currentProfileError
  if (!currentProfile) {
    throw new Error('We could not find your student profile. Please refresh and try again.')
  }
  if (currentProfile.student_number === normalizedNumber) return normalizedNumber
  if (currentProfile.student_number) {
    throw new Error('A different student ID is already assigned to your profile. Contact the registrar for help.')
  }

  const isUnique = await isStudentNumberUnique(normalizedNumber, userId)
  if (!isUnique) {
    throw new Error('This student ID is already assigned to another student. Check the ID and try again.')
  }

  const { data, error } = await supabase
    .from('student_profiles')
    .update({ student_number: normalizedNumber })
    .eq('user_id', userId)
    .is('student_number', null)
    .select('student_number')
    .maybeSingle()

  if (error?.code === '23505') {
    throw new Error('This student ID is already assigned to another student. Check the ID and try again.')
  }
  if (error) throw error
  if (data?.student_number) return data.student_number

  const { data: existingProfile, error: profileError } = await supabase
    .from('student_profiles')
    .select('student_number')
    .eq('user_id', userId)
    .maybeSingle()

  if (profileError) throw profileError
  if (existingProfile?.student_number === normalizedNumber) return normalizedNumber
  if (existingProfile?.student_number) {
    throw new Error('A different student ID is already assigned to your profile. Contact the registrar for help.')
  }

  throw new Error('We could not find your student profile. Please refresh and try again.')
}

/**
 * Assign student ID (admin only)
 */
export const assignStudentNumber = async (studentId: string, studentNumber: string) => {
  if (!isValidStudentNumber(studentNumber)) {
    throw new Error('Student ID must use the YYYY-NNNN format, for example 2023-0319')
  }

  // First check if the ID is unique
  const isUnique = await isStudentNumberUnique(studentNumber)
  if (!isUnique) {
    throw new Error('This student ID is already assigned to another student.')
  }

  const { data, error } = await supabase
    .from('student_profiles')
    .update({ student_number: studentNumber })
    .eq('id', studentId)
    .select()
    .single()

  if (error?.code === '23505') {
    throw new Error('This student ID is already assigned to another student.')
  }
  if (error) throw error
  return data
}

/**
 * Get all students (admin/registrar only)
 */
export const getAllStudents = async (filters?: {
  search?: string
  program_id?: string
  year_level_id?: string
}) => {
  let query = supabase
    .from('student_profiles')
    .select(`
      *,
      users!inner(email, role, is_active)
    `)
    .order('created_at', { ascending: false })

  if (filters?.search) {
    query = query.or(
      `first_name.ilike.%${filters.search}%,` +
      `last_name.ilike.%${filters.search}%,` +
      `student_number.ilike.%${filters.search}%,` +
      `email.ilike.%${filters.search}%`
    )
  }

  const { data, error } = await query

  if (error) throw error
  return data
}

/**
 * Deactivate student account (admin only)
 */
export const deactivateStudent = async (userId: string) => {
  const { error } = await supabase
    .from('users')
    .update({ is_active: false })
    .eq('id', userId)

  if (error) throw error
}

/**
 * Activate student account (admin only)
 */
export const activateStudent = async (userId: string) => {
  const { error } = await supabase
    .from('users')
    .update({ is_active: true })
    .eq('id', userId)

  if (error) throw error
}

/**
 * Get student by ID with enrollment details
 */
export const getStudentById = async (studentId: string) => {
  const { data, error } = await supabase
    .from('student_profiles')
    .select(`
      *,
      users!inner(email, role, is_active, created_at)
    `)
    .eq('id', studentId)
    .single()

  if (error) throw error
  return data
}

/**
 * Get student's enrollment applications
 */
export const getStudentEnrollments = async (studentId: string) => {
  const { data, error } = await supabase
    .from('enrollment_applications')
    .select(`
      *,
      program:programs(name, code),
      semester:semesters(name),
      year_level:year_levels(name),
      academic_year:academic_years(year_start, year_end)
    `)
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Update student information (admin only)
 */
export const updateStudentInfo = async (
  studentId: string,
  updates: Partial<StudentProfile>
) => {
  const { data, error } = await supabase
    .from('student_profiles')
    .update(updates)
    .eq('id', studentId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Delete student account (admin only)
 */
export const deleteStudent = async (userId: string) => {
  // This will cascade delete related records based on database constraints
  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', userId)

  if (error) throw error
}

/**
 * Get students with pagination
 */
export const getStudentsPaginated = async (
  page: number = 1,
  pageSize: number = 10,
  filters?: {
    search?: string
    program_id?: string
    year_level_id?: string
    is_active?: boolean
  }
) => {
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = supabase
    .from('student_profiles')
    .select(`
      *,
      users!inner(email, role, is_active, created_at)
    `, { count: 'exact' })

  // Apply filters
  if (filters?.search) {
    query = query.or(
      `first_name.ilike.%${filters.search}%,` +
      `last_name.ilike.%${filters.search}%,` +
      `middle_name.ilike.%${filters.search}%,` +
      `student_number.ilike.%${filters.search}%,` +
      `email.ilike.%${filters.search}%`
    )
  }

  if (filters?.is_active !== undefined) {
    query = query.eq('users.is_active', filters.is_active)
  }

  // Order and paginate
  query = query
    .order('created_at', { ascending: false })
    .range(from, to)

  const { data, error, count } = await query

  if (error) throw error

  return {
    data: data || [],
    count: count || 0,
    page,
    pageSize,
    totalPages: Math.ceil((count || 0) / pageSize),
  }
}

/**
 * Generate next student ID
 */
export const generateStudentNumber = async (year: number): Promise<string> => {
  // Format: YYYY-NNNN (e.g., 2024-0001)
  const prefix = year.toString()

  // Get the latest student ID for this year
  const { data, error } = await supabase
    .from('student_profiles')
    .select('student_number')
    .like('student_number', `${prefix}-%`)
    .order('student_number', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') {
    // PGRST116 is "not found" which is fine
    throw error
  }

  let nextNumber = 1
  if (data?.student_number) {
    const lastNumber = parseInt(data.student_number.split('-')[1])
    nextNumber = lastNumber + 1
  }

  return `${prefix}-${nextNumber.toString().padStart(4, '0')}`
}

/**
 * Assign a new student ID to the signed-in student's eligible enrollment.
 */
export const assignStudentNumberForEnrollment = async (): Promise<string> => {
  const { data, error } = await supabase.rpc('assign_student_number_for_enrollment')

  if (error) throw error
  if (typeof data !== 'string') {
    throw new Error('Student ID assignment did not return a valid ID')
  }

  return data
}
