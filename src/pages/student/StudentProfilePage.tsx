import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert } from '../../components/common/Alert'
import { Button } from '../../components/common/Button'
import { Card } from '../../components/common/Card'
import { Input } from '../../components/common/Input'
import { Loading } from '../../components/common/Loading'
import { Select } from '../../components/common/Select'
import { StudentLayout } from '../../components/student/StudentLayout'
import { useAuth } from '../../lib/AuthContext'
import { useEnrollment } from '../../hooks/useEnrollment'
import { useProfile } from '../../hooks/useProfile'
import { saveOwnStudentProfile } from '../../services/userService'
import { StudentClassification } from '../../types'
import { isStudentProfileComplete } from '../../utils/studentProfile'

interface StudentProfileForm {
  firstName: string
  middleName: string
  lastName: string
  studentClassification: StudentClassification | ''
  dateOfBirth: string
  gender: string
  civilStatus: string
  nationality: string
  contactNumber: string
  address: string
  city: string
  province: string
  postalCode: string
}

const EMPTY_FORM: StudentProfileForm = {
  firstName: '',
  middleName: '',
  lastName: '',
  studentClassification: '',
  dateOfBirth: '',
  gender: '',
  civilStatus: '',
  nationality: 'Filipino',
  contactNumber: '',
  address: '',
  city: '',
  province: '',
  postalCode: '',
}

