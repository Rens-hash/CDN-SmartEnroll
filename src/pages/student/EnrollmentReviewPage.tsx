import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { StudentLayout } from '../../components/student/StudentLayout'
import { Card } from '../../components/common/Card'
import { Button } from '../../components/common/Button'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import { useProfile } from '../../hooks/useProfile'
import { useEnrollment } from '../../hooks/useEnrollment'
import { getEnrolledSubjects } from '../../services/scheduleService'
import { getStudentDocumentsForApplication } from '../../services/documentService'
import { submitEnrollmentApplication } from '../../services/enrollmentService'
import { ClassSchedule, StudentDocument } from '../../types'
import {
  User,
  GraduationCap,
  Users as UsersIcon,
  School,
  FileText,
  BookOpen,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  Edit,
  Send,
  AlertCircle,
  Printer,
} from 'lucide-react'
import { printStudentInformationForm } from '../../services/reportService'
import {
  formatFullName,
  formatDate,
  formatAddress,
  formatUnits,
} from '../../utils/format'
import { formatTimeRange } from '../../services/scheduleService'
import { getEnrollmentActionErrorMessage } from '../../utils/enrollmentErrorMessages'

export default function EnrollmentReviewPage() {
  const navigate = useNavigate()
  const { profile } = useProfile()
  const studentProfile = profile && 'date_of_birth' in profile ? profile : null
  const { currentApplication, refetch } = useEnrollment()

  const [enrolledSchedules, setEnrolledSchedules] = useState<ClassSchedule[]>([])
  const [documents, setDocuments] = useState<StudentDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showConfirmModal, setShowConfirmModal] = useState(false)

  useEffect(() => {
    loadReviewData()
  }, [currentApplication])

  const loadReviewData = async () => {
    if (!currentApplication) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)

      // Load enrolled subjects
      const enrolled = await getEnrolledSubjects(currentApplication.id)
      const schedules = enrolled
        .map((e) => e.class_schedule)
        .filter(Boolean) as ClassSchedule[]
      setEnrolledSchedules(schedules)

      // Load documents
      const docs = await getStudentDocumentsForApplication(
        currentApplication.student_id,
        currentApplication.id
      )
      setDocuments(docs)
    } catch (err: any) {
      console.error('Error loading review data:', err)
      setError(err.message || 'Failed to load enrollment data')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!currentApplication) return

    // Validation
    if (enrolledSchedules.length === 0) {
      setError('Please select at least one subject before submitting.')
      return
    }

    const unverifiedDocs = documents.filter(
      (doc) => doc.status !== 'verified'
    )
    if (unverifiedDocs.length > 0) {
      setError(
        'All required documents must be verified before submission. Please wait for registrar approval.'
      )
      return
    }

    setShowConfirmModal(true)
  }

  const confirmSubmit = async () => {
    if (!currentApplication) return

    try {
      setSubmitting(true)
      setError('')

      await submitEnrollmentApplication(currentApplication.id)
      await refetch()

      setShowConfirmModal(false)
      navigate('/student/dashboard', {
        state: {
          message: 'Enrollment application submitted successfully!',
          type: 'success',
        },
      })
    } catch (err: any) {
      console.error('Error submitting enrollment:', err)
      setError(getEnrollmentActionErrorMessage(err, currentApplication.status, 'submit_application'))
      setShowConfirmModal(false)
    } finally {
      setSubmitting(false)
    }
  }

  const handlePrintStudentForm = () => {
    if (!currentApplication) return
    if (!profile || !('student_number' in profile)) {
      setError('Your student profile is not available to print. Please reload and try again.')
      return
    }

    try {
      printStudentInformationForm(
        profile,
        currentApplication,
        'Student Copy',
        enrolledSchedules
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to print student information')
    }
  }

  if (!currentApplication) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Alert
          variant="warning"
          title="No Active Enrollment"
          message="Please start your enrollment application first."
        />
        <div className="mt-4">
          <Button variant="primary" onClick={() => navigate('/student/enroll')}>
            Start Enrollment
          </Button>
        </div>
      </StudentLayout>
    )
  }

  if (loading) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Loading fullScreen message="Loading your enrollment details..." />
      </StudentLayout>
    )
  }

  const canEditApplication =
    currentApplication.status === 'in_progress' ||
    currentApplication.status === 'for_revision'
  const totalUnits = enrolledSchedules.reduce(
    (sum, schedule) => sum + (schedule.subject?.total_units || 0),
    0
  )
  const hasEducationalBackground = [
    currentApplication.previous_school,
    currentApplication.elementary_primary_school,
    currentApplication.elementary_primary_inclusive_years,
    currentApplication.previous_school_name,
    currentApplication.previous_school_address,
    currentApplication.last_year_level,
    currentApplication.last_school_year_attended,
    currentApplication.elementary_intermediate_school,
    currentApplication.elementary_intermediate_address,
    currentApplication.elementary_intermediate_inclusive_years,
    currentApplication.junior_high_school,
    currentApplication.junior_high_address,
    currentApplication.junior_high_inclusive_years,
    currentApplication.senior_high_school,
    currentApplication.senior_high_address,
    currentApplication.senior_high_inclusive_years,
    currentApplication.college_last_attended,
    currentApplication.remarks_honor,
  ].some((value) => Boolean(value?.trim()))

  return (
    <StudentLayout currentApplication={currentApplication}>
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Review Your Enrollment
            </h1>
            <p className="text-gray-600">
              Please review all information carefully before submitting your enrollment
              application
            </p>
          </div>
          <Button variant="secondary" size="sm" icon={Printer} onClick={handlePrintStudentForm}>
            Print Student Form
          </Button>
        </div>

        {/* Alert */}
        {error && (
          <Alert
            variant="error"
            message={error}
            onClose={() => setError('')}
            className="mb-6"
          />
        )}
        {/* Application Status */}
        {currentApplication.status === 'submitted' && (
          <Alert
            variant="success"
            title="Application Submitted"
            message={`Your enrollment application has been submitted successfully. Reference Number: ${currentApplication.reference_number}`}
            className="mb-6"
          />
        )}

        {/* Student Information */}
        <Card
          title="Student Information"
          className="mb-6"
          action={canEditApplication ? (
            <Button
              variant="secondary"
              size="sm"
              icon={Edit}
              onClick={() => navigate('/student/enroll?edit=1&step=1')}
            >
              Edit
            </Button>
          ) : undefined}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2 mb-1">
                <User className="w-4 h-4" />
                Full Name
              </label>
              <p className="text-gray-900">
                {formatFullName(
                  studentProfile?.first_name || '',
                  studentProfile?.last_name || '',
                  studentProfile?.middle_name
                )}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">
                Student ID
              </label>
              <p className="text-gray-900">
                {studentProfile?.student_number || 'To be assigned'}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <p className="text-gray-900">{studentProfile?.email || 'N/A'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">
                Contact Number
              </label>
              <p className="text-gray-900">{studentProfile?.contact_number || 'N/A'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">
                Date of Birth
              </label>
              <p className="text-gray-900">
                {studentProfile?.date_of_birth ? formatDate(studentProfile.date_of_birth) : 'N/A'}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">Gender</label>
              <p className="text-gray-900 capitalize">
                {studentProfile?.gender || 'N/A'}
              </p>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-gray-700 mb-1">
                Address
              </label>
              <p className="text-gray-900">
                {formatAddress(
                  studentProfile?.street_address || studentProfile?.address,
                  studentProfile?.barangay,
                  studentProfile?.city,
                  studentProfile?.province,
                  studentProfile?.postal_code
                )}
              </p>
            </div>
          </div>
        </Card>

        {/* Academic Information */}
        <Card
          title="Academic Information"
          className="mb-6"
          action={canEditApplication ? (
            <Button
              variant="secondary"
              size="sm"
              icon={Edit}
              onClick={() => navigate('/student/enroll?edit=1&step=2')}
            >
              Edit
            </Button>
          ) : undefined}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-sm font-medium text-gray-700 flex items-center gap-2 mb-1">
                <GraduationCap className="w-4 h-4" />
                Student Classification
              </label>
              <p className="text-gray-900 capitalize">
                {currentApplication.student_classification?.replace('_', ' ')}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">
                Academic Standing
              </label>
              <p className="text-gray-900 capitalize">
                {currentApplication.academic_standing || 'Not recorded'}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">
                Academic Year
              </label>
              <p className="text-gray-900">
                {currentApplication.academic_year?.year_start}-{currentApplication.academic_year?.year_end}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">
                Semester
              </label>
              <p className="text-gray-900">
                {currentApplication.semester?.name}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">
                Program
              </label>
              <p className="text-gray-900">{currentApplication.program?.name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">Major</label>
              <p className="text-gray-900">{currentApplication.major || 'Not provided'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1">
                Year Level
              </label>
              <p className="text-gray-900">
                {currentApplication.year_level?.name}
              </p>
            </div>
            {hasEducationalBackground && (
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">
                  Previous School
                </label>
                <p className="text-gray-900">
                  {currentApplication.previous_school}
                </p>
              </div>
            )}
          </div>
        </Card>

        {/* Parent/Guardian Information */}
        {currentApplication.parent_guardian_name && (
          <Card
            title="Personal and Family Information"
            className="mb-6"
            action={canEditApplication ? (
              <Button
                variant="secondary"
                size="sm"
                icon={Edit}
                onClick={() => navigate('/student/enroll?edit=1&step=3')}
              >
                Edit
              </Button>
            ) : undefined}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">Permanent Address</label>
                <p className="text-gray-900">{currentApplication.permanent_address || 'Not provided'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">Religion</label>
                <p className="text-gray-900">{currentApplication.religion || 'Not provided'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">Place of Birth</label>
                <p className="text-gray-900">{currentApplication.place_of_birth || 'Not provided'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">Parents</label>
                <p className="text-gray-900">{currentApplication.parents || 'Not provided'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">Indigenous Group Member</label>
                <p className="text-gray-900">
                  {currentApplication.is_indigenous === null || currentApplication.is_indigenous === undefined
                    ? 'Not provided'
                    : currentApplication.is_indigenous
                      ? `Yes - ${currentApplication.indigenous_group || 'Group not specified'}`
                      : 'No'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">4Ps Member</label>
                <p className="text-gray-900">
                  {currentApplication.is_4ps_member === null || currentApplication.is_4ps_member === undefined
                    ? 'Not provided'
                    : currentApplication.is_4ps_member
                      ? `Yes - ${currentApplication.four_ps_inclusive_years || 'Years not provided'}`
                      : 'No'}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2 mb-1">
                  <UsersIcon className="w-4 h-4" />
                  Name
                </label>
                <p className="text-gray-900">
                  {currentApplication.parent_guardian_name}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">
                  Relationship
                </label>
                <p className="text-gray-900 capitalize">
                  {currentApplication.parent_guardian_relationship}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1">
                  Contact Number
                </label>
                <p className="text-gray-900">
                  {currentApplication.parent_guardian_contact}
                </p>
              </div>
              {currentApplication.emergency_contact_name && (
                <>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1">
                      Emergency Contact
                    </label>
                    <p className="text-gray-900">
                      {currentApplication.emergency_contact_name}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1">
                      Emergency Number
                    </label>
                    <p className="text-gray-900">
                      {currentApplication.emergency_contact_number}
                    </p>
                  </div>
                </>
              )}
            </div>
          </Card>
        )}

        {/* Educational Background */}
        {hasEducationalBackground && (
          <Card
            title="Educational Background"
            className="mb-6"
            action={canEditApplication ? (
              <Button
                variant="secondary"
                size="sm"
                icon={Edit}
                onClick={() => navigate('/student/enroll?edit=1&step=4')}
              >
                Edit
              </Button>
            ) : undefined}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {currentApplication.elementary_primary_school && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Elementary School - Primary
                  </label>
                  <p className="text-gray-900">{currentApplication.elementary_primary_school}</p>
                </div>
              )}
              {currentApplication.elementary_primary_inclusive_years && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Primary Inclusive Years
                  </label>
                  <p className="text-gray-900">{currentApplication.elementary_primary_inclusive_years}</p>
                </div>
              )}
              {currentApplication.elementary_intermediate_school && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Elementary School - Intermediate
                  </label>
                  <p className="text-gray-900">
                    {currentApplication.elementary_intermediate_school}
                  </p>
                </div>
              )}
              {currentApplication.elementary_intermediate_address && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Elementary School Address
                  </label>
                  <p className="text-gray-900">
                    {currentApplication.elementary_intermediate_address}
                  </p>
                </div>
              )}
              {currentApplication.elementary_intermediate_inclusive_years && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Elementary Inclusive Years
                  </label>
                  <p className="text-gray-900">
                    {currentApplication.elementary_intermediate_inclusive_years}
                  </p>
                </div>
              )}
              {currentApplication.junior_high_school && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Junior High School
                  </label>
                  <p className="text-gray-900">{currentApplication.junior_high_school}</p>
                </div>
              )}
              {currentApplication.junior_high_address && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Junior High School Address
                  </label>
                  <p className="text-gray-900">{currentApplication.junior_high_address}</p>
                </div>
              )}
              {currentApplication.junior_high_inclusive_years && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Junior High Inclusive Years
                  </label>
                  <p className="text-gray-900">
                    {currentApplication.junior_high_inclusive_years}
                  </p>
                </div>
              )}
              {currentApplication.senior_high_school && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Senior High School
                  </label>
                  <p className="text-gray-900">{currentApplication.senior_high_school}</p>
                </div>
              )}
              {currentApplication.senior_high_address && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Senior High School Address
                  </label>
                  <p className="text-gray-900">{currentApplication.senior_high_address}</p>
                </div>
              )}
              {currentApplication.senior_high_inclusive_years && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Senior High Inclusive Years
                  </label>
                  <p className="text-gray-900">
                    {currentApplication.senior_high_inclusive_years}
                  </p>
                </div>
              )}
              {currentApplication.previous_school && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">Previous School</label>
                  <p className="text-gray-900">{currentApplication.previous_school}</p>
                </div>
              )}
              {currentApplication.previous_school_name && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Previous School Name
                  </label>
                  <p className="text-gray-900">{currentApplication.previous_school_name}</p>
                </div>
              )}
              {currentApplication.previous_school_address && (
                <div>
                  <label className="text-sm font-medium text-gray-700 flex items-center gap-2 mb-1">
                    <School className="w-4 h-4" />
                    Previous School Address
                  </label>
                  <p className="text-gray-900">{currentApplication.previous_school_address}</p>
                </div>
              )}
              {currentApplication.last_year_level && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Last Year Level Completed
                  </label>
                  <p className="text-gray-900">
                    {currentApplication.last_year_level}
                  </p>
                </div>
              )}
              {currentApplication.last_school_year_attended && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">
                    Last School Year Attended
                  </label>
                  <p className="text-gray-900">
                    {currentApplication.last_school_year_attended}
                  </p>
                </div>
              )}
              {currentApplication.college_last_attended && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">College Last Attended</label>
                  <p className="text-gray-900">{currentApplication.college_last_attended}</p>
                </div>
              )}
              {currentApplication.remarks_honor && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1">Remarks / Honors</label>
                  <p className="text-gray-900">{currentApplication.remarks_honor}</p>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Uploaded Documents */}
        <Card
          title="Uploaded Documents"
          subtitle={`${documents.filter((d) => d.status === 'verified').length} of ${documents.length} verified`}
          className="mb-6"
          action={
            <Button
              variant="secondary"
              size="sm"
              icon={Edit}
              onClick={() => navigate('/student/requirements')}
            >
              Edit
            </Button>
          }
        >
          {documents.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No documents uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="font-medium text-gray-900">
                        {doc.requirement_definition?.name}
                      </p>
                      {doc.file_name && (
                        <p className="text-sm text-gray-500">{doc.file_name}</p>
                      )}
                    </div>
                  </div>
                  <Badge
                    variant={
                      doc.status === 'verified'
                        ? 'success'
                        : doc.status === 'rejected'
                        ? 'danger'
                        : 'warning'
                    }
                  >
                    {doc.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Selected Subjects */}
        <Card
          title="Selected Subjects"
          subtitle={`${enrolledSchedules.length} subjects • ${formatUnits(totalUnits)} total units`}
          className="mb-6"
          action={
            <Button
              variant="secondary"
              size="sm"
              icon={Edit}
              onClick={() => navigate('/student/subjects')}
            >
              Edit
            </Button>
          }
        >
          {enrolledSchedules.length === 0 ? (
            <div className="text-center py-8">
              <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No subjects selected yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {enrolledSchedules.map((schedule) => (
                <div
                  key={schedule.id}
                  className="p-4 border-2 border-gray-200 rounded-lg"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-semibold text-gray-900">
                        {schedule.subject?.description}
                      </h4>
                      <div className="flex items-center gap-3 mt-1 text-sm text-gray-600">
                        <span className="font-mono">{schedule.subject?.code}</span>
                        <span>•</span>
                        <span>{formatUnits(schedule.subject?.total_units || 0)}</span>
                        <span>•</span>
                        <Badge variant="info">{schedule.section?.name}</Badge>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Calendar className="w-4 h-4" />
                      <span>{schedule.day_of_week}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Clock className="w-4 h-4" />
                      <span>
                        {formatTimeRange(schedule.start_time, schedule.end_time)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="w-4 h-4" />
                      <span>{schedule.classroom?.room_code}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Summary */}
        <Card className="mb-8 bg-gradient-to-r from-primary-50 to-blue-50 border-primary-200">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-primary-100 rounded-lg">
              <CheckCircle2 className="w-6 h-6 text-primary-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Ready to Submit?
              </h3>
              <p className="text-gray-700 mb-4">
                Please review all the information above. Once submitted, your application
                will be reviewed by the registrar's office. You will be notified about
                the status of your enrollment.
              </p>
              <ul className="space-y-2 text-sm text-gray-600 mb-4">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>
                    {enrolledSchedules.length} subjects selected ({formatUnits(totalUnits)} units)
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span>
                    {documents.filter((d) => d.status === 'verified').length} of{' '}
                    {documents.length} documents verified
                  </span>
                </li>
              </ul>
              {documents.some((d) => d.status !== 'verified') && (
                <Alert
                  variant="warning"
                  message="Some documents are pending verification. Please wait for registrar approval before submitting."
                  className="mb-4"
                />
              )}
            </div>
          </div>
        </Card>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button
            variant="secondary"
            onClick={() => navigate('/student/subjects')}
            className="w-full sm:w-auto"
          >
            Back to Subjects
          </Button>
          <Button
            variant="primary"
            icon={Send}
            onClick={handleSubmit}
            disabled={
              currentApplication.status === 'submitted' ||
              enrolledSchedules.length === 0 ||
              documents.some((d) => d.status !== 'verified')
            }
            className="w-full sm:w-auto"
          >
            Submit Enrollment
          </Button>
        </div>

        {/* Confirmation Modal */}
        {showConfirmModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="p-3 bg-primary-100 rounded-lg">
                  <AlertCircle className="w-6 h-6 text-primary-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Confirm Submission
                  </h3>
                  <p className="text-gray-600">
                    Are you sure you want to submit your enrollment application? You
                    will not be able to make changes after submission.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <Button
                  variant="secondary"
                  onClick={() => setShowConfirmModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={confirmSubmit}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Yes, Submit'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  )
}
