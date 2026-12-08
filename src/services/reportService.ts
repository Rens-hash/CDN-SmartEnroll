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

const openPrintDocument = (title: string, bodyHtml: string, styles: string) => {
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    throw new Error('Failed to open print window. Please allow popups.')
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>${styles}</style>
      </head>
      <body>${bodyHtml}</body>
    </html>
  `)

  printWindow.document.close()

  const imagePromises = Array.from(printWindow.document.images).map((image) => {
    if (image.complete) return Promise.resolve()
    return new Promise<void>((resolve) => {
      image.addEventListener('load', () => resolve(), { once: true })
      image.addEventListener('error', () => resolve(), { once: true })
    })
  })

  Promise.all(imagePromises).then(() => {
    printWindow.focus()
    setTimeout(() => {
      printWindow.print()
      printWindow.close()
    }, 100)
  })
}

/**
 * Print report (opens print dialog)
 */
export const printReport = (reportHtml: string, title: string) => {
  const styles = `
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
      tr { break-inside: avoid; page-break-inside: avoid; }
    }
  `
  const bodyHtml = `
    <div class="header">
      <h1>Colegio de Naujan</h1>
      <h2>${title}</h2>
      <p>Generated on ${formatDate(new Date().toISOString())}</p>
    </div>
    ${reportHtml}
    <div class="footer">
      <p>© ${new Date().getFullYear()} Colegio de Naujan - SMART ENROLL System</p>
    </div>
  `

  openPrintDocument(title, bodyHtml, styles)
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
  major?: string | null
  program?: { name?: string | null; code?: string | null } | null
  year_level?: { name?: string | null } | null
  semester?: { name?: string | null } | null
  academic_year?: { year_start?: number | null; year_end?: number | null } | null
  parent_guardian_name?: string | null
  parent_guardian_relationship?: string | null
  parent_guardian_contact?: string | null
  parent_guardian_address?: string | null
  permanent_address?: string | null
  religion?: string | null
  place_of_birth?: string | null
  parents?: string | null
  is_indigenous?: boolean | null
  indigenous_group?: string | null
  is_4ps_member?: boolean | null
  four_ps_inclusive_years?: string | null
  previous_school?: string | null
  previous_school_name?: string | null
  last_year_level?: string | null
  previous_academic_year?: string | null
  elementary_primary_school?: string | null
  elementary_primary_inclusive_years?: string | null
  elementary_intermediate_school?: string | null
  elementary_intermediate_address?: string | null
  elementary_intermediate_inclusive_years?: string | null
  junior_high_school?: string | null
  junior_high_address?: string | null
  junior_high_inclusive_years?: string | null
  senior_high_school?: string | null
  senior_high_address?: string | null
  senior_high_inclusive_years?: string | null
  college_last_attended?: string | null
  remarks_honor?: string | null
}

type StudentPrintCopy = 'Student Copy' | 'Guidance Office Copy'

type PrintableSchedule = {
  day_of_week?: string | null
  start_time?: string | null
  end_time?: string | null
  subject?: { code?: string | null; description?: string | null; total_units?: number | null } | null
  classroom?: { room_code?: string | null; building?: string | null } | null
}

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
  _copy: StudentPrintCopy,
  schedules: PrintableSchedule[] = []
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
  const email = student.email || student.users?.email
  const phone = student.contact_number
  const brandHeaderUrl = new URL('/registration-form-header.jpg', window.location.origin).href
  const schoolLogoUrl = new URL('/logo.jpg', window.location.origin).href

  const timeLabel = (time?: string | null) => {
    if (!time) return ''
    const [hourPart = '', minutePart = '00'] = time.split(':')
    const hour = Number(hourPart)
    if (!Number.isFinite(hour)) return time
    return `${hour % 12 || 12}:${minutePart} ${hour < 12 ? 'AM' : 'PM'}`
  }

  const scheduleRows = schedules.length
    ? schedules.map((schedule) => {
        const room = [schedule.classroom?.room_code, schedule.classroom?.building]
          .filter(Boolean)
          .join(' - ')
        return `<tr>
          <td>${escapePrintValue(schedule.subject?.code || '')}</td>
          <td>${escapePrintValue(schedule.subject?.description || '')}</td>
          <td>${escapePrintValue(schedule.day_of_week || '')}</td>
          <td>${escapePrintValue([timeLabel(schedule.start_time), timeLabel(schedule.end_time)].filter(Boolean).join(' - '))}</td>
          <td>${escapePrintValue(room)}</td>
          <td>${schedule.subject?.total_units ?? ''}</td>
        </tr>`
      }).join('')
    : ''
  const blankCourseRow = '<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>'
  const paddedCourseRows = scheduleRows + Array.from(
    { length: Math.max(0, 10 - schedules.length) },
    () => blankCourseRow
  ).join('')

  const lineField = (
    label: string,
    value: string | number | null | undefined,
    size = ''
  ) => {
    const text = value === null || value === undefined ? '' : String(value).trim()
    return `<div class="line-field ${size}"><span class="field-label">${label}</span><span class="field-value">${text ? escapePrintValue(text) : '&nbsp;'}</span></div>`
  }
  const membershipStatus = (value: boolean | null | undefined) =>
    value === null || value === undefined ? '' : value ? 'Yes' : 'No'

  const registrationCopy = (copyLabel: string) => `
    <section class="registration-copy">
      <div class="reference-row"><span>Reference No.</span><span class="reference-value">${escapePrintValue(enrollment?.reference_number || '')}</span></div>
      <div class="brand-row">
        <img class="brand-banner" src="${escapePrintValue(brandHeaderUrl)}" alt="Colegio de Naujan and municipal logos">
        <div class="form-code">CDN Form Reg. 001</div>
      </div>
      <div class="registration-title">
        <img class="school-seal" src="${escapePrintValue(schoolLogoUrl)}" alt="Colegio de Naujan seal">
        <h1>STUDENT REGISTRATION FORM</h1>
      </div>
      <div class="registration-fields">
        <div class="data-row">${lineField('NAME:', fullName, 'grow')} ${lineField('STUDENT NO.:', student.student_number, 'id-field')}</div>
        <div class="data-row">${lineField('COURSE:', program, 'grow')} ${lineField('MAJOR:', enrollment?.major, 'grow')}</div>
        <div class="data-row">${lineField('YEAR:', enrollment?.year_level?.name, 'year-field')} ${lineField('SEMESTER:', enrollment?.semester?.name, 'grow')} ${lineField('ACADEMIC YEAR:', academicYear, 'grow')}</div>
      </div>
      <table class="course-table">
        <thead><tr><th>COURSE CODE</th><th>COURSE TITLE</th><th>DAY</th><th>TIME</th><th>ROOM</th><th>UNITS</th></tr></thead>
        <tbody>${paddedCourseRows}</tbody>
      </table>
      <div class="approval-row">
        <div class="approval-heading"><span>Recommending Approval:</span><span>Approved:</span></div>
        <div class="approval-signatures">
          <div class="approval-block"><span class="signature-line"></span><span>Signature</span></div>
          <div class="approval-block"><span class="signature-line"></span><span>LLOYD P. CATARING</span><span>Registrar</span></div>
          <div class="approval-block"><span class="signature-line"></span><span>JANICE C. NOBLE, MPA</span><span>College Dean</span></div>
        </div>
      </div>
      <div class="copy-label">(${escapePrintValue(copyLabel)})</div>
    </section>
  `
  const informationCopy = (copyLabel: string) => `
    <section class="information-copy">
      <div class="reference-row"><span>Reference No.</span><span class="reference-value">${escapePrintValue(enrollment?.reference_number || '')}</span></div>
      <div class="information-brand-row">
        <img class="brand-banner" src="${escapePrintValue(brandHeaderUrl)}" alt="Colegio de Naujan and municipal logos">
        <div class="form-code">CDN Form Reg. 001</div>
      </div>
      <div class="information-title">
        <img class="school-seal" src="${escapePrintValue(schoolLogoUrl)}" alt="Colegio de Naujan seal">
        <h2>STUDENT INFORMATION FORM</h2>
      </div>
      <div class="information-fields">
        <div class="data-row">${lineField('NAME:', fullName, 'grow')} ${lineField('STUDENT NO.:', student.student_number, 'id-field')}</div>
        <div class="data-row">${lineField('COURSE:', program, 'grow')} ${lineField('MAJOR:', enrollment?.major, 'grow')} ${lineField('SEX:', student.gender, 'sex-field')}</div>
        <div class="data-row">${lineField('YEAR LEVEL:', enrollment?.year_level?.name, 'grow')} ${lineField('SEMESTER:', enrollment?.semester?.name, 'grow')} ${lineField('ACADEMIC YEAR:', academicYear, 'grow')}</div>
        <div class="data-row">${lineField('CLASSIFICATION:', enrollment?.student_classification ? formatStudentClassification(enrollment.student_classification) : '', 'grow')} ${lineField('ACADEMIC STANDING:', enrollment?.academic_standing, 'grow')}</div>
        <div class="data-row single">${lineField('PRESENT ADDRESS:', presentAddress, 'grow')}</div>
        <div class="data-row single">${lineField('PERMANENT ADDRESS:', enrollment?.permanent_address, 'grow')}</div>
        <div class="data-row">${lineField('NATIONALITY:', student.nationality, 'grow')} ${lineField('RELIGION:', enrollment?.religion, 'grow')} ${lineField('CIVIL STATUS:', student.civil_status, 'grow')} ${lineField('MOBILE NO.:', phone, 'grow')}</div>
        <div class="data-row">${lineField('EMAIL:', email, 'grow')} ${lineField('DATE OF BIRTH:', student.date_of_birth ? formatDate(student.date_of_birth) : '', 'grow')} ${lineField('PLACE OF BIRTH:', enrollment?.place_of_birth, 'grow')}</div>
        <div class="data-row single">${lineField('PARENTS:', enrollment?.parents, 'grow')}</div>
        <div class="data-row">${lineField('GUARDIAN:', enrollment?.parent_guardian_name, 'grow')} ${lineField('RELATIONSHIP:', enrollment?.parent_guardian_relationship, 'grow')} ${lineField('MOBILE NO.:', enrollment?.parent_guardian_contact, 'grow')}</div>
        <div class="data-row single">${lineField('GUARDIAN ADDRESS:', enrollment?.parent_guardian_address, 'grow')}</div>
        <div class="data-row">${lineField('INDIGENOUS GROUP MEMBER:', membershipStatus(enrollment?.is_indigenous), 'grow')} ${lineField('IF YES, SPECIFY GROUP:', enrollment?.indigenous_group, 'grow')}</div>
        <div class="data-row">${lineField('4Ps MEMBER:', membershipStatus(enrollment?.is_4ps_member), 'grow')} ${lineField('INCLUSIVE YEARS:', enrollment?.four_ps_inclusive_years, 'grow')}</div>
        <div class="data-row">${lineField('ELEMENTARY - PRIMARY:', enrollment?.elementary_primary_school, 'grow')} ${lineField('YEARS:', enrollment?.elementary_primary_inclusive_years, 'years-field')}</div>
        <div class="data-row">${lineField('ELEMENTARY - INTERMEDIATE:', enrollment?.elementary_intermediate_school, 'grow')} ${lineField('YEARS:', enrollment?.elementary_intermediate_inclusive_years, 'years-field')}</div>
        <div class="data-row single">${lineField('ELEMENTARY ADDRESS:', enrollment?.elementary_intermediate_address, 'grow')}</div>
        <div class="data-row">${lineField('JUNIOR HIGH SCHOOL:', enrollment?.junior_high_school, 'grow')} ${lineField('YEARS:', enrollment?.junior_high_inclusive_years, 'years-field')}</div>
        <div class="data-row single">${lineField('JUNIOR HIGH ADDRESS:', enrollment?.junior_high_address, 'grow')}</div>
        <div class="data-row">${lineField('SENIOR HIGH SCHOOL:', enrollment?.senior_high_school, 'grow')} ${lineField('YEARS:', enrollment?.senior_high_inclusive_years, 'years-field')}</div>
        <div class="data-row single">${lineField('SENIOR HIGH ADDRESS:', enrollment?.senior_high_address, 'grow')}</div>
        <div class="data-row">${lineField('COLLEGE LAST ATTENDED:', enrollment?.college_last_attended, 'grow')} ${lineField('PREVIOUS SCHOOL:', enrollment?.previous_school_name || enrollment?.previous_school, 'grow')}</div>
        <div class="data-row">${lineField('LAST YEAR LEVEL:', enrollment?.last_year_level, 'grow')} ${lineField('PREVIOUS ACADEMIC YEAR:', enrollment?.previous_academic_year, 'grow')}</div>
        <div class="data-row single">${lineField('REMARKS / HONOR:', enrollment?.remarks_honor, 'grow')}</div>
      </div>
      <h3 class="pledge-title">STUDENT'S PLEDGE</h3>
      <p class="pledge-text">In consideration of my admission to Colegio de Naujan, I pledge to comply with the rules and regulations of the institution. I certify that the information and documents I submitted are authentic and consent to lawful processing of my personal information for enrollment purposes.</p>
      <div class="information-signature"><span class="signature-line"></span><span>(Student's Signature)</span></div>
      <div class="information-copy-label">(${escapePrintValue(copyLabel)})</div>
    </section>
  `
  const reportHtml = `
    <main class="a4-sheet registration-sheet">
      ${registrationCopy("Student's Copy")}
      ${registrationCopy('Guidance Office Copy')}
    </main>
    <main class="a4-sheet information-sheet">
      ${informationCopy("Student's Copy")}
      ${informationCopy('Guidance Office Copy')}
    </main>
  `

  const styles = `
    @page { size: A4 portrait; margin: 0.2in 0.3in; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; color: #111; font-family: Arial, Helvetica, sans-serif; }
    body { font-size: 8pt; }
    .a4-sheet { width: 7.66in; height: 11.29in; display: flex; flex-direction: column; }
    .a4-sheet:not(:last-of-type) { page-break-after: always; break-after: page; }
    .registration-copy, .information-copy { position: relative; flex: 0 0 5.645in; height: 5.645in; overflow: hidden; }
    .reference-row { display: flex; align-items: baseline; gap: 0.08in; height: 0.18in; font-size: 7.5pt; }
    .reference-value { flex: 1; min-height: 0.2in; border-bottom: 1px solid #111; }
    .brand-row { position: relative; display: flex; align-items: center; justify-content: center; height: 0.82in; }
    .brand-banner { display: block; width: 4.2in; height: 0.82in; object-fit: contain; }
    .form-code { position: absolute; top: 0; left: 0; font-size: 7pt; white-space: nowrap; }
    .registration-title { position: relative; display: flex; align-items: center; justify-content: center; height: 0.25in; margin: 0.015in 0 0.035in; }
    .registration-title h1 { margin: 0; font-size: 10pt; letter-spacing: 0.2pt; text-align: center; }
    .school-seal { position: absolute; right: 0.05in; width: 0.28in; height: 0.28in; object-fit: contain; }
    .registration-fields { margin-top: 0.02in; }
    .data-row { display: flex; gap: 0.12in; align-items: baseline; margin: 0.035in 0; min-height: 0.16in; }
    .data-row.single { margin-left: 0; }
    .line-field { display: flex; flex: 1; min-width: 0; gap: 0.035in; align-items: baseline; }
    .field-label { white-space: nowrap; }
    .field-value { flex: 1; min-width: 0.2in; min-height: 0.16in; padding: 0 0.02in; border-bottom: 1px solid #222; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .line-field.grow { flex: 1; }
    .line-field.id-field { flex: 0.72; }
    .line-field.year-field { flex: 0.42; }
    .course-table { width: 100%; margin-top: 0.07in; border-collapse: collapse; table-layout: fixed; font-size: 7pt; }
    .course-table th, .course-table td { border: 1px solid #222; padding: 0.01in 0.03in; height: 0.19in; text-align: center; }
    .course-table th { font-weight: bold; height: 0.2in; }
    .course-table th:nth-child(1) { width: 15%; }
    .course-table th:nth-child(2) { width: 31%; }
    .course-table th:nth-child(3) { width: 10%; }
    .course-table th:nth-child(4) { width: 17%; }
    .course-table th:nth-child(5) { width: 17%; }
    .course-table th:nth-child(6) { width: 10%; }
    .approval-row { margin-top: 0.08in; }
    .approval-heading, .approval-signatures { display: grid; grid-template-columns: 1fr 1.4fr 1.4fr; gap: 0.12in; text-align: center; }
    .approval-heading { font-weight: bold; margin-bottom: 0.01in; font-size: 7pt; }
    .approval-heading span:first-child { grid-column: 1 / span 2; }
    .approval-signatures { align-items: end; font-size: 6.5pt; }
    .approval-block { display: flex; flex-direction: column; align-items: center; }
    .approval-block .signature-line { width: 95%; height: 0.22in; }
    .copy-label { position: absolute; bottom: 0.02in; right: 0.1in; font-size: 7pt; }
    .signature-line { display: block; border-bottom: 1px solid #111; }
    .information-brand-row { position: relative; display: flex; align-items: center; justify-content: center; height: 0.57in; }
    .information-brand-row .brand-banner { width: 3.3in; height: 0.57in; }
    .information-brand-row .form-code { top: 0; left: 0; font-size: 6pt; }
    .information-title { position: relative; display: flex; align-items: center; justify-content: center; height: 0.19in; margin: 0.01in 0 0.02in; }
    .information-title h2 { margin: 0; font-size: 8pt; text-align: center; }
    .information-title .school-seal { width: 0.16in; height: 0.16in; }
    .information-fields { font-size: 6pt; }
    .information-copy .data-row { min-height: 0.12in; margin: 0.009in 0; gap: 0.07in; }
    .information-copy .field-value { min-height: 0.12in; }
    .information-copy .line-field { gap: 0.025in; }
    .information-copy .line-field.years-field { flex: 0.45; }
    .pledge-title { margin: 0.06in 0 0.02in; font-size: 7pt; text-align: center; }
    .pledge-text { margin: 0; font-size: 5.8pt; line-height: 1.15; text-align: justify; }
    .information-signature { display: flex; flex-direction: column; align-items: center; width: 2in; margin: 0.1in auto 0; font-size: 6pt; }
    .information-signature .signature-line { width: 100%; height: 0.16in; }
    .information-copy-label { position: absolute; right: 0.1in; bottom: 0.02in; font-size: 7pt; }
    @media screen {
      body { background: #e5e7eb; padding: 12px 0; }
      .a4-sheet { width: 8.27in; height: 11.69in; padding: 0.2in 0.3in; margin: 0 auto 12px; background: white; box-shadow: 0 2px 8px #0002; }
    }
    @media print {
      .a4-sheet:not(:last-of-type) { page-break-after: always; break-after: page; }
    }
  `

  openPrintDocument('Student Registration Forms', reportHtml, styles)
}
