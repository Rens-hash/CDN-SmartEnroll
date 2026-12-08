// User and Authentication Types
export type UserRole = 'admin' | 'registrar' | 'student'

export interface User {
  id: string
  email: string
  role: UserRole
  created_at: string
  updated_at: string
}

export interface StudentProfile {
  id: string
  user_id: string
  student_number?: string
  student_classification: StudentClassification | null
  first_name: string
  middle_name?: string
  last_name: string
  date_of_birth: string
  gender: string
  civil_status: string
  nationality: string
  contact_number: string
  email: string
  address: string
  street_address?: string
  barangay?: string
  city: string
  province: string
  postal_code: string
  created_at: string
  updated_at: string
}

export interface AdminProfile {
  id: string
  user_id: string
  first_name: string
  last_name: string
  position: string
  contact_number: string
  created_at: string
  updated_at: string
}

// Academic Types
export interface AcademicYear {
  id: string
  year_start: number
  year_end: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Semester {
  id: string
  name: string
  code: string
  created_at: string
}

export interface Department {
  id: string
  name: string
  code: string
  description?: string
  created_at: string
  updated_at: string
}

export interface Program {
  id: string
  department_id: string
  name: string
  code: string
  description?: string
  duration_years: number
  is_active: boolean
  created_at: string
  updated_at: string
  department?: Department
}

export interface YearLevel {
  id: string
  level: number
  name: string
  created_at: string
}

export interface Subject {
  id: string
  code: string
  description: string
  lecture_units: number
  lab_units: number
  total_units: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface SubjectPrerequisite {
  id: string
  subject_id: string
  prerequisite_subject_id: string
  created_at: string
  prerequisite?: Subject
}

export interface Curriculum {
  id: string
  program_id: string
  year_level_id: string
  semester_id: string
  academic_year_id: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CurriculumSubject {
  id: string
  curriculum_id: string
  subject_id: string
  is_required: boolean
  created_at: string
  subject?: Subject
}

// Schedule and Section Types
export interface Instructor {
  id: string
  first_name: string
  last_name: string
  email: string
  department_id: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Classroom {
  id: string
  room_code: string
  building: string
  capacity: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Section {
  id: string
  name: string
  program_id: string
  year_level_id: string
  semester_id: string
  academic_year_id: string
  max_students: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'

export interface ClassSchedule {
  id: string
  section_id: string
  subject_id: string
  instructor_id: string
  classroom_id: string
  day_of_week: DayOfWeek
  start_time: string
  end_time: string
  enrolled_count: number
  created_at: string
  updated_at: string
  section?: Section
  subject?: Subject
  instructor?: Instructor
  classroom?: Classroom
}

// Enrollment Types
export type StudentClassification = 'new' | 'old' | 'transferee' | 'returning'

export type EnrollmentStatus = 
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'requirements_incomplete'
  | 'for_revision'
  | 'approved'
  | 'officially_enrolled'
  | 'rejected'

export type AcademicStanding = 'regular' | 'irregular'

export interface EnrollmentPeriod {
  id: string
  academic_year_id: string
  semester_id: string
  opening_date: string
  closing_date: string
  allowed_classifications: StudentClassification[]
  is_open: boolean
  announcement?: string
  created_at: string
  updated_at: string
  academic_year?: AcademicYear
  semester?: Semester
}

export interface EnrollmentApplication {
  id: string
  reference_number: string
  student_id: string
  academic_year_id: string
  semester_id: string
  program_id: string
  year_level_id: string
  major?: string | null
  student_classification: StudentClassification
  academic_standing: AcademicStanding | null
  status: EnrollmentStatus
  previous_school?: string
  previous_course?: string
  previous_student_number?: string
  parent_guardian_name: string
  parent_guardian_relationship: string
  parent_guardian_contact: string
  parent_guardian_address: string
  emergency_contact_name: string
  emergency_contact_number: string
  permanent_address?: string | null
  religion?: string | null
  place_of_birth?: string | null
  parents?: string | null
  is_indigenous?: boolean | null
  indigenous_group?: string | null
  is_4ps_member?: boolean | null
  four_ps_inclusive_years?: string | null
  previous_school_name?: string
  previous_school_address?: string
  last_year_level?: string
  previous_academic_year?: string
  elementary_primary_school?: string | null
  elementary_primary_inclusive_years?: string | null
  college_last_attended?: string | null
  remarks_honor?: string | null
  elementary_intermediate_school?: string | null
  elementary_intermediate_address?: string | null
  elementary_intermediate_inclusive_years?: string | null
  junior_high_school?: string | null
  junior_high_address?: string | null
  junior_high_inclusive_years?: string | null
  senior_high_school?: string | null
  senior_high_address?: string | null
  senior_high_inclusive_years?: string | null
  last_school_year_attended?: string
  submitted_at?: string
  reviewed_at?: string
  reviewed_by?: string
  approval_remarks?: string
  total_units: number
  created_at: string
  updated_at: string
  student?: StudentProfile
  program?: Program
  year_level?: YearLevel
  academic_year?: AcademicYear
  semester?: Semester
}

export interface EnrollmentSubject {
  id: string
  enrollment_application_id: string
  class_schedule_id: string
  created_at: string
  class_schedule?: ClassSchedule
}

// Requirements Types
export type RequirementStatus = 
  | 'not_submitted'
  | 'submitted'
  | 'pending_verification'
  | 'verified'
  | 'rejected'
  | 'needs_resubmission'

export interface RequirementDefinition {
  id: string
  name: string
  description: string
  required_for_new: boolean
  required_for_old: boolean
  required_for_transferee: boolean
  required_for_returning: boolean
  accepted_formats: string[]
  max_file_size_mb: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface RequirementAssignment {
  id: string
  requirement_definition_id: string
  program_id?: string
  year_level_id?: string
  is_mandatory: boolean
  created_at: string
  requirement_definition?: RequirementDefinition
}

export interface StudentDocument {
  id: string
  student_id: string
  enrollment_application_id: string
  requirement_definition_id: string
  file_name: string
  file_path: string
  file_size: number
  file_type: string
  status: RequirementStatus
  submitted_at: string
  verified_at?: string
  verified_by?: string
  rejection_reason?: string
  remarks?: string
  created_at: string
  updated_at: string
  requirement_definition?: RequirementDefinition
}

// Notification Types
export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  is_read: boolean
  link?: string
  created_at: string
}

// Audit Log Types
export interface AuditLog {
  id: string
  user_id: string
  action: string
  entity_type: string
  entity_id: string
  old_values?: Record<string, any>
  new_values?: Record<string, any>
  ip_address?: string
  user_agent?: string
  created_at: string
  user?: User
}

// Status History
export interface EnrollmentStatusHistory {
  id: string
  enrollment_application_id: string
  previous_status: EnrollmentStatus
  new_status: EnrollmentStatus
  changed_by: string
  remarks?: string
  created_at: string
  user?: User
}

// Dashboard Statistics
export interface DashboardStats {
  total_students: number
  new_applicants: number
  returning_students: number
  transferee_applicants: number
  pending_applications: number
  approved_applications: number
  rejected_applications: number
  officially_enrolled: number
  incomplete_requirements: number
  total_subjects: number
  total_sections: number
}

export interface EnrollmentByProgram {
  program_name: string
  count: number
}

export interface EnrollmentByYearLevel {
  year_level: string
  count: number
}

export interface EnrollmentByStatus {
  status: EnrollmentStatus
  count: number
}
