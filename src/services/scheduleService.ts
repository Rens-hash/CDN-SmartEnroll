import { supabase } from '../lib/supabase'
import { ClassSchedule, Subject, DayOfWeek } from '../types'

/**
 * Get available class schedules for a program, year level, and semester
 */
export const getAvailableSchedules = async (
  programId: string,
  yearLevelId: string,
  semesterId: string,
  academicYearId: string
) => {
  const { data, error } = await supabase
    .from('class_schedules')
    .select(`
      *,
      section:sections!inner(*),
      subject:subjects(*),
      instructor:instructors(*),
      classroom:classrooms(*)
    `)
    .eq('section.program_id', programId)
    .eq('section.year_level_id', yearLevelId)
    .eq('section.semester_id', semesterId)
    .eq('section.academic_year_id', academicYearId)
    .eq('section.is_active', true)

  if (error) throw error
  return data as ClassSchedule[]
}

/**
 * Add subject to enrollment
 */
export const addEnrollmentSubject = async (
  enrollmentApplicationId: string,
  classScheduleId: string
) => {
  const { data, error } = await supabase
    .from('enrollment_subjects')
    .insert({
      enrollment_application_id: enrollmentApplicationId,
      class_schedule_id: classScheduleId,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Remove subject from enrollment
 */
export const removeEnrollmentSubject = async (enrollmentSubjectId: string) => {
  const { error } = await supabase
    .from('enrollment_subjects')
    .delete()
    .eq('id', enrollmentSubjectId)

  if (error) throw error
}

/**
 * Get enrolled subjects for an enrollment application
 */
export const getEnrolledSubjects = async (enrollmentApplicationId: string) => {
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
 * Check if schedule conflicts with existing enrollments
 */
export const checkScheduleConflict = (
  newSchedule: ClassSchedule,
  existingSchedules: ClassSchedule[]
): { hasConflict: boolean; conflictingSchedule?: ClassSchedule } => {
  for (const existing of existingSchedules) {
    // Check if same day
    if (existing.day_of_week !== newSchedule.day_of_week) continue

    // Check if times overlap
    const newStart = parseTime(newSchedule.start_time)
    const newEnd = parseTime(newSchedule.end_time)
    const existingStart = parseTime(existing.start_time)
    const existingEnd = parseTime(existing.end_time)

    const hasOverlap =
      (newStart >= existingStart && newStart < existingEnd) ||
      (newEnd > existingStart && newEnd <= existingEnd) ||
      (newStart <= existingStart && newEnd >= existingEnd)

    if (hasOverlap) {
      return { hasConflict: true, conflictingSchedule: existing }
    }
  }

  return { hasConflict: false }
}

/**
 * Check if subject is already enrolled
 */
export const isSubjectAlreadyEnrolled = (
  subjectId: string,
  enrolledSchedules: ClassSchedule[]
): boolean => {
  return enrolledSchedules.some(schedule => schedule.subject_id === subjectId)
}

/**
 * Calculate total units from enrolled subjects
 */
export const calculateTotalUnits = (schedules: ClassSchedule[]): number => {
  return schedules.reduce((total, schedule) => {
    return total + (schedule.subject?.total_units || 0)
  }, 0)
}

/**
 * Check if section is full
 */
export const isSectionFull = (schedule: ClassSchedule): boolean => {
  if (!schedule.section) return false
  return schedule.enrolled_count >= schedule.section.max_students
}

/**
 * Update enrollment application total units
 */
export const updateEnrollmentUnits = async (
  enrollmentApplicationId: string,
  totalUnits: number
) => {
  const { error } = await supabase
    .from('enrollment_applications')
    .update({ total_units: totalUnits })
    .eq('id', enrollmentApplicationId)

  if (error) throw error
}

/**
 * Group schedules by subject
 */
export const groupSchedulesBySubject = (schedules: ClassSchedule[]) => {
  const grouped = new Map<string, ClassSchedule[]>()

  schedules.forEach(schedule => {
    if (!schedule.subject) return

    const subjectId = schedule.subject.id
    if (!grouped.has(subjectId)) {
      grouped.set(subjectId, [])
    }
    grouped.get(subjectId)!.push(schedule)
  })

  return grouped
}

/**
 * Parse time string (HH:MM:SS) to minutes since midnight
 */
const parseTime = (timeStr: string): number => {
  const [hours, minutes] = timeStr.split(':').map(Number)
  return hours * 60 + minutes
}

/**
 * Format time range
 */
export const formatTimeRange = (startTime: string, endTime: string): string => {
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':').slice(0, 2)
    const hour = parseInt(hours)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
    return `${displayHour}:${minutes} ${ampm}`
  }

  return `${formatTime(startTime)} - ${formatTime(endTime)}`
}

/**
 * Get schedule conflicts summary
 */
export const getScheduleConflictsSummary = (
  schedule: ClassSchedule,
  enrolledSchedules: ClassSchedule[]
): string[] => {
  const conflicts: string[] = []

  // Check for time conflicts
  const timeConflict = checkScheduleConflict(schedule, enrolledSchedules)
  if (timeConflict.hasConflict && timeConflict.conflictingSchedule) {
    const conflicting = timeConflict.conflictingSchedule
    conflicts.push(
      `Time conflict with ${conflicting.subject?.description} on ${conflicting.day_of_week}`
    )
  }

  // Check if subject already enrolled
  if (schedule.subject && isSubjectAlreadyEnrolled(schedule.subject.id, enrolledSchedules)) {
    conflicts.push('You are already enrolled in this subject')
  }

  // Check if section is full
  if (isSectionFull(schedule)) {
    conflicts.push('This section is full')
  }

  return conflicts
}
