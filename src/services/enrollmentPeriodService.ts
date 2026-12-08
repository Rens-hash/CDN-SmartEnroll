import { supabase } from '../lib/supabase'
import { AcademicYear, StudentClassification } from '../types'

const enrollmentPeriodSelect = `
  *,
  academic_year:academic_years(year_start, year_end, is_active),
  semester:semesters(name, code)
`

export interface EnrollmentPeriodInput {
  academic_year_id: string
  semester_id: string
  opening_date: string
  closing_date: string
  allowed_classifications: StudentClassification[]
  is_open: boolean
}

/**
 * Get all enrollment periods
 */
export const getAllEnrollmentPeriods = async () => {
  const { data, error } = await supabase
    .from('enrollment_periods')
    .select(enrollmentPeriodSelect)
    .order('opening_date', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Get active enrollment period
 */
export const getActiveEnrollmentPeriod = async () => {
  const { data, error } = await supabase
    .from('enrollment_periods')
    .select(enrollmentPeriodSelect)
    .eq('is_open', true)
    .single()

  if (error && error.code !== 'PGRST116') throw error
  return data
}

/**
 * Create enrollment period
 */
export const createEnrollmentPeriod = async (period: EnrollmentPeriodInput) => {
  const { data, error } = await supabase
    .from('enrollment_periods')
    .insert(period)
    .select(enrollmentPeriodSelect)
    .single()

  if (error) throw error
  return data
}

/**
 * Update enrollment period
 */
export const updateEnrollmentPeriod = async (
  id: string,
  updates: Partial<EnrollmentPeriodInput>
) => {
  const { data, error } = await supabase
    .from('enrollment_periods')
    .update(updates)
    .eq('id', id)
    .select(enrollmentPeriodSelect)
    .single()

  if (error) throw error
  return data
}

/**
 * Delete enrollment period
 */
export const deleteEnrollmentPeriod = async (id: string) => {
  const { error } = await supabase
    .from('enrollment_periods')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Activate enrollment period (deactivates others)
 */
export const activateEnrollmentPeriod = async (id: string) => {
  // First, deactivate all periods
  const { error: deactivateError } = await supabase
    .from('enrollment_periods')
    .update({ is_open: false })
    .neq('id', '00000000-0000-0000-0000-000000000000')

  if (deactivateError) throw deactivateError

  // Then activate the selected period
  const { data, error } = await supabase
    .from('enrollment_periods')
    .update({ is_open: true })
    .eq('id', id)
    .select(enrollmentPeriodSelect)
    .single()

  if (error) throw error
  return data
}

/**
 * Deactivate enrollment period
 */
export const deactivateEnrollmentPeriod = async (id: string) => {
  const { data, error } = await supabase
    .from('enrollment_periods')
    .update({ is_open: false })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Get all academic years
 */
export const getAllAcademicYears = async () => {
  const { data, error } = await supabase
    .from('academic_years')
    .select('*')
    .order('year_start', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Create academic year
 */
export const createAcademicYear = async (
  year: Pick<AcademicYear, 'year_start' | 'year_end' | 'is_active'>
) => {
  if (year.is_active) {
    await deactivateOtherAcademicYears()
  }

  const { data, error } = await supabase
    .from('academic_years')
    .insert(year)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Update academic year
 */
export const updateAcademicYear = async (
  id: string,
  updates: Partial<Pick<AcademicYear, 'year_start' | 'year_end' | 'is_active'>>
) => {
  if (updates.is_active) {
    await deactivateOtherAcademicYears(id)
  }

  const { data, error } = await supabase
    .from('academic_years')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Delete academic year
 */
export const deleteAcademicYear = async (id: string) => {
  const { error } = await supabase
    .from('academic_years')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Toggle academic year active status
 */
export const toggleAcademicYearStatus = async (id: string, isActive: boolean) => {
  return updateAcademicYear(id, { is_active: isActive })
}

const deactivateOtherAcademicYears = async (exceptId?: string) => {
  let query = supabase
    .from('academic_years')
    .update({ is_active: false })
    .eq('is_active', true)

  if (exceptId) query = query.neq('id', exceptId)

  const { error } = await query
  if (error) throw error
}

/**
 * Check if dates overlap with existing periods
 */
export const checkPeriodOverlap = async (
  startDate: string,
  endDate: string,
  excludePeriodId?: string
) => {
  let query = supabase
    .from('enrollment_periods')
    .select('*')
    .lt('opening_date', endDate)
    .gt('closing_date', startDate)

  if (excludePeriodId) {
    query = query.neq('id', excludePeriodId)
  }

  const { data, error } = await query

  if (error) throw error
  return data && data.length > 0
}
