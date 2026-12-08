import type { StudentProfile } from '../types'

const REQUIRED_PROFILE_FIELDS: Array<keyof StudentProfile> = [
  'first_name',
  'last_name',
  'student_classification',
  'date_of_birth',
  'gender',
  'civil_status',
  'nationality',
  'contact_number',
  'email',
  'address',
  'city',
  'province',
]

export const isStudentProfileComplete = (
  profile: StudentProfile | null | undefined
): profile is StudentProfile =>
  Boolean(
    profile &&
      REQUIRED_PROFILE_FIELDS.every((field) => {
        const value = profile[field]
        return typeof value === 'string' && value.trim().length > 0
      })
  )
