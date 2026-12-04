import { supabase } from '../lib/supabase'
import { formatDate, formatFullName } from '../utils/format'

/**
 * Get enrollment statistics report
 */
export const getEnrollmentStatisticsReport = async (filters: {
  academicYearId?: string
  semesterId?: string
  programId?: string
}) => {
  let query = supabase
    .from('enrollment_applications')
    .select(`
      *,
      student:student_profiles(first_name, middle_name, last_name, student_number),
      program:programs(name, code),
      year_level:year_levels(name),
      academic_year:academic_years(year_start, year_end),
      semester:semesters(name)
    `)

  if (filters.academicYearId) {
    query = query.eq('academic_year_id', filters.academicYearId)
  }
  if (filters.semesterId) {
    query = query.eq('semester_id', filters.semesterId)
  }
  if (filters.programId) {
    query = query.eq('program_id', filters.programId)
  }

  const { data, error } = await query.order('created_at', { ascending: false })

  if (error) throw error
  return data
}

/**
 * Get student list report
 */
export const getStudentListReport = async (filters: {
  programId?: string
  yearLevelId?: string
  status?: string
}) => {
  let query = supabase
    .from('student_profiles')
    .select(`
      *,
      user:users!inner(email, is_active)
    `)

  if (filters.status) {
    if (filters.status === 'active') {
      query = query.eq('user.is_active', true)
    } else if (filters.status === 'inactive') {
      query = query.eq('user.is_active', false)
    }
  }

  const { data, error } = await query.order('last_name', { ascending: true })

  if (error) throw error

  // Filter by program and year level if needed (from latest enrollment)
  if (filters.programId || filters.yearLevelId) {
    const studentsWithEnrollment = await Promise.all(
      data.map(async (student) => {
        const { data: enrollment } = await supabase
          .from('enrollment_applications')
          .select('program_id, year_level_id, status')
          .eq('student_id', student.id)
          .eq('status', 'officially_enrolled')
          .order('created_at', { ascending: false })
          .limit(1)
          .single()

        return { ...student, latest_enrollment: enrollment }
      })
    )

    return studentsWithEnrollment.filter((student) => {
      if (filters.programId && student.latest_enrollment?.program_id !== filters.programId) {
        return false
      }
      if (filters.yearLevelId && student.latest_enrollment?.year_level_id !== filters.yearLevelId) {
        return false
      }
      return true
    })
  }

  return data
}

/**
 * Get program enrollment report
 */
export const getProgramEnrollmentReport = async (academicYearId?: string, semesterId?: string) => {
  let query = supabase
    .from('enrollment_applications')
    .select(`
      id,
      status,
      program:programs(id, name, code),
      academic_year:academic_years(year_start, year_end),
      semester:semesters(name)
    `)
    .eq('status', 'officially_enrolled')

  if (academicYearId) {
    query = query.eq('academic_year_id', academicYearId)
  }
  if (semesterId) {
    query = query.eq('semester_id', semesterId)
  }

  const { data, error } = await query

  if (error) throw error

  // Group by program
  const programStats = data.reduce((acc: any, enrollment: any) => {
    const programId = enrollment.program?.id
    if (!programId) return acc

    if (!acc[programId]) {
      acc[programId] = {
        program: enrollment.program,
        count: 0,
        academicYear: enrollment.academic_year
          ? `${enrollment.academic_year.year_start}-${enrollment.academic_year.year_end}`
          : 'N/A',
        semester: enrollment.semester?.name,
      }
    }
    acc[programId].count++
    return acc
  }, {})

  return Object.values(programStats)
}

/**
 * Get enrollment by status report
 */
export const getEnrollmentByStatusReport = async (academicYearId?: string, semesterId?: string) => {
  let query = supabase
    .from('enrollment_applications')
    .select(`
      id,
      status,
      academic_year:academic_years(year_start, year_end),
      semester:semesters(name)
    `)

  if (academicYearId) {
    query = query.eq('academic_year_id', academicYearId)
  }
  if (semesterId) {
    query = query.eq('semester_id', semesterId)
  }

  const { data, error } = await query

  if (error) throw error

  // Group by status
  const statusStats = data.reduce((acc: any, enrollment: any) => {
    const status = enrollment.status
    if (!acc[status]) {
      acc[status] = {
        status,
        count: 0,
        academicYear: enrollment.academic_year
          ? `${enrollment.academic_year.year_start}-${enrollment.academic_year.year_end}`
          : 'N/A',
        semester: enrollment.semester?.name,
      }
    }
    acc[status].count++
    return acc
  }, {})

  return Object.values(statusStats)
}

