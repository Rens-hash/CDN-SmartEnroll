import { Link } from 'react-router-dom'
import { StudentLayout } from '../../components/student/StudentLayout'
import { StatCard } from '../../components/student/StatCard'
import { EnrollmentProgressTracker } from '../../components/student/EnrollmentProgressTracker'
import { Card } from '../../components/common/Card'
import { Button } from '../../components/common/Button'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import { useProfile } from '../../hooks/useProfile'
import { useEnrollment } from '../../hooks/useEnrollment'
import { isEnrollmentFormComplete } from '../../services/enrollmentService'
import { 
  FileText, 
  Calendar, 
  BookOpen, 
  Clock,
  TrendingUp,
  UserRound,
} from 'lucide-react'
import {
  formatAcademicYear,
  formatDate,
  formatEnrollmentStatus,
  formatFullName,
} from '../../utils/format'
import { isStudentProfileComplete } from '../../utils/studentProfile'

export default function StudentDashboard() {
  const { profile, loading: profileLoading } = useProfile()
  const { 
    currentApplication, 
    enrollmentPeriod, 
    statistics, 
    loading: enrollmentLoading,
    canEnroll,
    hasActiveEnrollment
  } = useEnrollment()

  if (profileLoading || enrollmentLoading) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Loading fullScreen message="Loading dashboard..." />
      </StudentLayout>
    )
  }

  const studentProfile = profile && 'student_number' in profile ? profile : null
  const profileComplete = isStudentProfileComplete(studentProfile)
  const studentName = studentProfile
    ? formatFullName(studentProfile.first_name, studentProfile.last_name, studentProfile.middle_name)
    : 'Student'

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'officially_enrolled':
      case 'approved':
        return 'success'
      case 'submitted':
      case 'under_review':
        return 'info'
      case 'in_progress':
        return 'warning'
      case 'requirements_incomplete':
      case 'for_revision':
      case 'rejected':
        return 'danger'
      default:
        return 'gray'
    }
  }

  const hasRequiredDocuments = statistics.completedRequirements === statistics.totalRequirements && statistics.totalRequirements > 0
  const hasSelectedSubjects = statistics.totalSubjects > 0
  const enrollmentFormComplete = isEnrollmentFormComplete(currentApplication)
  const enrollmentAction = !profileComplete
    ? null
    : !currentApplication
    ? canEnroll
      ? {
          href: '/student/enroll',
          title: 'Start Enrollment',
          description: 'Begin your enrollment for this semester',
        }
      : null
    : currentApplication.status === 'for_revision'
    ? {
        href: '/student/enroll',
        title: 'Revise Application',
        description: 'Update the information requested by the registrar',
      }
    : currentApplication.status === 'in_progress'
    ? enrollmentFormComplete
      ? {
          href: '/student/requirements',
          title: 'Continue Requirements',
          description: 'Upload required documents for your application',
        }
      : {
          href: '/student/enroll',
          title: 'Continue Enrollment',
          description: 'Complete your enrollment application',
        }
    : currentApplication.status === 'requirements_incomplete'
    ? {
        href: '/student/requirements',
        title: 'Upload Requirements',
        description: 'Complete the outstanding document requirements',
      }
    : null

  const activePeriodMessage = enrollmentPeriod
    ? `Enrollment for ${
        enrollmentPeriod.academic_year
          ? formatAcademicYear(
              enrollmentPeriod.academic_year.year_start,
              enrollmentPeriod.academic_year.year_end
            )
          : 'the current academic year'
      } ${enrollmentPeriod.semester?.name || 'semester'} is open from ${formatDate(
        enrollmentPeriod.opening_date
      )} to ${formatDate(enrollmentPeriod.closing_date)}.`
    : ''

  return (
    <StudentLayout currentApplication={currentApplication}>
      {/* Welcome Section */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="mb-2 text-2xl font-bold text-gray-900">
            Welcome back, {studentName}!
          </h2>
          <p className="text-gray-600">Track your enrollment progress and manage your application</p>
        </div>
        <Link to="/student/profile" className="shrink-0">
          <Button variant="outline" icon={UserRound}>
            {profileComplete ? 'Edit Profile' : 'Complete Profile'}
          </Button>
        </Link>
      </div>

      {!profileComplete && (
        <Alert
          variant="warning"
          title="Complete your profile before enrolling"
          message="Add your personal information and address to continue to enrollment."
          className="mb-6"
        />
      )}

      {/* Enrollment Period Alert */}
      {enrollmentPeriod && (
        <Alert
          variant="info"
          title="Enrollment Period"
          message={activePeriodMessage}
          className="mb-6"
        />
      )}

      {!canEnroll && !hasActiveEnrollment && (
        <Alert
          variant="warning"
          title="Enrollment Not Available"
          message="There is no active enrollment period at this time. Please check back later or contact the registrar's office."
          className="mb-6"
        />
      )}

      {/* Enrollment Status Card */}
      {currentApplication ? (
        <Card className="mb-8 bg-gradient-to-r from-primary-50 to-blue-50 border-primary-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Enrollment Status</h3>
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <Badge variant={getStatusBadgeVariant(currentApplication.status)}>
                  {formatEnrollmentStatus(currentApplication.status)}
                </Badge>
                {currentApplication.reference_number && (
                  <span className="text-sm text-gray-600">
                    Reference: <span className="font-mono font-medium">{currentApplication.reference_number}</span>
                  </span>
                )}
              </div>
              {currentApplication.academic_year && currentApplication.semester && (
                <p className="text-sm text-gray-600">
                  {formatAcademicYear(currentApplication.academic_year.year_start, currentApplication.academic_year.year_end)} • {currentApplication.semester.name}
                </p>
              )}
              {currentApplication.program && (
                <p className="text-sm text-gray-600 mt-1">
                  {currentApplication.program.name} - Year {currentApplication.year_level?.level}
                </p>
              )}
            </div>
            {currentApplication.status === 'in_progress' && (
              <Link to={enrollmentFormComplete ? '/student/requirements' : '/student/enroll'}>
                <Button variant="primary">
                  {enrollmentFormComplete ? 'Continue Requirements' : 'Continue Enrollment'}
                </Button>
              </Link>
            )}
            {currentApplication.status === 'for_revision' && (
              <Link to="/student/enroll">
                <Button variant="primary">
                  Revise Application
                </Button>
              </Link>
            )}
            {currentApplication.status === 'requirements_incomplete' && (
              <Link to="/student/requirements">
                <Button variant="primary">Upload Requirements</Button>
              </Link>
            )}
          </div>
        </Card>
      ) : (
        canEnroll && profileComplete && (
          <Card className="mb-8 bg-gradient-to-r from-primary-50 to-blue-50 border-primary-200">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Start Your Enrollment</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Begin your enrollment application for the current academic year.
                </p>
              </div>
              <Link to="/student/enroll">
                <Button variant="primary">
                  Start Enrollment
                </Button>
              </Link>
            </div>
          </Card>
        )
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={FileText}
          iconBgColor="bg-blue-100"
          iconColor="text-blue-600"
          label="Requirements"
          value={`${statistics.completedRequirements}/${statistics.totalRequirements}`}
        />

        <StatCard
          icon={BookOpen}
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
          label="Subjects"
          value={statistics.totalSubjects}
        />

        <StatCard
          icon={Clock}
          iconBgColor="bg-yellow-100"
          iconColor="text-yellow-600"
          label="Total Units"
          value={statistics.totalUnits}
        />

        <StatCard
          icon={TrendingUp}
          iconBgColor="bg-purple-100"
          iconColor="text-purple-600"
          label="Progress"
          value={`${statistics.progress}%`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Enrollment Progress */}
        {currentApplication && (
          <div className="lg:col-span-2">
            <Card title="Enrollment Progress" subtitle="Track your application status">
              <EnrollmentProgressTracker
                currentStatus={currentApplication.status}
                hasRequiredDocuments={hasRequiredDocuments}
                hasSelectedSubjects={hasSelectedSubjects}
              />
            </Card>
          </div>
        )}

        {/* Quick Actions */}
        {profileComplete && (
          <Card title="Quick Actions" subtitle="Common tasks">
            <div className="space-y-3">
              {enrollmentAction && (
                <Link to={enrollmentAction.href}>
                  <div className="p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors cursor-pointer">
                    <div className="flex items-start">
                      <FileText className="w-6 h-6 text-primary-600 mr-3 flex-shrink-0" />
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">
                          {enrollmentAction.title}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {enrollmentAction.description}
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              )}

              <Link to="/student/requirements">
                <div className="p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors cursor-pointer">
                  <div className="flex items-start">
                    <Calendar className="w-6 h-6 text-primary-600 mr-3 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-1">Upload Requirements</h4>
                      <p className="text-sm text-gray-600">Submit required documents</p>
                    </div>
                  </div>
                </div>
              </Link>

              <Link to="/student/subjects">
                <div className="p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors cursor-pointer">
                  <div className="flex items-start">
                    <BookOpen className="w-6 h-6 text-primary-600 mr-3 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-1">Select Subjects</h4>
                      <p className="text-sm text-gray-600">Choose your classes and schedules</p>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          </Card>
        )}
      </div>

      {/* Important Notice */}
      {currentApplication?.status === 'requirements_incomplete' && (
        <div className="mt-8">
          <Alert
            variant="warning"
            title="Action Required"
            message="Your enrollment application has incomplete requirements. Please upload all required documents to proceed with your application."
          />
        </div>
      )}

      {currentApplication?.status === 'for_revision' && currentApplication.approval_remarks && (
        <div className="mt-8">
          <Alert
            variant="error"
            title="Revision Required"
            message={currentApplication.approval_remarks}
          />
        </div>
      )}

      {currentApplication?.status === 'approved' && (
        <div className="mt-8">
          <Alert
            variant="success"
            title="Application Approved!"
            message="Your enrollment application has been approved. Please wait for the registrar to confirm your official enrollment."
          />
        </div>
      )}

      {currentApplication?.status === 'officially_enrolled' && (
        <div className="mt-8">
          <Alert
            variant="success"
            title="Officially Enrolled!"
            message="Congratulations! You are now officially enrolled for this semester."
          />
        </div>
      )}
    </StudentLayout>
  )
}
