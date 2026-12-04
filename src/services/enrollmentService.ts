import { supabase } from '../lib/supabase'
import { 
  EnrollmentApplication, 
  EnrollmentPeriod, 
  StudentDocument,
  RequirementDefinition,
  EnrollmentStatus 
} from '../types'

type NewEnrollmentApplication = Pick<
  EnrollmentApplication,
  | 'student_id'
  | 'academic_year_id'
  | 'semester_id'
  | 'program_id'
  | 'year_level_id'
  | 'student_classification'
  | 'parent_guardian_name'
  | 'parent_guardian_relationship'
  | 'parent_guardian_contact'
  | 'parent_guardian_address'
  | 'emergency_contact_name'
  | 'emergency_contact_number'
> &
  Partial<
    Pick<
      EnrollmentApplication,
      | 'previous_school'
      | 'previous_course'
      | 'previous_student_number'
      | 'previous_school_name'
      | 'previous_school_address'
      | 'last_year_level'
      | 'previous_academic_year'
    >
  >

export const isEnrollmentFormComplete = (
  application: EnrollmentApplication | null | undefined
) => {
  if (!application) return false

  return [
    application.student_classification,
    application.academic_year_id,
    application.semester_id,
    application.program_id,
    application.year_level_id,
    application.parent_guardian_name,
    application.parent_guardian_relationship,
    application.parent_guardian_contact,
    application.parent_guardian_address,
    application.emergency_contact_name,
    application.emergency_contact_number,
  ].every(value => typeof value === 'string' && value.trim().length > 0)
}

/**
 * Get current enrollment application for a student
 */
export const getCurrentEnrollmentApplication = async (studentId: string) => {
  const { data, error } = await supabase
    .from('enrollment_applications')
    .select(`
      *,
      program:programs(*),
      year_level:year_levels(*),
      academic_year:academic_years(*),
      semester:semesters(*)
    `)
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return data as EnrollmentApplication | null
}

/**
 * Get all enrollment applications for a student
 */
