import { supabase } from '../lib/supabase'
import { Program, YearLevel, Semester, AcademicYear, Department } from '../types'

/**
 * Get all active programs
 */
export const getActivePrograms = async () => {
  const { data, error } = await supabase
    .from('programs')
    .select(`
      *,
      department:departments(*)
    `)
    .eq('is_active', true)
    .order('name')

  if (error) throw error
  return data as Program[]
}

/**
 * Get programs by department
 */
export const getProgramsByDepartment = async (departmentId: string) => {
  const { data, error } = await supabase
    .from('programs')
    .select('*')
    .eq('department_id', departmentId)
    .eq('is_active', true)
    .order('name')

  if (error) throw error
  return data as Program[]
}

/**
 * Get all departments
 */
export const getDepartments = async () => {
  const { data, error } = await supabase
    .from('departments')
    .select('*')
    .eq('is_active', true)
    .order('name')

  if (error) throw error
  return data as Department[]
}

/**
 * Get all year levels
 */
export const getYearLevels = async () => {
  const { data, error } = await supabase
    .from('year_levels')
    .select('*')
    .order('level')

  if (error) throw error
  return data as YearLevel[]
}

/**
 * Get all semesters
 */
export const getSemesters = async () => {
  const { data, error } = await supabase
    .from('semesters')
    .select('*')

  if (error) throw error
  return data as Semester[]
}

/**
 * Get all academic years
 */
export const getAcademicYears = async () => {
  const { data, error } = await supabase
    .from('academic_years')
    .select('*')
    .order('year_start', { ascending: false })

  if (error) throw error
  return data as AcademicYear[]
}

/**
 * Get active academic year
 */
export const getActiveAcademicYear = async () => {
  const { data, error } = await supabase
    .from('academic_years')
    .select('*')
    .eq('is_active', true)
    .maybeSingle()

  if (error) throw error
  return data as AcademicYear | null
}

/**
 * Get program by ID
 */
export const getProgramById = async (programId: string) => {
  const { data, error } = await supabase
    .from('programs')
    .select(`
      *,
      department:departments(*)
    `)
    .eq('id', programId)
    .single()

  if (error) throw error
  return data as Program
}

/**
 * Get all departments
 */
export const getAllDepartments = async () => {
  const { data, error } = await supabase
    .from('departments')
    .select('*')
    .order('name', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Create department
 */
export const createDepartment = async (department: {
  code: string
  name: string
  description?: string
}) => {
  const { data, error } = await supabase
    .from('departments')
    .insert(department)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Update department
 */
export const updateDepartment = async (id: string, updates: any) => {
  const { data, error } = await supabase
    .from('departments')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Delete department
 */
export const deleteDepartment = async (id: string) => {
  const { error } = await supabase
    .from('departments')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Create program
 */
export const createProgram = async (program: {
  code: string
  name: string
  description?: string
  department_id: string
  duration_years: number
  is_active: boolean
}) => {
  const { data, error } = await supabase
    .from('programs')
    .insert(program)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Update program
 */
export const updateProgram = async (id: string, updates: any) => {
  const { data, error } = await supabase
    .from('programs')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Delete program
 */
export const deleteProgram = async (id: string) => {
  const { error } = await supabase
    .from('programs')
    .delete()
    .eq('id', id)

  if (error) throw error
}

/**
 * Toggle program active status
 */
export const toggleProgramStatus = async (id: string, isActive: boolean) => {
  const { data, error } = await supabase
    .from('programs')
    .update({ is_active: isActive })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Get all programs with department info
 */
export const getAllProgramsWithDepartments = async () => {
  const { data, error } = await supabase
    .from('programs')
    .select(`
      *,
      department:departments(*)
    `)
    .order('name', { ascending: true })

  if (error) throw error
  return data
}
