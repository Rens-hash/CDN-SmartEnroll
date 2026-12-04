import { supabase } from '../lib/supabase'

/**
 * Get dashboard statistics for admin
 */
export const getAdminDashboardStats = async () => {
  try {
    // Get total students
    const { count: totalStudents, error: studentsError } = await supabase
      .from('student_profiles')
      .select('id', { count: 'exact', head: true })
    if (studentsError) throw studentsError

    // Get enrollment applications by status
    const { data: enrollmentsByStatus, error: enrollmentsError } = await supabase
      .from('enrollment_applications')
      .select('status')
    if (enrollmentsError) throw enrollmentsError

    // Count by status
    const statusCounts = {
      in_progress: 0,
      submitted: 0,
      under_review: 0,
      requirements_incomplete: 0,
      for_revision: 0,
      approved: 0,
      officially_enrolled: 0,
      rejected: 0,
    }

    enrollmentsByStatus?.forEach((app) => {
      if (app.status in statusCounts) {
        statusCounts[app.status as keyof typeof statusCounts]++
      }
    })

    // Get pending document verifications
    const { count: pendingDocuments, error: documentsError } = await supabase
      .from('student_documents')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending_verification')
    if (documentsError) throw documentsError

    // Get total programs
    const { count: totalPrograms, error: programsError } = await supabase
      .from('programs')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)
    if (programsError) throw programsError

    // Get active enrollment period
    const { data: activeEnrollmentPeriod, error: periodError } = await supabase
      .from('enrollment_periods')
      .select(`
        *,
        academic_year:academic_years(year_start, year_end),
        semester:semesters(name)
      `)
      .eq('is_open', true)
      .maybeSingle()
    if (periodError) throw periodError

    return {
      totalStudents: totalStudents || 0,
      totalApplications: enrollmentsByStatus?.length || 0,
      pendingDocuments: pendingDocuments || 0,
      totalPrograms: totalPrograms || 0,
      statusCounts,
      activeEnrollmentPeriod,
    }
  } catch (error: any) {
    console.error('Error fetching admin dashboard stats:', error)
    throw error
  }
}

/**
 * Get enrollment trends (applications per day for last 30 days)
 */
export const getEnrollmentTrends = async (days: number = 30) => {
  try {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const { data, error } = await supabase
      .from('enrollment_applications')
      .select('created_at, status')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: true })

    if (error) throw error

    // Group by date
    const trendMap = new Map<string, number>()
    data?.forEach((app) => {
      const date = new Date(app.created_at).toISOString().split('T')[0]
      trendMap.set(date, (trendMap.get(date) || 0) + 1)
    })

    // Convert to array
    const trends = Array.from(trendMap.entries()).map(([date, count]) => ({
      date,
      count,
    }))

    return trends
  } catch (error: any) {
    console.error('Error fetching enrollment trends:', error)
    throw error
  }
}

/**
 * Get program enrollment distribution
 */
export const getProgramEnrollmentDistribution = async () => {
  try {
    const { data, error } = await supabase
      .from('enrollment_applications')
      .select(`
        program_id,
        program:programs(name, code)
      `)
      .in('status', ['submitted', 'approved', 'officially_enrolled'])

    if (error) throw error

    // Count by program
    const programMap = new Map<string, { name: string; code: string; count: number }>()
    
    data?.forEach((app) => {
      const program = Array.isArray(app.program) ? app.program[0] : app.program
      if (program) {
        const key = app.program_id
        const existing = programMap.get(key)
        if (existing) {
          existing.count++
        } else {
          programMap.set(key, {
            name: program.name,
            code: program.code,
            count: 1,
          })
        }
      }
    })

    // Convert to array and sort by count
    const distribution = Array.from(programMap.values()).sort((a, b) => b.count - a.count)

    return distribution
  } catch (error: any) {
    console.error('Error fetching program distribution:', error)
    throw error
  }
}

/**
 * Get recent enrollment applications
 */
export const getRecentEnrollments = async (limit: number = 10) => {
  try {
    const { data, error } = await supabase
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
        semester:semesters(name),
        year_level:year_levels(name)
      `)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    return data
  } catch (error: any) {
    console.error('Error fetching recent enrollments:', error)
    throw error
  }
}

/**
 * Get documents pending verification
 */
export const getPendingDocuments = async (limit: number = 10) => {
  try {
    const { data, error } = await supabase
      .from('student_documents')
      .select(`
        *,
        student:student_profiles(
          first_name,
          middle_name,
          last_name,
          email,
          student_number
        ),
        requirement:requirement_definitions(name, description)
      `)
      .eq('status', 'pending_verification')
      .order('submitted_at', { ascending: true })
      .limit(limit)

    if (error) throw error
    return data
  } catch (error: any) {
    console.error('Error fetching pending documents:', error)
    throw error
  }
}

/**
 * Get year level distribution
 */
export const getYearLevelDistribution = async () => {
  try {
    const { data, error } = await supabase
      .from('enrollment_applications')
      .select(`
        year_level_id,
        year_level:year_levels(name, level)
      `)
      .in('status', ['submitted', 'approved', 'officially_enrolled'])

    if (error) throw error

    // Count by year level
    const yearLevelMap = new Map<string, { name: string; level: number; count: number }>()
    
    data?.forEach((app) => {
      const yearLevel = Array.isArray(app.year_level)
        ? app.year_level[0]
        : app.year_level
      if (yearLevel) {
        const key = app.year_level_id
        const existing = yearLevelMap.get(key)
        if (existing) {
          existing.count++
        } else {
          yearLevelMap.set(key, {
            name: yearLevel.name,
            level: yearLevel.level,
            count: 1,
          })
        }
      }
    })

    // Convert to array and sort by level
    const distribution = Array.from(yearLevelMap.values()).sort((a, b) => a.level - b.level)

    return distribution
  } catch (error: any) {
    console.error('Error fetching year level distribution:', error)
    throw error
  }
}

/**
 * Get student classification distribution
 */
export const getClassificationDistribution = async () => {
  try {
    const { data, error } = await supabase
      .from('enrollment_applications')
      .select('student_classification')
      .in('status', ['submitted', 'approved', 'officially_enrolled'])

    if (error) throw error

    // Count by classification
    const classificationMap = new Map<string, number>()
    
    data?.forEach((app) => {
      const classification = app.student_classification
      classificationMap.set(classification, (classificationMap.get(classification) || 0) + 1)
    })

    // Convert to array
    const distribution = Array.from(classificationMap.entries()).map(([name, count]) => ({
      name: name.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
      count,
    }))

    return distribution
  } catch (error: any) {
    console.error('Error fetching classification distribution:', error)
    throw error
  }
}
