import { useState, useEffect } from 'react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { Card } from '../../components/common/Card'
import { ClickableTableRow } from '../../components/common/ClickableTableRow'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { Select } from '../../components/common/Select'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import {
  getAllEnrollmentApplications,
  getEnrollmentApplicationById,
  updateEnrollmentStatus,
  verifyDocument,
  getApplicationDocuments,
  getApplicationSubjects,
} from '../../services/enrollmentService'
import { getActivePrograms, getSemesters } from '../../services/academicService'
import { getDocumentUrl } from '../../services/documentService'
import {
  Search,
  Eye,
  CheckCircle,
  Clock,
  FileText,
  BookOpen,
  X,
  Download,
  MessageSquare,
} from 'lucide-react'
import { formatFullName, formatDate, formatStatus } from '../../utils/format'
import { EnrollmentStatus } from '../../types'

export default function EnrollmentManagementPage() {
  const [applications, setApplications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Filter states
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [programFilter, setProgramFilter] = useState<string>('all')
  const [semesterFilter, setSemesterFilter] = useState<string>('all')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 10

  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false)
  const [selectedApplication, setSelectedApplication] = useState<any>(null)
  const [applicationDocuments, setApplicationDocuments] = useState<any[]>([])
  const [applicationSubjects, setApplicationSubjects] = useState<any[]>([])
  const [statusChangeModalOpen, setStatusChangeModalOpen] = useState(false)
  const [documentVerifyModalOpen, setDocumentVerifyModalOpen] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState<any>(null)

  // Form states
  const [newStatus, setNewStatus] = useState<EnrollmentStatus>('submitted')
  const [statusRemarks, setStatusRemarks] = useState('')
  const [verificationStatus, setVerificationStatus] = useState<'verified' | 'rejected' | 'needs_resubmission'>('verified')
  const [verificationFeedback, setVerificationFeedback] = useState('')
  const [processing, setProcessing] = useState(false)

  // Filter options
  const [programs, setPrograms] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])

  useEffect(() => {
    loadFilterOptions()
  }, [])

  useEffect(() => {
    loadApplications()
  }, [currentPage, statusFilter, programFilter, semesterFilter, searchTerm])

  const loadFilterOptions = async () => {
    try {
      const [programsData, semestersData] = await Promise.all([
        getActivePrograms(),
        getSemesters(),
      ])
      setPrograms(programsData)
      setSemesters(semestersData)
    } catch (err: any) {
      console.error('Error loading filter options:', err)
    }
  }

  const loadApplications = async () => {
    try {
      setLoading(true)
      const filters: any = {
        page: currentPage,
        pageSize,
      }

      if (statusFilter !== 'all') {
        filters.status = statusFilter
      }
      if (programFilter !== 'all') {
        filters.program_id = programFilter
      }
      if (semesterFilter !== 'all') {
        filters.semester_id = semesterFilter
      }
      if (searchTerm) {
        filters.search = searchTerm
      }

      const result = await getAllEnrollmentApplications(filters)
      setApplications(result.data)
      setTotalPages(result.totalPages)
      setTotalCount(result.count)
    } catch (err: any) {
      console.error('Error loading applications:', err)
      setError(err.message || 'Failed to load enrollment applications')
    } finally {
      setLoading(false)
    }
  }

  const handleViewApplication = async (application: any) => {
    try {
      setProcessing(true)
      const [fullApplication, documents, subjects] = await Promise.all([
        getEnrollmentApplicationById(application.id),
        getApplicationDocuments(application.id),
        getApplicationSubjects(application.id),
      ])

      setSelectedApplication(fullApplication)
      setApplicationDocuments(documents)
      setApplicationSubjects(subjects)
      setViewModalOpen(true)
    } catch (err: any) {
      console.error('Error loading application details:', err)
      setError(err.message || 'Failed to load application details')
    } finally {
      setProcessing(false)
    }
  }

  const handleStatusChange = (application: any) => {
    setSelectedApplication(application)
    setNewStatus(application.status)
    setStatusRemarks('')
    setStatusChangeModalOpen(true)
  }

  const handleSaveStatusChange = async () => {
    if (!selectedApplication) return

    try {
      setProcessing(true)
      setError('')

      await updateEnrollmentStatus(
        selectedApplication.id,
        newStatus,
        statusRemarks || undefined
      )

      setSuccess(`Application status updated to ${formatStatus(newStatus)}`)
      setStatusChangeModalOpen(false)
      await loadApplications()
    } catch (err: any) {
      console.error('Error updating status:', err)
      setError(err.message || 'Failed to update status')
    } finally {
      setProcessing(false)
    }
  }

  const handleVerifyDocument = (document: any) => {
    setSelectedDocument(document)
    setVerificationStatus('verified')
    setVerificationFeedback('')
    setDocumentVerifyModalOpen(true)
  }

  const handleSaveVerification = async () => {
    if (!selectedDocument) return

    try {
      setProcessing(true)
      setError('')

      await verifyDocument(
        selectedDocument.id,
        verificationStatus,
        verificationFeedback || undefined
      )

      setSuccess(`Document ${verificationStatus} successfully`)
      setDocumentVerifyModalOpen(false)

      // Reload application documents
      if (selectedApplication) {
        const documents = await getApplicationDocuments(selectedApplication.id)
        setApplicationDocuments(documents)
      }
    } catch (err: any) {
      console.error('Error verifying document:', err)
      setError(err.message || 'Failed to verify document')
    } finally {
      setProcessing(false)
    }
  }

  const handleDownloadDocument = async (document: any) => {
    try {
      const url = await getDocumentUrl(document.file_path)
      window.open(url, '_blank')
    } catch (err: any) {
      console.error('Error downloading document:', err)
      setError(err.message || 'Failed to download document')
    }
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'submitted':
      case 'for_review':
        return 'info'
      case 'approved':
      case 'officially_enrolled':
        return 'success'
      case 'rejected':
        return 'danger'
      case 'requirements_incomplete':
      case 'for_revision':
        return 'warning'
      default:
        return 'secondary'
    }
  }

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'submitted', label: 'Submitted' },
    { value: 'for_review', label: 'For Review' },
    { value: 'requirements_incomplete', label: 'Requirements Incomplete' },
    { value: 'for_revision', label: 'For Revision' },
    { value: 'approved', label: 'Approved' },
    { value: 'officially_enrolled', label: 'Officially Enrolled' },
    { value: 'rejected', label: 'Rejected' },
  ]

  const statusChangeOptions = [
    { value: 'submitted', label: 'Submitted' },
    { value: 'for_review', label: 'For Review' },
    { value: 'requirements_incomplete', label: 'Requirements Incomplete' },
    { value: 'for_revision', label: 'For Revision' },
    { value: 'approved', label: 'Approved' },
    { value: 'officially_enrolled', label: 'Officially Enrolled' },
    { value: 'rejected', label: 'Rejected' },
  ]

  return (
    <AdminLayout>
      <div>
        {/* Header */}
        <div className="mb-8">
          <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
            Enrollment Management
          </h1>
          <p className="text-gray-600">
            Review and manage student enrollment applications
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <Alert
            variant="error"
            message={error}
            onClose={() => setError('')}
            className="mb-6"
          />
        )}
        {success && (
          <Alert
            variant="success"
            message={success}
            onClose={() => setSuccess('')}
            className="mb-6"
          />
        )}

        {/* Filters */}
        <Card className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              icon={Search}
              placeholder="Search by reference number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={statusOptions}
            />
            <Select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Programs' },
                ...programs.map((p) => ({ value: p.id, label: p.code })),
              ]}
            />
            <Select
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Semesters' },
                ...semesters.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
          </div>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Applications</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{totalCount}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">For Review</p>
                <p className="text-2xl font-bold text-blue-900 mt-1">
                  {applications.filter((a) => a.status === 'submitted' || a.status === 'for_review').length}
                </p>
              </div>
              <div className="p-3 bg-orange-100 rounded-lg">
                <Clock className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Approved</p>
                <p className="text-2xl font-bold text-green-900 mt-1">
                  {applications.filter((a) => a.status === 'approved').length}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Enrolled</p>
                <p className="text-2xl font-bold text-purple-900 mt-1">
                  {applications.filter((a) => a.status === 'officially_enrolled').length}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <BookOpen className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </Card>
        </div>

        {/* Applications Table */}
        <Card
          title="Enrollment Applications"
          subtitle={`Showing ${applications.length} of ${totalCount} applications`}
        >
          {loading ? (
            <Loading message="Loading applications..." />
          ) : applications.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No applications found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Reference
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Student
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Program
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Submitted
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {applications.map((app) => (
                      <ClickableTableRow
                        key={app.id}
                        onOpen={() => handleViewApplication(app)}
                        ariaLabel={`View enrollment details for ${app.reference_number || 'application'}`}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm font-mono font-medium text-gray-900">
                            {app.reference_number}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {formatFullName(
                                app.student?.first_name,
                                app.student?.last_name,
                                app.student?.middle_name
                              )}
                            </div>
                            <div className="text-sm text-gray-500">
                              {app.student?.student_number || 'No student ID'}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {app.program?.code}
                          </div>
                          <div className="text-sm text-gray-500">
                            {app.year_level?.name} • {app.semester?.name}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge variant={getStatusBadgeVariant(app.status)}>
                            {formatStatus(app.status)}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {app.submitted_at
                            ? formatDate(app.submitted_at)
                            : 'Not submitted'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleViewApplication(app)}
                              className="text-blue-600 hover:text-blue-900"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleStatusChange(app)}
                              className="text-green-600 hover:text-green-900"
                              title="Change Status"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </ClickableTableRow>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 pt-6 border-t">
                  <div className="text-sm text-gray-700">
                    Page {currentPage} of {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </Card>

        {/* View Application Modal */}
        {viewModalOpen && selectedApplication && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-lg max-w-4xl w-full my-8">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between rounded-t-lg">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Application Details
                  </h3>
                  <p className="text-sm text-gray-600">
                    {selectedApplication.reference_number}
                  </p>
                </div>
                <button
                  onClick={() => setViewModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 max-h-[calc(100vh-200px)] overflow-y-auto">
                {/* Student Info */}
                <div className="mb-6">
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Student Information
                  </h4>
                  <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <label className="text-gray-600">Name</label>
                      <p className="text-gray-900 font-medium">
                        {formatFullName(
                          selectedApplication.student?.first_name,
                          selectedApplication.student?.last_name,
                          selectedApplication.student?.middle_name
                        )}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Student ID</label>
                      <p className="text-gray-900 font-medium">
                        {selectedApplication.student?.student_number || 'Not assigned'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Email</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.email ||
                          selectedApplication.student?.users?.email ||
                          'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Contact Number</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.contact_number || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Date of Birth</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.date_of_birth
                          ? formatDate(selectedApplication.student.date_of_birth)
                          : 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Gender</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.gender || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Civil Status</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.civil_status || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Nationality</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.nationality || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Complete Address</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.address || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">City / Municipality</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.city || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Province</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.province || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Postal Code</label>
                      <p className="text-gray-900">
                        {selectedApplication.student?.postal_code || 'Not provided'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Academic Info */}
                <div className="mb-6 border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Academic Information
                  </h4>
                  <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <label className="text-gray-600">Program</label>
                      <p className="text-gray-900 font-medium">
                        {selectedApplication.program?.name}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Major</label>
                      <p className="text-gray-900">{selectedApplication.major || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Year Level</label>
                      <p className="text-gray-900">{selectedApplication.year_level?.name}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Semester</label>
                      <p className="text-gray-900">{selectedApplication.semester?.name}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Academic Year</label>
                      <p className="text-gray-900">
                        {selectedApplication.academic_year?.year_start}-{selectedApplication.academic_year?.year_end}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Classification</label>
                      <p className="text-gray-900 capitalize">
                        {selectedApplication.student_classification?.replace('_', ' ')}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Academic Standing</label>
                      <p className="text-gray-900 capitalize">
                        {selectedApplication.academic_standing || 'Not recorded'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Total Units</label>
                      <p className="text-gray-900">{selectedApplication.total_units}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Previous School</label>
                      <p className="text-gray-900">
                        {selectedApplication.previous_school || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Previous Course / Program</label>
                      <p className="text-gray-900">
                        {selectedApplication.previous_course || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Previous School Student ID</label>
                      <p className="text-gray-900">
                        {selectedApplication.previous_student_number || 'Not provided'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Parent/Guardian and Emergency Contacts */}
                <div className="mb-6 border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Additional Personal Information</h4>
                  <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <label className="text-gray-600">Permanent Address</label>
                      <p className="text-gray-900">{selectedApplication.permanent_address || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Religion</label>
                      <p className="text-gray-900">{selectedApplication.religion || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Place of Birth</label>
                      <p className="text-gray-900">{selectedApplication.place_of_birth || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Parents</label>
                      <p className="text-gray-900">{selectedApplication.parents || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Indigenous Group Member</label>
                      <p className="text-gray-900">
                        {selectedApplication.is_indigenous === null || selectedApplication.is_indigenous === undefined
                          ? 'Not provided'
                          : selectedApplication.is_indigenous
                            ? `Yes - ${selectedApplication.indigenous_group || 'Group not specified'}`
                            : 'No'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">4Ps Member</label>
                      <p className="text-gray-900">
                        {selectedApplication.is_4ps_member === null || selectedApplication.is_4ps_member === undefined
                          ? 'Not provided'
                          : selectedApplication.is_4ps_member ? 'Yes' : 'No'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mb-6 border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Parent / Guardian and Emergency Contacts
                  </h4>
                  <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <label className="text-gray-600">Parent / Guardian Name</label>
                      <p className="text-gray-900">
                        {selectedApplication.parent_guardian_name || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Relationship</label>
                      <p className="text-gray-900">
                        {selectedApplication.parent_guardian_relationship || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Parent / Guardian Contact Number</label>
                      <p className="text-gray-900">
                        {selectedApplication.parent_guardian_contact || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Parent / Guardian Address</label>
                      <p className="text-gray-900">
                        {selectedApplication.parent_guardian_address || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Emergency Contact Person</label>
                      <p className="text-gray-900">
                        {selectedApplication.emergency_contact_name || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Emergency Contact Number</label>
                      <p className="text-gray-900">
                        {selectedApplication.emergency_contact_number || 'Not provided'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Educational Background */}
                <div className="mb-6 border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Educational Background
                  </h4>
                  <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <label className="text-gray-600">Elementary School - Primary</label>
                      <p className="text-gray-900">{selectedApplication.elementary_primary_school || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Primary Inclusive Years</label>
                      <p className="text-gray-900">{selectedApplication.elementary_primary_inclusive_years || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Elementary School - Intermediate</label>
                      <p className="text-gray-900">
                        {selectedApplication.elementary_intermediate_school || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Elementary School Address</label>
                      <p className="text-gray-900">
                        {selectedApplication.elementary_intermediate_address || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Elementary Inclusive Years</label>
                      <p className="text-gray-900">
                        {selectedApplication.elementary_intermediate_inclusive_years || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Junior High School</label>
                      <p className="text-gray-900">
                        {selectedApplication.junior_high_school || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Junior High School Address</label>
                      <p className="text-gray-900">
                        {selectedApplication.junior_high_address || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Junior High Inclusive Years</label>
                      <p className="text-gray-900">
                        {selectedApplication.junior_high_inclusive_years || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Senior High School</label>
                      <p className="text-gray-900">
                        {selectedApplication.senior_high_school || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Senior High School Address</label>
                      <p className="text-gray-900">
                        {selectedApplication.senior_high_address || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Senior High Inclusive Years</label>
                      <p className="text-gray-900">
                        {selectedApplication.senior_high_inclusive_years || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Previous School Name</label>
                      <p className="text-gray-900">
                        {selectedApplication.previous_school_name || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Previous School Address</label>
                      <p className="text-gray-900">
                        {selectedApplication.previous_school_address || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Last Year Level Attended</label>
                      <p className="text-gray-900">
                        {selectedApplication.last_year_level || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">Previous Academic Year</label>
                      <p className="text-gray-900">
                        {selectedApplication.previous_academic_year || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <label className="text-gray-600">College Last Attended</label>
                      <p className="text-gray-900">{selectedApplication.college_last_attended || 'Not provided'}</p>
                    </div>
                    <div>
                      <label className="text-gray-600">Remarks / Honors</label>
                      <p className="text-gray-900">{selectedApplication.remarks_honor || 'Not provided'}</p>
                    </div>
                  </div>
                </div>

                {/* Documents */}
                <div className="mb-6 border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Uploaded Documents ({applicationDocuments.length})
                  </h4>
                  {applicationDocuments.length === 0 ? (
                    <p className="text-sm text-gray-600">No documents uploaded</p>
                  ) : (
                    <div className="space-y-2">
                      {applicationDocuments.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {doc.requirement?.name}
                            </p>
                            <p className="text-xs text-gray-600">
                              Uploaded: {formatDate(doc.submitted_at)}
                            </p>
                            {doc.remarks && (
                              <p className="text-xs text-gray-600 mt-1">
                                Remarks: {doc.remarks}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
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
                            <button
                              onClick={() => handleDownloadDocument(doc)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Download"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            {doc.status !== 'verified' && (
                              <button
                                onClick={() => handleVerifyDocument(doc)}
                                className="text-green-600 hover:text-green-900"
                                title="Verify"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Subjects */}
                <div className="border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Selected Subjects ({applicationSubjects.length})
                  </h4>
                  {applicationSubjects.length === 0 ? (
                    <p className="text-sm text-gray-600">No subjects selected</p>
                  ) : (
                    <div className="space-y-2">
                      {applicationSubjects.map((sub) => (
                        <div
                          key={sub.id}
                          className="p-3 bg-gray-50 rounded-lg text-sm"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium text-gray-900">
                                {sub.class_schedule?.subject?.description}
                              </p>
                              <p className="text-gray-600">
                                {sub.class_schedule?.subject?.code} •{' '}
                                {sub.class_schedule?.subject?.total_units} units
                              </p>
                            </div>
                            <Badge variant="info">
                              {sub.class_schedule?.section?.name}
                            </Badge>
                          </div>
                          <p className="text-gray-600 mt-1">
                            {sub.class_schedule?.day_of_week} •{' '}
                            {sub.class_schedule?.start_time} - {sub.class_schedule?.end_time} •{' '}
                            {sub.class_schedule?.classroom?.room_code}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t px-6 py-4 flex justify-end gap-3 bg-gray-50 rounded-b-lg">
                <Button
                  variant="secondary"
                  onClick={() => setViewModalOpen(false)}
                >
                  Close
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setViewModalOpen(false)
                    handleStatusChange(selectedApplication)
                  }}
                >
                  Change Status
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Status Change Modal */}
        {statusChangeModalOpen && selectedApplication && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Change Application Status
                </h3>
                <button
                  onClick={() => setStatusChangeModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <p className="text-sm text-gray-600 mb-2">
                    Application: <strong>{selectedApplication.reference_number}</strong>
                  </p>
                  <p className="text-sm text-gray-600">
                    Current Status:{' '}
                    <Badge variant={getStatusBadgeVariant(selectedApplication.status)}>
                      {formatStatus(selectedApplication.status)}
                    </Badge>
                  </p>
                </div>
                <Select
                  label="New Status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as EnrollmentStatus)}
                  options={statusChangeOptions}
                  required
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Remarks (Optional)
                  </label>
                  <textarea
                    value={statusRemarks}
                    onChange={(e) => setStatusRemarks(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    rows={3}
                    placeholder="Add any comments or instructions for the student..."
                  />
                </div>
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setStatusChangeModalOpen(false)}
                  disabled={processing}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleSaveStatusChange}
                  disabled={processing}
                >
                  {processing ? 'Saving...' : 'Update Status'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Document Verify Modal */}
        {documentVerifyModalOpen && selectedDocument && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Verify Document
                </h3>
                <button
                  onClick={() => setDocumentVerifyModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {selectedDocument.requirement?.name}
                  </p>
                  <p className="text-sm text-gray-600">
                    File: {selectedDocument.file_name}
                  </p>
                </div>
                <Select
                  label="Verification Status"
                  value={verificationStatus}
                  onChange={(e) =>
                    setVerificationStatus(
                      e.target.value as 'verified' | 'rejected' | 'needs_resubmission'
                    )
                  }
                  options={[
                    { value: 'verified', label: 'Verified' },
                    { value: 'rejected', label: 'Rejected' },
                    { value: 'needs_resubmission', label: 'Needs Resubmission' },
                  ]}
                  required
                />
                {verificationStatus !== 'verified' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Feedback / Reason
                    </label>
                    <textarea
                      value={verificationFeedback}
                      onChange={(e) => setVerificationFeedback(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      rows={3}
                      placeholder="Explain why the document is rejected or needs resubmission..."
                      required
                    />
                  </div>
                )}
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setDocumentVerifyModalOpen(false)}
                  disabled={processing}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleSaveVerification}
                  disabled={processing}
                >
                  {processing ? 'Saving...' : 'Save Verification'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