/**
 * Export data to CSV format
 */
export const exportToCSV = (data: any[], filename: string) => {
  if (data.length === 0) {
    throw new Error('No data to export')
  }

  // Get headers from first object
  const headers = Object.keys(data[0])
  
  // Create CSV content
  const csvContent = [
    headers.join(','),
    ...data.map(row =>
      headers.map(header => {
        const value = row[header]
        // Handle nested objects
        if (typeof value === 'object' && value !== null) {
          return JSON.stringify(value).replace(/,/g, ';')
        }
        // Escape commas and quotes
        const stringValue = String(value || '')
        return stringValue.includes(',') || stringValue.includes('"')
          ? `"${stringValue.replace(/"/g, '""')}"`
          : stringValue
      }).join(',')
    ),
  ].join('\n')

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  
  link.setAttribute('href', url)
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`)
  link.style.visibility = 'hidden'
  
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Format enrollment data for export
 */
export const formatEnrollmentDataForExport = (enrollments: any[]) => {
  return enrollments.map((enrollment) => ({
    'Reference Number': enrollment.reference_number || 'N/A',
    'Student Name': enrollment.student
      ? formatFullName(
          enrollment.student.first_name,
          enrollment.student.last_name,
          enrollment.student.middle_name
        )
      : 'N/A',
    'Student Number': enrollment.student?.student_number || 'N/A',
    'Program': enrollment.program?.name || 'N/A',
    'Year Level': enrollment.year_level?.name || 'N/A',
    'Academic Year': enrollment.academic_year
      ? `${enrollment.academic_year.year_start}-${enrollment.academic_year.year_end}`
      : 'N/A',
    'Semester': enrollment.semester?.name || 'N/A',
    'Status': enrollment.status,
    'Total Units': enrollment.total_units || 0,
    'Submission Date': enrollment.submitted_at ? formatDate(enrollment.submitted_at) : 'N/A',
    'Approval Date': enrollment.reviewed_at ? formatDate(enrollment.reviewed_at) : 'N/A',
  }))
}

/**
 * Format student data for export
 */
export const formatStudentDataForExport = (students: any[]) => {
  return students.map((student) => ({
    'Student Number': student.student_number || 'Not Assigned',
    'Last Name': student.last_name,
    'First Name': student.first_name,
    'Middle Name': student.middle_name || '',
    'Email': student.user?.email || 'N/A',
    'Phone': student.phone_number || 'N/A',
    'Date of Birth': student.date_of_birth ? formatDate(student.date_of_birth) : 'N/A',
    'Gender': student.gender || 'N/A',
    'Address': student.address || 'N/A',
    'City': student.city || 'N/A',
    'Province': student.province || 'N/A',
    'Status': student.user?.is_active ? 'Active' : 'Inactive',
    'Registration Date': formatDate(student.created_at),
  }))
}

/**
 * Print report (opens print dialog)
 */
export const printReport = (reportHtml: string, title: string) => {
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    throw new Error('Failed to open print window. Please allow popups.')
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          @media print {
            @page { margin: 1cm; }
            body { font-family: Arial, sans-serif; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f3f4f6; font-weight: bold; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { margin: 0; color: #1f2937; }
            .header p { margin: 5px 0; color: #6b7280; }
            .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #6b7280; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Colegio de Naujan</h1>
          <h2>${title}</h2>
          <p>Generated on ${formatDate(new Date().toISOString())}</p>
        </div>
        ${reportHtml}
        <div class="footer">
          <p>© ${new Date().getFullYear()} Colegio de Naujan - SMART ENROLL System</p>
        </div>
      </body>
    </html>
  `)
  
  printWindow.document.close()
  printWindow.focus()
  
  setTimeout(() => {
    printWindow.print()
    printWindow.close()
  }, 250)
}