export const getStudentEnrollmentHistory = async (studentId: string) => {
  const { data, error } = await supabase
    .from('enrollment_applications')
    .select(`
      *,
      program:programs(name, code),
      year_level:year_levels(name),
      academic_year:academic_years(year_start, year_end),
      semester:semesters(name)
    `)
    .eq('student_id', studentId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as EnrollmentApplication[]
}

/**
 * Get current active enrollment period
 */
export const getActiveEnrollmentPeriod = async () => {
  const { data, error } = await supabase
    .from('enrollment_periods')
    .select(`
      *,
      academic_year:academic_years(*),
      semester:semesters(*)
    `)
    .eq('is_open', true)
    .order('opening_date', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return data as EnrollmentPeriod | null
}

/**
 * Create new enrollment application
 */
export const createEnrollmentApplication = async (application: NewEnrollmentApplication) => {
  const { data, error } = await supabase
    .from('enrollment_applications')
    .insert({
      ...application,
      status: 'in_progress',
      total_units: 0,
    })
    .select()
    .single()

  if (error) throw error
  return data as EnrollmentApplication
}

/**
 * Update enrollment application
 */
export const updateEnrollmentApplication = async (
  applicationId: string,
  updates: Partial<EnrollmentApplication>
) => {
  const { data, error } = await supabase
    .from('enrollment_applications')
    .update(updates)
    .eq('id', applicationId)
    .select()
    .single()

  if (error) throw error
  return data as EnrollmentApplication
}

/**
 * Get student documents for an enrollment application
 */
export const getStudentDocuments = async (enrollmentApplicationId: string) => {
  const { data, error } = await supabase
    .from('student_documents')
    .select(`
      *,
      requirement_definition:requirement_definitions(*)
    `)
    .eq('enrollment_application_id', enrollmentApplicationId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data as StudentDocument[]
}

/**
 * Get required documents for a student based on classification and program
 */
export const getRequiredDocuments = async (
  studentClassification: string,
  programId?: string,
  yearLevelId?: string
) => {
  // Build the query to get requirement definitions
  let query = supabase
    .from('requirement_definitions')
    .select('*')
    .eq('is_active', true)

  // Filter based on student classification
  switch (studentClassification) {
    case 'new':
      query = query.eq('required_for_new', true)
      break
    case 'old':
      query = query.eq('required_for_old', true)
      break
    case 'transferee':
      query = query.eq('required_for_transferee', true)
      break
    case 'returning':
      query = query.eq('required_for_returning', true)
      break
  }

  const { data, error } = await query

  if (error) throw error
  return data as RequirementDefinition[]
}

/**
 * Get enrollment subjects (selected classes)
 */
export const getEnrollmentSubjects = async (enrollmentApplicationId: string) => {
  const { data, error } = await supabase
    .from('enrollment_subjects')
    .select(`
      *,
      class_schedule:class_schedules(
        *,
        subject:subjects(*),
        instructor:instructors(*),
        classroom:classrooms(*),
        section:sections(*)
      )
    `)
    .eq('enrollment_application_id', enrollmentApplicationId)

  if (error) throw error
  return data
}

/**
 * Calculate enrollment progress percentage
 */
export const calculateEnrollmentProgress = (
  status: EnrollmentStatus,
  hasRequiredDocuments: boolean,
  hasSelectedSubjects: boolean
): number => {
  const steps = {
    not_started: 0,
    in_progress: 20,
    submitted: 100,
    under_review: 100,
    requirements_incomplete: 60,
    for_revision: 40,
    approved: 100,
    officially_enrolled: 100,
    rejected: 100,
  }

  let baseProgress = steps[status] || 0

  // If in progress, calculate based on completion
  if (status === 'in_progress') {
    let progress = 20 // Started
    if (hasRequiredDocuments) progress += 40
    if (hasSelectedSubjects) progress += 40
    return progress
  }

  return baseProgress
}

/**
 * Get enrollment statistics for student dashboard
 */
export const getEnrollmentStatistics = async (studentId: string) => {
  const currentApplication = await getCurrentEnrollmentApplication(studentId)

  if (!currentApplication) {
    return {
      totalRequirements: 0,
      completedRequirements: 0,
      totalSubjects: 0,
      totalUnits: 0,
      progress: 0,
    }
  }

  // Get documents
  const documents = await getStudentDocuments(currentApplication.id)
  const requiredDocs = await getRequiredDocuments(
    currentApplication.student_classification,
    currentApplication.program_id,
    currentApplication.year_level_id
  )

  const verifiedDocs = documents.filter(doc => doc.status === 'verified').length

  // Get selected subjects
  const enrollmentSubjects = await getEnrollmentSubjects(currentApplication.id)

  const progress = calculateEnrollmentProgress(
    currentApplication.status,
    verifiedDocs === requiredDocs.length && requiredDocs.length > 0,
    enrollmentSubjects.length > 0
  )

  return {
    totalRequirements: requiredDocs.length,
    completedRequirements: verifiedDocs,
    totalSubjects: enrollmentSubjects.length,
    totalUnits: currentApplication.total_units,
    progress,
  }
}

/**
 * Submit enrollment application for review
 */
export const submitEnrollmentApplication = async (applicationId: string) => {
  const { data, error } = await supabase
    .from('enrollment_applications')
    .update({
      status: 'submitted',
      submitted_at: new Date().toISOString(),
    })
    .eq('id', applicationId)
    .select()
    .single()

  if (error) throw error
  return data as EnrollmentApplication
}

/**
 * Get all enrollment applications with filters (Admin)
 */
export const getAllEnrollmentApplications = async (filters?: {
  status?: EnrollmentStatus
  search?: string
  program_id?: string
  semester_id?: string
  academic_year_id?: string
  page?: number
  pageSize?: number
}) => {
  const page = filters?.page || 1
  const pageSize = filters?.pageSize || 20
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = supabase
    .from('enrollment_applications')
    .select(`
      *,
      student:student_profiles(
        first_name,
        middle_name,
        last_name,
        email,
        student_number
      ),
      program:programs(name, code),
      year_level:year_levels(name),
      academic_year:academic_years(year_start, year_end),
      semester:semesters(name)
    `, { count: 'exact' })

  // Apply filters
  if (filters?.status) {
    query = query.eq('status', filters.status)
  }

  if (filters?.program_id) {
    query = query.eq('program_id', filters.program_id)
  }

  if (filters?.semester_id) {
    query = query.eq('semester_id', filters.semester_id)
  }

  if (filters?.academic_year_id) {
    query = query.eq('academic_year_id', filters.academic_year_id)
  }

  if (filters?.search) {
    // Note: This search on joined tables requires special handling
    // For now, we'll filter by reference_number
    query = query.or(
      `reference_number.ilike.%${filters.search}%`
    )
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
 * Get enrollment application by ID with full details (Admin)
 */
export const getEnrollmentApplicationById = async (applicationId: string) => {
  const { data, error } = await supabase
    .from('enrollment_applications')
    .select(`
      *,
      student:student_profiles(
        *,
        users!inner(email, is_active)
      ),
      program:programs(*),
      year_level:year_levels(*),
      academic_year:academic_years(*),
      semester:semesters(*)
    `)
    .eq('id', applicationId)
    .single()

  if (error) throw error
  return data
}

/**
 * Update enrollment application status (Admin)
 */
export const updateEnrollmentStatus = async (
  applicationId: string,
  status: EnrollmentStatus,
  remarks?: string
) => {
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) throw userError
  if (!user) throw new Error('You must be signed in to update enrollment status')

  const reviewedAt = new Date().toISOString()
  const updates: Partial<EnrollmentApplication> = {
    status,
    updated_at: reviewedAt,
    reviewed_at: reviewedAt,
    reviewed_by: user.id,
  }

  if (remarks) {
    updates.approval_remarks = remarks
  }

  const { data, error } = await supabase
    .from('enrollment_applications')
    .update(updates)
    .eq('id', applicationId)
    .select()
    .single()

  if (error) throw error
  return data as EnrollmentApplication
}

/**
 * Verify document (Admin/Registrar)
 */
export const verifyDocument = async (
  documentId: string,
  status: 'verified' | 'rejected' | 'needs_resubmission',
  feedback?: string
) => {
  const updates: any = {
    status,
    verified_at: status === 'verified' ? new Date().toISOString() : null,
    rejection_reason: status === 'rejected' ? feedback : null,
    remarks: feedback,
  }

  const { data, error } = await supabase
    .from('student_documents')
    .update(updates)
    .eq('id', documentId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Get documents for an enrollment application (Admin)
 */
export const getApplicationDocuments = async (applicationId: string) => {
  const { data, error } = await supabase
    .from('student_documents')
    .select(`
      *,
      requirement:requirement_definitions(name, description)
    `)
    .eq('enrollment_application_id', applicationId)
    .order('submitted_at', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Get application subjects (Admin)
 */
export const getApplicationSubjects = async (applicationId: string) => {
  const { data, error } = await supabase
    .from('enrollment_subjects')
    .select(`
      *,
      class_schedule:class_schedules(
        *,
        subject:subjects(*),
        section:sections(*),
        instructor:instructors(first_name, last_name),
        classroom:classrooms(room_code, building)
      )
    `)
    .eq('enrollment_application_id', applicationId)

  if (error) throw error
  return data
}

/**
 * Bulk approve enrollment applications (Admin)
 */
export const bulkApproveApplications = async (applicationIds: string[]) => {
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) throw userError
  if (!user) throw new Error('You must be signed in to approve enrollment applications')

  const reviewedAt = new Date().toISOString()
  const { data, error } = await supabase
    .from('enrollment_applications')
    .update({
      status: 'approved',
      reviewed_at: reviewedAt,
      reviewed_by: user.id,
    })
    .in('id', applicationIds)
    .select()

  if (error) throw error
  return data
}

/**
 * Get application status history (Admin)
 */
export const getApplicationStatusHistory = async (applicationId: string) => {
  const { data, error } = await supabase
    .from('status_history')
    .select(`
      *,
      changed_by_user:users(email)
    `)
    .eq('enrollment_application_id', applicationId)
    .order('changed_at', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Get enrollment statistics by status (Admin Dashboard)
 */
export const getEnrollmentStatusCounts = async () => {
  const { data, error } = await supabase
    .from('enrollment_applications')
    .select('status')

  if (error) throw error

  const counts: Record<string, number> = {
    in_progress: 0,
    submitted: 0,
    for_review: 0,
    requirements_incomplete: 0,
    for_revision: 0,
    approved: 0,
    officially_enrolled: 0,
    rejected: 0,
  }

  data?.forEach((app) => {
    if (app.status in counts) {
      counts[app.status]++
    }
  })

  return counts
}

/**
 * Import notification service for integration
 */
import { notifyEnrollmentStatusChange, notifyDocumentVerification } from './notificationService'

/**
 * Update enrollment status with notification
 */
export const updateEnrollmentStatusWithNotification = async (
  applicationId: string,
  status: EnrollmentStatus,
  remarks?: string
) => {
  // Update the status first
  const updatedApplication = await updateEnrollmentStatus(applicationId, status, remarks)
  
  // Send notification to student
  try {
    await notifyEnrollmentStatusChange(
      updatedApplication.student_id,
      applicationId,
      status,
      remarks
    )
  } catch (error) {
    console.error('Failed to send notification:', error)
    // Don't throw - notification failure shouldn't block the status update
  }
  
  return updatedApplication
}

/**
 * Verify document with notification
 */
export const verifyDocumentWithNotification = async (
  documentId: string,
  studentId: string,
  status: 'verified' | 'rejected' | 'needs_resubmission',
  feedback?: string
) => {
  // Verify the document first
  const verifiedDocument = await verifyDocument(documentId, status, feedback)
  
  // Send notification to student
  try {
    await notifyDocumentVerification(studentId, documentId, status, feedback)
  } catch (error) {
    console.error('Failed to send notification:', error)
    // Don't throw - notification failure shouldn't block the verification
  }
  
  return verifiedDocument
}
