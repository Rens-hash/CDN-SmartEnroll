import { supabase } from '../lib/supabase'
import { StudentDocument, RequirementDefinition } from '../types'

/**
 * Upload document file to Supabase Storage
 */
export const uploadDocumentFile = async (
  file: File,
  studentId: string,
  requirementId: string
): Promise<string> => {
  const fileExt = file.name.split('.').pop()
  const fileName = `${studentId}/${requirementId}/${Date.now()}.${fileExt}`
  
  const { data, error } = await supabase.storage
    .from('student-documents')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false
    })

  if (error) throw error
  return data.path
}

/**
 * Get a temporary URL for a private uploaded document
 */
export const getDocumentUrl = async (filePath: string): Promise<string> => {
  const { data, error } = await supabase.storage
    .from('student-documents')
    .createSignedUrl(filePath, 300)
  
  if (error) throw error
  return data.signedUrl
}

/**
 * Create student document record
 */
export const createStudentDocument = async (
  studentId: string,
  enrollmentApplicationId: string,
  requirementDefinitionId: string,
  file: File,
  filePath: string
) => {
  const { data, error } = await supabase
    .from('student_documents')
    .insert({
      student_id: studentId,
      enrollment_application_id: enrollmentApplicationId,
      requirement_definition_id: requirementDefinitionId,
      file_name: file.name,
      file_path: filePath,
      file_size: file.size,
      file_type: file.type,
      status: 'pending_verification',
    })
    .select()
    .single()

  if (error) throw error
  return data as StudentDocument
}

/**
 * Update student document
 */
export const updateStudentDocument = async (
  documentId: string,
  updates: Partial<StudentDocument>
) => {
  const { data, error } = await supabase
    .from('student_documents')
    .update(updates)
    .eq('id', documentId)
    .select()
    .single()

  if (error) throw error
  return data as StudentDocument
}

/**
 * Delete student document
 */
export const deleteStudentDocument = async (documentId: string, filePath: string) => {
  // Delete file from storage
  const { error: storageError } = await supabase.storage
    .from('student-documents')
    .remove([filePath])

  if (storageError) console.error('Error deleting file from storage:', storageError)

  // Delete record from database
  const { error } = await supabase
    .from('student_documents')
    .delete()
    .eq('id', documentId)

  if (error) throw error
}

/**
 * Get student documents for an enrollment application
 */
export const getStudentDocumentsForApplication = async (
  studentId: string,
  enrollmentApplicationId: string
) => {
  const { data, error } = await supabase
    .from('student_documents')
    .select(`
      *,
      requirement_definition:requirement_definitions(*)
    `)
    .eq('student_id', studentId)
    .eq('enrollment_application_id', enrollmentApplicationId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data as StudentDocument[]
}

/**
 * Get required documents for student based on classification
 */
export const getRequiredDocumentsForStudent = async (
  studentClassification: string,
  _programId?: string,
  _yearLevelId?: string
) => {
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

  const { data, error } = await query.order('name')

  if (error) throw error
  return data as RequirementDefinition[]
}

/**
 * Check if document already uploaded for a requirement
 */
export const getExistingDocument = async (
  enrollmentApplicationId: string,
  requirementDefinitionId: string
): Promise<StudentDocument | null> => {
  const { data, error } = await supabase
    .from('student_documents')
    .select('*')
    .eq('enrollment_application_id', enrollmentApplicationId)
    .eq('requirement_definition_id', requirementDefinitionId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return data as StudentDocument | null
}

/**
 * Verify if all required documents are submitted and verified
 */
export const checkRequirementsComplete = async (
  studentClassification: string,
  enrollmentApplicationId: string,
  programId?: string,
  yearLevelId?: string
): Promise<{ total: number; submitted: number; verified: number; complete: boolean }> => {
  // Get required documents
  const requiredDocs = await getRequiredDocumentsForStudent(
    studentClassification,
    programId,
    yearLevelId
  )

  // Get submitted documents
  const { data: submittedDocs, error } = await supabase
    .from('student_documents')
    .select('id, status')
    .eq('enrollment_application_id', enrollmentApplicationId)

  if (error) throw error

  const verifiedCount = submittedDocs?.filter(doc => doc.status === 'verified').length || 0

  return {
    total: requiredDocs.length,
    submitted: submittedDocs?.length || 0,
    verified: verifiedCount,
    complete: verifiedCount === requiredDocs.length && requiredDocs.length > 0,
  }
}

/**
 * Validate file before upload
 */
export const validateFile = (
  file: File,
  requirement: RequirementDefinition
): { valid: boolean; error?: string } => {
  // Check file size
  const maxSizeBytes = requirement.max_file_size_mb * 1024 * 1024
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `File size exceeds ${requirement.max_file_size_mb}MB limit`,
    }
  }

  // Check file type
  const fileExt = file.name.split('.').pop()?.toLowerCase()
  if (!fileExt || !requirement.accepted_formats.includes(fileExt)) {
    return {
      valid: false,
      error: `File type not accepted. Allowed: ${requirement.accepted_formats.join(', ')}`,
    }
  }

  return { valid: true }
}
