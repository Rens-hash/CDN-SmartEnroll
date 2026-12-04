import { supabase } from '../lib/supabase'

/**
 * Get all subjects
 */
export const getAllSubjects = async () => {
  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .order('code', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Get subject-to-program links through curricula.
 */
export const getSubjectProgramLinks = async (): Promise<
  Array<{ subjectId: string; programId: string }>
> => {
  const [curriculaResult, schedulesResult] = await Promise.all([
    supabase
      .from('curricula')
      .select(`
        program_id,
        curriculum_subjects(subject_id)
      `),
    supabase
      .from('class_schedules')
      .select(`
        subject_id,
        section:sections!inner(program_id)
      `),
  ])

  if (curriculaResult.error) throw curriculaResult.error
  if (schedulesResult.error) throw schedulesResult.error

  const curriculumLinks = (curriculaResult.data || []).flatMap((curriculum: any) => {
    if (!curriculum.program_id) return []

    return (curriculum.curriculum_subjects || []).map((link: any) => ({
      subjectId: link.subject_id,
      programId: curriculum.program_id,
    }))
  })

  const scheduleLinks = (schedulesResult.data || [])
    .filter((schedule: any) => schedule.section?.program_id)
    .map((schedule: any) => ({
      subjectId: schedule.subject_id,
      programId: schedule.section.program_id,
    }))

  return [...curriculumLinks, ...scheduleLinks]
}

/**
 * Create subject
 */
export const createSubject = async (subject: {
  code: string
  description: string
  lecture_units: number
  lab_units: number
  is_active: boolean
}) => {
  const { data, error } = await supabase
    .from('subjects')
    .insert(subject)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Update subject
 */
export const updateSubject = async (id: string, updates: any) => {
  const { data, error } = await supabase
    .from('subjects')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Delete subject
 */
export const deleteSubject = async (id: string) => {
  const { error } = await supabase
    .from('subjects')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Toggle subject active status
 */
export const toggleSubjectStatus = async (id: string, isActive: boolean) => {
  const { data, error } = await supabase
    .from('subjects')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}
