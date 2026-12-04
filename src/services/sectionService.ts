import { supabase } from '../lib/supabase'

const sectionSelect = `
  *,
  program:programs(id, name, code, department_id),
  year_level:year_levels(name, level),
  semester:semesters(name),
  academic_year:academic_years(year_start, year_end),
  class_schedules(id)
`

const classScheduleSelect = `
  *,
  section:sections(
    name,
    program_id,
    semester_id,
    academic_year_id,
    is_active,
    max_students
  ),
  subject:subjects(code, description, total_units),
  instructor:instructors(first_name, last_name),
  classroom:classrooms(room_code, building, capacity)
`

/**
 * Get all sections with related data
 */
export const getAllSections = async () => {
  const { data, error } = await supabase
    .from('sections')
    .select(sectionSelect)
    .order('name', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Get sections by filters
 */
export const getSectionsByFilters = async (filters: {
  semesterId?: string
  programId?: string
  yearLevelId?: string
}) => {
  let query = supabase
    .from('sections')
    .select(sectionSelect)

  if (filters.semesterId) {
    query = query.eq('semester_id', filters.semesterId)
  }
  if (filters.programId) {
    query = query.eq('program_id', filters.programId)
  }
  if (filters.yearLevelId) {
    query = query.eq('year_level_id', filters.yearLevelId)
  }

  const { data, error } = await query.order('name', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Create section
 */
export const createSection = async (section: {
  name: string
  semester_id: string
  program_id: string
  year_level_id: string
  academic_year_id: string
  max_students: number
  is_active: boolean
}) => {
  const { data, error } = await supabase
    .from('sections')
    .insert(section)
    .select(sectionSelect)
    .single()

  if (error) throw error
  return data
}

/**
 * Update section
 */
export const updateSection = async (id: string, updates: any) => {
  const { data, error } = await supabase
    .from('sections')
    .update(updates)
    .eq('id', id)
    .select(sectionSelect)
    .single()

  if (error) throw error
  return data
}

/**
 * Delete section
 */
export const deleteSection = async (id: string) => {
  const { error } = await supabase
    .from('sections')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Toggle section active status
 */
export const toggleSectionStatus = async (id: string, isActive: boolean) => {
  const { data, error } = await supabase
    .from('sections')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Get all class schedules
 */
export const getAllClassSchedules = async () => {
  const { data, error } = await supabase
    .from('class_schedules')
    .select(classScheduleSelect)
    .order('day_of_week', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Get schedules by section
 */
export const getSchedulesBySection = async (sectionId: string) => {
  const { data, error } = await supabase
    .from('class_schedules')
    .select(classScheduleSelect)
    .eq('section_id', sectionId)
    .order('day_of_week', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Create class schedule
 */
export const createClassSchedule = async (schedule: {
  section_id: string
  subject_id: string
  instructor_id: string | null
  classroom_id: string | null
  day_of_week: string
  start_time: string
  end_time: string
}) => {
  const { data, error } = await supabase
    .from('class_schedules')
    .insert({
      ...schedule,
      instructor_id: schedule.instructor_id || null,
      classroom_id: schedule.classroom_id || null,
    })
    .select(classScheduleSelect)
    .single()

  if (error) throw error
  return data
}

/**
 * Update class schedule
 */
export const updateClassSchedule = async (id: string, updates: any) => {
  const scheduleUpdates = { ...updates }
  if ('instructor_id' in scheduleUpdates) {
    scheduleUpdates.instructor_id = scheduleUpdates.instructor_id || null
  }
  if ('classroom_id' in scheduleUpdates) {
    scheduleUpdates.classroom_id = scheduleUpdates.classroom_id || null
  }

  const { data, error } = await supabase
    .from('class_schedules')
    .update(scheduleUpdates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Delete class schedule
 */
export const deleteClassSchedule = async (id: string) => {
  const { error } = await supabase
    .from('class_schedules')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Check for schedule conflicts (room, instructor, or time conflicts)
 */
export const checkScheduleConflicts = async (
  sectionId: string,
  instructorId: string | null,
  classroomId: string | null,
  dayOfWeek: string,
  startTime: string,
  endTime: string,
  excludeScheduleId?: string
) => {
  // Get the section details to check instructor and classroom
  const { data: section, error: sectionError } = await supabase
    .from('sections')
    .select('semester_id, academic_year_id')
    .eq('id', sectionId)
    .single()

  if (sectionError) throw sectionError

  // Get all schedules for the same day
  let query = supabase
    .from('class_schedules')
    .select(`
      *,
      section:sections!inner(name, semester_id, academic_year_id),
      subject:subjects(code, description)
    `)
    .eq('day_of_week', dayOfWeek)
    .eq('section.semester_id', section.semester_id)
    .eq('section.academic_year_id', section.academic_year_id)

  // Exclude specific schedule if updating
  if (excludeScheduleId) {
    query = query.neq('id', excludeScheduleId)
  }

  const { data: schedules, error } = await query

  if (error) throw error

  const conflicts = {
    roomConflicts: [] as any[],
    instructorConflicts: [] as any[],
    timeConflicts: [] as any[],
  }

  // Convert times to minutes for comparison
  const newStartMinutes = timeToMinutes(startTime)
  const newEndMinutes = timeToMinutes(endTime)

  schedules?.forEach((schedule: any) => {
    const existingStartMinutes = timeToMinutes(schedule.start_time)
    const existingEndMinutes = timeToMinutes(schedule.end_time)

    // Check if times overlap
    const timesOverlap =
      newStartMinutes < existingEndMinutes && existingStartMinutes < newEndMinutes

    if (timesOverlap) {
      // Check room conflict
      if (classroomId && schedule.classroom_id === classroomId) {
        conflicts.roomConflicts.push({
          schedule,
          reason: 'Room already occupied during this time',
        })
      }

      // Check instructor conflict
      if (instructorId && schedule.instructor_id === instructorId) {
        conflicts.instructorConflicts.push({
          schedule,
          reason: 'Instructor already teaching during this time',
        })
      }
    }
  })

  return conflicts
}

/**
 * Get instructor schedule
 */
export const getInstructorSchedule = async (instructorId: string, semesterId: string) => {
  const { data, error } = await supabase
    .from('class_schedules')
    .select(`
      *,
      section:sections!inner(name, semester_id, academic_year_id),
      subject:subjects(code, description),
      classroom:classrooms(room_code, building)
    `)
    .eq('instructor_id', instructorId)
    .eq('section.semester_id', semesterId)
    .order('day_of_week', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Get classroom schedule
 */
export const getClassroomSchedule = async (classroomId: string, semesterId: string) => {
  const { data, error } = await supabase
    .from('class_schedules')
    .select(`
      *,
      section:sections!inner(name, semester_id, academic_year_id),
      subject:subjects(code, description),
      instructor:instructors(first_name, last_name)
    `)
    .eq('classroom_id', classroomId)
    .eq('section.semester_id', semesterId)
    .order('day_of_week', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Get all instructors
 */
export const getAllInstructors = async () => {
  const { data, error } = await supabase
    .from('instructors')
    .select('*')
    .order('last_name', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Get all classrooms
 */
export const getAllClassrooms = async () => {
  const { data, error } = await supabase
    .from('classrooms')
    .select('*')
    .order('building', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Helper: Convert time string to minutes since midnight
 */
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}