export default function StudentProfilePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { profile, loading: profileLoading, error: profileError, refetchProfile } = useProfile()
  const { currentApplication } = useEnrollment()
  const [form, setForm] = useState<StudentProfileForm>(EMPTY_FORM)
  const [initialized, setInitialized] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const studentProfile = profile && 'student_number' in profile ? profile : null
  const profileComplete = isStudentProfileComplete(studentProfile)

  useEffect(() => {
    if (profileLoading) return

    const metadata = user?.user_metadata || {}
    const fullName = String(metadata.full_name || metadata.name || '').trim()
    const nameParts = fullName ? fullName.split(/\s+/) : []

    setForm({
      firstName: studentProfile?.first_name || String(metadata.given_name || nameParts[0] || ''),
      middleName: studentProfile?.middle_name || '',
      lastName: studentProfile?.last_name || String(metadata.family_name || nameParts.slice(1).join(' ') || ''),
      studentClassification: studentProfile?.student_classification || '',
      dateOfBirth: studentProfile?.date_of_birth || '',
      gender: studentProfile?.gender || '',
      civilStatus: studentProfile?.civil_status || '',
      nationality: studentProfile?.nationality || 'Filipino',
      contactNumber: studentProfile?.contact_number || '',
      address: studentProfile?.address || '',
      city: studentProfile?.city || '',
      province: studentProfile?.province || '',
      postalCode: studentProfile?.postal_code || '',
    })
    setInitialized(true)
  }, [profileLoading, studentProfile, user])

  const updateForm = (patch: Partial<StudentProfileForm>) =>
    setForm((current) => ({ ...current, ...patch }))

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!form.studentClassification) {
      setError('Choose your student classification before saving.')
      return
    }

    const requiredValues = [
      form.firstName,
      form.lastName,
      form.dateOfBirth,
      form.gender,
      form.civilStatus,
      form.nationality,
      form.contactNumber,
      form.address,
      form.city,
      form.province,
    ]
    if (requiredValues.some((value) => !value.trim())) {
      setError('Complete all required profile fields before saving.')
      return
    }

    if (!user?.email) {
      setError('Your account does not have an email address. Please contact the registrar.')
      return
    }

    setSaving(true)
    try {
      await saveOwnStudentProfile(user.id, {
        student_classification: form.studentClassification,
        first_name: form.firstName.trim(),
        middle_name: form.middleName.trim() || null,
        last_name: form.lastName.trim(),
        date_of_birth: form.dateOfBirth,
        gender: form.gender,
        civil_status: form.civilStatus,
        nationality: form.nationality.trim(),
        contact_number: form.contactNumber.trim(),
        email: user.email,
        address: form.address.trim(),
        city: form.city.trim(),
        province: form.province.trim(),
        postal_code: form.postalCode.trim() || null,
      })

      if (!profileComplete) {
        navigate('/student/dashboard', { replace: true })
      } else {
        setSuccess('Your profile has been saved.')
      }
    } catch (saveError) {
      console.error('Failed to save student profile:', saveError)
      setError(saveError instanceof Error ? saveError.message : 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  if (profileLoading || !initialized) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Loading fullScreen message="Loading your profile..." />
      </StudentLayout>
    )
  }

  if (profileError) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Alert variant="error" title="Profile could not be loaded" message={profileError} />
        <Button className="mt-4" onClick={() => void refetchProfile()}>
          Try again
        </Button>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout currentApplication={currentApplication}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {profileComplete ? 'My Profile' : 'Complete Your Profile'}
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Keep your personal information accurate for enrollment and registrar records.
          </p>
        </div>

        {!profileComplete && (
          <Alert
            variant="warning"
            title="Profile setup required"
            message="Complete the required information below before starting your enrollment."
          />
        )}
        {error && <Alert variant="error" message={error} onClose={() => setError('')} />}
        {success && <Alert variant="success" message={success} onClose={() => setSuccess('')} />}

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card title="Personal information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="First name"
                value={form.firstName}
                onChange={(event) => updateForm({ firstName: event.target.value })}
                required
              />
              <Input
                label="Middle name"
                value={form.middleName}
                onChange={(event) => updateForm({ middleName: event.target.value })}
              />
              <Input
                label="Last name"
                value={form.lastName}
                onChange={(event) => updateForm({ lastName: event.target.value })}
                required
              />
              <Input
                label="Email address"
                type="email"
                value={user?.email || ''}
                helperText="Email is managed by your sign-in provider."
                disabled
              />
              <Select
                label="Student classification"
                value={form.studentClassification}
                onChange={(event) =>
                  updateForm({
                    studentClassification: event.target.value as StudentClassification | '',
                  })
                }
                options={[
                  { value: 'new', label: 'New Student' },
                  { value: 'old', label: 'Continuing Student (Old Student)' },
                  { value: 'transferee', label: 'Transferee' },
                  { value: 'returning', label: 'Returning Student' },
                ]}
                required
              />
              <Input
                label="Date of birth"
                type="date"
                value={form.dateOfBirth}
                onChange={(event) => updateForm({ dateOfBirth: event.target.value })}
                required
              />
              <Select
                label="Gender"
                value={form.gender}
                onChange={(event) => updateForm({ gender: event.target.value })}
                options={[
                  { value: 'Male', label: 'Male' },
                  { value: 'Female', label: 'Female' },
                  { value: 'Other', label: 'Other' },
                ]}
                required
              />
              <Select
                label="Civil status"
                value={form.civilStatus}
                onChange={(event) => updateForm({ civilStatus: event.target.value })}
                options={[
                  { value: 'Single', label: 'Single' },
                  { value: 'Married', label: 'Married' },
                  { value: 'Widowed', label: 'Widowed' },
                  { value: 'Separated', label: 'Separated' },
                ]}
                required
              />
              <Input
                label="Nationality"
                value={form.nationality}
                onChange={(event) => updateForm({ nationality: event.target.value })}
                required
              />
              <Input
                label="Contact number"
                type="tel"
                value={form.contactNumber}
                onChange={(event) => updateForm({ contactNumber: event.target.value })}
                required
              />
            </div>
          </Card>

          <Card title="Address">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Street address"
                value={form.address}
                onChange={(event) => updateForm({ address: event.target.value })}
                required
              />
              <Input
                label="City / municipality"
                value={form.city}
                onChange={(event) => updateForm({ city: event.target.value })}
                required
              />
              <Input
                label="Province"
                value={form.province}
                onChange={(event) => updateForm({ province: event.target.value })}
                required
              />
              <Input
                label="Postal code"
                value={form.postalCode}
                onChange={(event) => updateForm({ postalCode: event.target.value })}
              />
            </div>
          </Card>

          {studentProfile?.student_number && (
            <p className="text-sm text-gray-600">
              Student number: <span className="font-medium">{studentProfile.student_number}</span>
            </p>
          )}

          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      </div>
    </StudentLayout>
  )
}
