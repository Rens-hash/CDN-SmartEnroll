import { supabase } from '../lib/supabase'
import { formatDate, formatFullName, formatStudentClassification } from '../utils/format'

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
    'Student ID': enrollment.student?.student_number || 'N/A',
    'Classification': enrollment.student_classification
      ? formatStudentClassification(enrollment.student_classification)
      : 'Not recorded',
    'Academic Standing': enrollment.academic_standing || 'Not recorded',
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
    'Student ID': student.student_number || 'Not Assigned',
    'Student Classification': student.student_classification
      ? formatStudentClassification(student.student_classification)
      : 'Not recorded',
    'Last Name': student.last_name,
    'First Name': student.first_name,
    'Middle Name': student.middle_name || '',
    'Email': student.user?.email || 'N/A',
    'Phone': student.contact_number || 'N/A',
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
            .student-form { font-size: 10px; table-layout: fixed; }
            .student-form th, .student-form td { padding: 6px; vertical-align: top; }
            .student-form th { width: 18%; }
            .student-form .section-title { text-align: left; background: #e5e7eb; }
            .print-note { margin-top: 8px; color: #6b7280; font-size: 9px; }
            .declaration { margin-top: 16px; font-size: 10px; }
            .signature-row { display: flex; justify-content: space-between; gap: 32px; margin-top: 36px; }
            .signature-line { width: 46%; border-top: 1px solid #111827; padding-top: 6px; text-align: center; }
            tr { break-inside: avoid; page-break-inside: avoid; }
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

type PrintableStudentProfile = {
  first_name?: string | null
  middle_name?: string | null
  last_name?: string | null
  student_number?: string | null
  date_of_birth?: string | null
  gender?: string | null
  civil_status?: string | null
  nationality?: string | null
  contact_number?: string | null
  email?: string | null
  address?: string | null
  city?: string | null
  province?: string | null
  postal_code?: string | null
  users?: { email?: string | null } | null
}

type PrintableEnrollment = {
  reference_number?: string | null
  status?: string | null
  student_classification?: string | null
  academic_standing?: string | null
  program?: { name?: string | null; code?: string | null } | null
  year_level?: { name?: string | null } | null
  semester?: { name?: string | null } | null
  academic_year?: { year_start?: number | null; year_end?: number | null } | null
  parent_guardian_name?: string | null
  parent_guardian_relationship?: string | null
  parent_guardian_contact?: string | null
  parent_guardian_address?: string | null
  previous_school?: string | null
  previous_school_name?: string | null
  last_year_level?: string | null
  previous_academic_year?: string | null
  elementary_intermediate_school?: string | null
  elementary_intermediate_address?: string | null
  elementary_intermediate_inclusive_years?: string | null
  junior_high_school?: string | null
  junior_high_address?: string | null
  junior_high_inclusive_years?: string | null
  senior_high_school?: string | null
  senior_high_address?: string | null
  senior_high_inclusive_years?: string | null
}

type StudentPrintCopy = 'Student Copy' | 'Registrar Copy'

const escapePrintValue = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })

export const printStudentInformationForm = (
  student: PrintableStudentProfile,
  enrollment: PrintableEnrollment | null | undefined,
  copy: StudentPrintCopy
) => {
  const fullName = [
    student.first_name,
    student.middle_name,
    student.last_name,
  ].filter(Boolean).join(' ')
  const presentAddress = [
    student.address,
    student.city,
    student.province,
    student.postal_code,
  ].filter(Boolean).join(', ')
  const academicYear = enrollment?.academic_year
    ? `${enrollment.academic_year.year_start ?? ''}-${enrollment.academic_year.year_end ?? ''}`
    : ''
  const program = [
    enrollment?.program?.name,
    enrollment?.program?.code ? `(${enrollment.program.code})` : '',
  ].filter(Boolean).join(' ')
  const previousSchool = enrollment?.previous_school_name || enrollment?.previous_school
  const previousStudyPeriod = [
    enrollment?.last_year_level,
    enrollment?.previous_academic_year,
  ].filter(Boolean).join(' / ')
  const email = student.email || student.users?.email
  const phone = student.contact_number

  const field = (label: string, value: string | number | null | undefined, colSpan = 1) => {
    const text = value === null || value === undefined ? '' : String(value).trim()
    return `<th>${label}</th><td colspan="${colSpan}">${text ? escapePrintValue(text) : '&nbsp;'}</td>`
  }
  const section = (title: string) =>
    `<tr><th colspan="4" class="section-title">${title}</th></tr>`

  const reportHtml = `
    <table class="student-form">
      <tbody>
        ${section('Student and Academic Information')}
        <tr>${field('Name', fullName, 3)}</tr>
        <tr>${field('Student No.', student.student_number)}${field('Sex', student.gender)}</tr>
        <tr>${field('Course / Program', program, 3)}</tr>
        <tr>${field('Year Level', enrollment?.year_level?.name)}${field('Semester', enrollment?.semester?.name)}</tr>
        <tr>${field('Classification', enrollment?.student_classification ? formatStudentClassification(enrollment.student_classification) : '')}${field('Academic Standing', enrollment?.academic_standing)}</tr>
        <tr>${field('Major', '', 3)}</tr>
        <tr>${field('Academic Year', academicYear)}${field('Reference No.', enrollment?.reference_number)}</tr>
        <tr>${field('Status', enrollment?.status, 3)}</tr>

        ${section('Personal Information')}
        <tr>${field('Present Address', presentAddress, 3)}</tr>
        <tr>${field('Permanent Address', '', 3)}</tr>
        <tr>${field('Nationality', student.nationality)}${field('Religion', '')}</tr>
        <tr>${field('Civil Status', student.civil_status)}${field('Mobile No.', phone)}</tr>
        <tr>${field('Date of Birth', student.date_of_birth ? formatDate(student.date_of_birth) : '')}${field('Email', email)}</tr>
        <tr>${field('Place of Birth', '', 3)}</tr>
        <tr>${field('Parents', '', 3)}</tr>
        <tr>${field('Parent/Guardian on record', enrollment?.parent_guardian_name, 3)}</tr>
        <tr>${field('Relationship', enrollment?.parent_guardian_relationship)}${field('Guardian Mobile No.', enrollment?.parent_guardian_contact)}</tr>
        <tr>${field('Parent/Guardian Address', enrollment?.parent_guardian_address, 3)}</tr>
        <tr>${field('Indigenous Group (if yes, specify)', '', 3)}</tr>
        <tr>${field('Pantawid Pamilyang Pilipino Program member?', '', 3)}</tr>

        ${section('Educational Background')}
        <tr>${field('Elementary School - Primary', '')}${field('Inclusive Years', '')}</tr>
        <tr>${field('Elementary School - Intermediate', enrollment?.elementary_intermediate_school)}${field('Inclusive Years', enrollment?.elementary_intermediate_inclusive_years)}</tr>
        <tr>${field('Elementary School Address', enrollment?.elementary_intermediate_address, 3)}</tr>
        <tr>${field('Junior High School Where Graduated', enrollment?.junior_high_school)}${field('Inclusive Years', enrollment?.junior_high_inclusive_years)}</tr>
        <tr>${field('Junior High School Address', enrollment?.junior_high_address, 3)}</tr>
        <tr>${field('Senior High School Where Graduated', enrollment?.senior_high_school)}${field('Inclusive Years', enrollment?.senior_high_inclusive_years)}</tr>
        <tr>${field('Senior High School Address', enrollment?.senior_high_address, 3)}</tr>
        <tr>${field('College Last Attended', '')}${field('Inclusive Years', '')}</tr>
        <tr>${field('Previous School / Institution on file', previousSchool, 3)}</tr>
        <tr>${field('Last Year Level / Study Period on file', previousStudyPeriod, 3)}</tr>
        <tr>${field('Remarks / Honor', '', 3)}</tr>
      </tbody>
    </table>
    <p class="print-note">Fields not currently recorded in SMART ENROLL are left blank for completion by hand.</p>
    <div class="declaration">
      <strong>Student Declaration:</strong> I certify that the information on this form is accurate and consent to its official use for enrollment processing.
    </div>
    <div class="signature-row">
      <div class="signature-line">Student Signature</div>
      <div class="signature-line">Date</div>
    </div>
  `

  printReport(reportHtml, `Student Information Form - ${copy}`)
}
