import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { useAuth } from '../../lib/AuthContext'
import { Card } from '../../components/common/Card'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import {
  getAdminDashboardStats,
  getRecentEnrollments,
  getPendingDocuments,
  getProgramEnrollmentDistribution,
  getYearLevelDistribution,
  getClassificationDistribution,
} from '../../services/adminService'
import {
  Users,
  FileText,
  CheckCircle2,
  Clock,
  School,
  AlertCircle,
} from 'lucide-react'
import { formatFullName, formatDate, formatStatus } from '../../utils/format'

interface DashboardStats {
  totalStudents: number
  totalApplications: number
  pendingDocuments: number
  totalPrograms: number
  statusCounts: {
    in_progress: number
    submitted: number
    under_review: number
    requirements_incomplete: number
    for_revision: number
    approved: number
    officially_enrolled: number
    rejected: number
  }
  activeEnrollmentPeriod: any
}

export default function AdminDashboard() {
  const { role } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentEnrollments, setRecentEnrollments] = useState<any[]>([])
  const [pendingDocs, setPendingDocs] = useState<any[]>([])
  const [programDistribution, setProgramDistribution] = useState<any[]>([])
  const [yearLevelDistribution, setYearLevelDistribution] = useState<any[]>([])
  const [classificationDistribution, setClassificationDistribution] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      setError('')

      const [
        statsData,
        enrollments,
        documents,
        programs,
        yearLevels,
        classifications,
      ] = await Promise.all([
        getAdminDashboardStats(),
        getRecentEnrollments(5),
        getPendingDocuments(5),
        getProgramEnrollmentDistribution(),
        getYearLevelDistribution(),
        getClassificationDistribution(),
      ])

      setStats(statsData)
      setRecentEnrollments(enrollments)
      setPendingDocs(documents)
      setProgramDistribution(programs)
      setYearLevelDistribution(yearLevels)
      setClassificationDistribution(classifications)
    } catch (err: any) {
      console.error('Error loading dashboard:', err)
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <Loading fullScreen message="Loading dashboard..." />
      </AdminLayout>
    )
  }

  if (error) {
    return (
      <AdminLayout>
        <Alert variant="error" message={error} />
      </AdminLayout>
    )
  }

  if (!stats) return null

  const StatCard = ({
    title,
    value,
    icon: Icon,
    color,
    subtitle,
  }: {
    title: string
    value: number | string
    icon: any
    color: string
    subtitle?: string
  }) => (
    <Card className="bg-white">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </Card>
  )

  return (
    <AdminLayout>
      <div>
        {/* Header */}
        <div className="mb-8">
          <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
            {role === 'registrar' ? 'Registrar Dashboard' : 'Dashboard'}
          </h1>
          <p className="text-gray-600">
            Welcome to the SMART ENROLL {role === 'registrar' ? 'Registrar' : 'Admin'} Portal
          </p>
        </div>

        {/* Enrollment Period Alert */}
        {stats.activeEnrollmentPeriod ? (
          <Alert
            variant="info"
            title="Active Enrollment Period"
            message={`${stats.activeEnrollmentPeriod.semester?.name} ${stats.activeEnrollmentPeriod.academic_year?.year_start}-${stats.activeEnrollmentPeriod.academic_year?.year_end} - ${formatDate(stats.activeEnrollmentPeriod.opening_date)} to ${formatDate(stats.activeEnrollmentPeriod.closing_date)}`}
            className="mb-6"
          />
        ) : (
          <Alert
            variant="warning"
            title="No Active Enrollment Period"
            message={
              role === 'registrar'
                ? 'Enrollment is currently closed. Contact an administrator to configure the enrollment period.'
                : 'Please configure an enrollment period to allow students to enroll.'
            }
            className="mb-6"
          />
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Students"
            value={stats.totalStudents}
            icon={Users}
            color="bg-gradient-to-br from-blue-500 to-blue-600"
            subtitle="Registered student profiles"
          />
          <StatCard
            title="Total Applications"
            value={stats.totalApplications}
            icon={FileText}
            color="bg-gradient-to-br from-purple-500 to-purple-600"
            subtitle="All enrollment applications"
          />
          <StatCard
            title="Pending Documents"
            value={stats.pendingDocuments}
            icon={Clock}
            color="bg-gradient-to-br from-orange-500 to-orange-600"
            subtitle="Awaiting verification"
          />
          <StatCard
            title="Active Programs"
            value={stats.totalPrograms}
            icon={School}
            color="bg-gradient-to-br from-green-500 to-green-600"
            subtitle="Available programs"
          />
        </div>

        {/* Application Status Overview */}
        <Card title="Application Status Overview" className="mb-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <p className="text-2xl font-bold text-yellow-700">
                {stats.statusCounts.in_progress}
              </p>
              <p className="text-sm text-yellow-600 mt-1">In Progress</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-700">
                {stats.statusCounts.submitted}
              </p>
              <p className="text-sm text-blue-600 mt-1">Submitted</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-700">
                {stats.statusCounts.approved}
              </p>
              <p className="text-sm text-green-600 mt-1">Approved</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <p className="text-2xl font-bold text-purple-700">
                {stats.statusCounts.officially_enrolled}
              </p>
              <p className="text-sm text-purple-600 mt-1">Enrolled</p>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Program Distribution */}
          <Card
            title="Program Distribution"
            subtitle="Enrollment by program"
          >
            {programDistribution.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No enrollment data available
              </div>
            ) : (
              <div className="space-y-3">
                {programDistribution.slice(0, 5).map((program, index) => {
                  const maxCount = programDistribution[0]?.count || 1
                  const percentage = (program.count / maxCount) * 100
                  return (
                    <div key={index}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700">
                          {program.code}
                        </span>
                        <span className="text-sm text-gray-600">
                          {program.count} students
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-primary-600 h-2 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {/* Year Level Distribution */}
          <Card
            title="Year Level Distribution"
            subtitle="Students by year level"
          >
            {yearLevelDistribution.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No enrollment data available
              </div>
            ) : (
              <div className="space-y-3">
                {yearLevelDistribution.map((yearLevel, index) => {
                  const total = yearLevelDistribution.reduce(
                    (sum, yl) => sum + yl.count,
                    0
                  )
                  const percentage = (yearLevel.count / total) * 100
                  return (
                    <div key={index}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700">
                          {yearLevel.name}
                        </span>
                        <span className="text-sm text-gray-600">
                          {yearLevel.count} ({percentage.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Student Classification */}
        {classificationDistribution.length > 0 && (
          <Card
            title="Student Classification"
            subtitle="Enrollment by student type"
            className="mb-8"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {classificationDistribution.map((classification, index) => (
                <div
                  key={index}
                  className="text-center p-4 bg-gray-50 rounded-lg"
                >
                  <p className="text-2xl font-bold text-gray-900">
                    {classification.count}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {classification.name}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Enrollments */}
          <Card
            title="Recent Enrollments"
            subtitle="Latest enrollment applications"
            action={
              <Link
                to="/admin/enrollments"
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                View all
              </Link>
            }
          >
            {recentEnrollments.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No recent enrollments
              </div>
            ) : (
              <div className="space-y-3">
                {recentEnrollments.map((enrollment) => (
                  <div
                    key={enrollment.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        {formatFullName(
                          enrollment.student?.first_name,
                          enrollment.student?.last_name,
                          enrollment.student?.middle_name
                        )}
                      </p>
                      <p className="text-sm text-gray-600">
                        {enrollment.program?.code} •{' '}
                        {formatDate(enrollment.created_at)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        enrollment.status === 'approved'
                          ? 'success'
                          : enrollment.status === 'submitted'
                          ? 'info'
                          : enrollment.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                      }
                    >
                      {formatStatus(enrollment.status)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Pending Document Verifications */}
          <Card
            title="Pending Documents"
            subtitle="Documents awaiting verification"
            action={
              <Link
                to="/admin/enrollments"
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                View all
              </Link>
            }
          >
            {pendingDocs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-2" />
                <p>All documents verified!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-start gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {formatFullName(
                          doc.student?.first_name,
                          doc.student?.last_name,
                          doc.student?.middle_name
                        )}
                      </p>
                      <p className="text-sm text-gray-600">
                        {doc.requirement?.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        Uploaded {formatDate(doc.submitted_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AdminLayout>
  )
}

