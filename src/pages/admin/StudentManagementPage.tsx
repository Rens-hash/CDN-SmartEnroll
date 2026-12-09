import { useState, useEffect } from 'react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { Card } from '../../components/common/Card'
import { ClickableTableRow } from '../../components/common/ClickableTableRow'
import { Button } from '../../components/common/Button'
import { Input } from '../../components/common/Input'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import {
  getStudentsPaginated,
  getStudentById,
  getStudentEnrollments,
  activateStudent,
  deactivateStudent,
  assignStudentNumber,
  generateStudentNumber,
  updateStudentInfo,
} from '../../services/userService'
import {
  Search,
  UserPlus,
  Edit,
  Eye,
  CheckCircle,
  XCircle,
  Hash,
  X,
  Save,
  Printer,
} from 'lucide-react'
import { formatFullName, formatDate } from '../../utils/format'
import { printStudentInformationForm } from '../../services/reportService'
import { getEnrolledSubjects } from '../../services/scheduleService'
import { ClassSchedule } from '../../types'

export default function StudentManagementPage() {

  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const pageSize = 10

  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [assignNumberModalOpen, setAssignNumberModalOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<any>(null)
  const [studentEnrollments, setStudentEnrollments] = useState<any[]>([])

  // Form states
  const [editForm, setEditForm] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    email: '',
    contact_number: '',
    date_of_birth: '',
  })
  const [studentNumber, setStudentNumber] = useState('')
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    loadStudents()
  }, [currentPage, searchTerm])

  const loadStudents = async () => {
    try {
      setLoading(true)
      const result = await getStudentsPaginated(currentPage, pageSize, {
        search: searchTerm || undefined,
      })
      setStudents(result.data)
      setTotalPages(result.totalPages)
      setTotalCount(result.count)
    } catch (err: any) {
      console.error('Error loading students:', err)
      setError(err.message || 'Failed to load students')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1) // Reset to first page on search
  }

  const handleViewStudent = async (student: any) => {
    try {
      setProcessing(true)
      const studentDetails = await getStudentById(student.id)
      const enrollments = await getStudentEnrollments(student.id)
      setSelectedStudent(studentDetails)
      setStudentEnrollments(enrollments)
      setViewModalOpen(true)
    } catch (err: any) {
      console.error('Error loading student details:', err)
      setError(err.message || 'Failed to load student details')
    } finally {
      setProcessing(false)
    }
  }

  const handlePrintStudentForm = async () => {
    if (!selectedStudent) return

    try {
      const enrollment = studentEnrollments[0]
      const subjects = enrollment ? await getEnrolledSubjects(enrollment.id) : []
      const schedules = subjects
        .map((item: { class_schedule: ClassSchedule | null }) => item.class_schedule)
        .filter((schedule): schedule is ClassSchedule => Boolean(schedule))
      printStudentInformationForm(
        selectedStudent,
        enrollment,
        'Guidance Office Copy',
        schedules
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to print student information')
    }
  }

  const handleEditStudent = (student: any) => {
    setSelectedStudent(student)
    setEditForm({
      first_name: student.first_name || '',
      middle_name: student.middle_name || '',
      last_name: student.last_name || '',
      email: student.email || '',
      contact_number: student.contact_number || '',
      date_of_birth: student.date_of_birth || '',
    })
    setEditModalOpen(true)
  }

  const handleSaveEdit = async () => {
    if (!selectedStudent) return

    try {
      setProcessing(true)
      setError('')

      await updateStudentInfo(selectedStudent.id, editForm)

      setSuccess('Student information updated successfully!')
      setEditModalOpen(false)
      await loadStudents()
    } catch (err: any) {
      console.error('Error updating student:', err)
      setError(err.message || 'Failed to update student')
    } finally {
      setProcessing(false)
    }
  }

  const handleAssignNumber = async (student: any) => {
    try {
      const currentYear = new Date().getFullYear()
      const generatedNumber = await generateStudentNumber(currentYear)
      setStudentNumber(generatedNumber)
      setSelectedStudent(student)
      setAssignNumberModalOpen(true)
    } catch (err: any) {
      console.error('Error generating student ID:', err)
      setError(err.message || 'Failed to generate student ID')
    }
  }

  const handleSaveStudentNumber = async () => {
    if (!selectedStudent || !studentNumber) return

    try {
      setProcessing(true)
      setError('')

      await assignStudentNumber(selectedStudent.id, studentNumber)

      setSuccess(`Student ID ${studentNumber} assigned successfully!`)
      setAssignNumberModalOpen(false)
      await loadStudents()
    } catch (err: any) {
      console.error('Error assigning student ID:', err)
      setError(err.message || 'Failed to assign student ID')
    } finally {
      setProcessing(false)
    }
  }

  const handleToggleStatus = async (student: any) => {
    if (
      !confirm(
        `Are you sure you want to ${student.is_active ? 'deactivate' : 'activate'} this student account?`
      )
    )
      return

    try {
      setProcessing(true)
      setError('')

      if (student.is_active) {
        await deactivateStudent(student.user_id)
      } else {
        await activateStudent(student.user_id)
      }

      setSuccess(
        `Student account ${student.is_active ? 'deactivated' : 'activated'} successfully!`
      )
      await loadStudents()
    } catch (err: any) {
      console.error('Error toggling student status:', err)
      setError(err.message || 'Failed to update student status')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <AdminLayout>
      <div>
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Student Management
            </h1>
            <p className="text-gray-600">
              Manage student accounts and information
            </p>
          </div>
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

        {/* Search and Filters */}
        <Card className="mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                icon={Search}
                placeholder="Search by name, email, or student ID..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
          </div>
        </Card>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {totalCount}
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <UserPlus className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Accounts</p>
                <p className="text-2xl font-bold text-green-900 mt-1">
                  {students.filter((s) => s.is_active).length}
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
                <p className="text-sm font-medium text-gray-600">Inactive Accounts</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {students.filter((s) => !s.is_active).length}
                </p>
              </div>
              <div className="p-3 bg-gray-100 rounded-lg">
                <XCircle className="w-6 h-6 text-gray-600" />
              </div>
            </div>
          </Card>
        </div>

        {/* Students Table */}
        <Card title="Students" subtitle={`Showing ${students.length} of ${totalCount} students`}>
          {loading ? (
            <Loading message="Loading students..." />
          ) : students.length === 0 ? (
            <div className="text-center py-12">
              <UserPlus className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No students found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Student
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Student ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Contact
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Registered
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {students.map((student) => (
                      <ClickableTableRow
                        key={student.id}
                        onOpen={() => handleViewStudent(student)}
                        ariaLabel={`View details for ${formatFullName(
                          student.first_name,
                          student.last_name,
                          student.middle_name
                        )}`}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {formatFullName(
                                student.first_name,
                                student.last_name,
                                student.middle_name
                              )}
                            </div>
                            <div className="text-sm text-gray-500">
                              {student.users?.email || student.email}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {student.student_number ? (
                            <span className="text-sm font-mono text-gray-900">
                              {student.student_number}
                            </span>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={Hash}
                              onClick={() => handleAssignNumber(student)}
                            >
                              Assign
                            </Button>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {student.contact_number || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge
                            variant={student.is_active ? 'success' : 'danger'}
                          >
                            {student.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(student.users?.created_at || student.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleViewStudent(student)}
                              className="text-blue-600 hover:text-blue-900"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEditStudent(student)}
                              className="text-green-600 hover:text-green-900"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleToggleStatus(student)}
                              className={`${
                                student.is_active
                                  ? 'text-orange-600 hover:text-orange-900'
                                  : 'text-green-600 hover:text-green-900'
                              }`}
                              title={student.is_active ? 'Deactivate' : 'Activate'}
                            >
                              {student.is_active ? (
                                <XCircle className="w-4 h-4" />
                              ) : (
                                <CheckCircle className="w-4 h-4" />
                              )}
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
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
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

        {/* View Student Modal */}
        {viewModalOpen && selectedStudent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Student Details
                </h3>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={Printer}
                    onClick={handlePrintStudentForm}
                  >
                    Print Form
                  </Button>
                  <button
                    onClick={() => setViewModalOpen(false)}
                    aria-label="Close student details"
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="p-6">
                <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Full Name</label>
                    <p className="text-gray-900 mt-1">
                      {formatFullName(
                        selectedStudent.first_name,
                        selectedStudent.last_name,
                        selectedStudent.middle_name
                      )}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Student ID
                    </label>
                    <p className="text-gray-900 mt-1 font-mono">
                      {selectedStudent.student_number || 'Not assigned'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Email</label>
                    <p className="text-gray-900 mt-1">
                      {selectedStudent.users?.email || selectedStudent.email}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Phone</label>
                    <p className="text-gray-900 mt-1">
                      {selectedStudent.contact_number || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Date of Birth
                    </label>
                    <p className="text-gray-900 mt-1">
                      {selectedStudent.date_of_birth
                        ? formatDate(selectedStudent.date_of_birth)
                        : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Gender</label>
                    <p className="text-gray-900 mt-1 capitalize">
                      {selectedStudent.gender || 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Enrollment History
                  </h4>
                  {studentEnrollments.length === 0 ? (
                    <p className="text-gray-600 text-sm">No enrollment records found</p>
                  ) : (
                    <div className="space-y-2">
                      {studentEnrollments.map((enrollment) => (
                        <div
                          key={enrollment.id}
                          className="p-3 bg-gray-50 rounded-lg flex items-center justify-between"
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {enrollment.program?.name}
                            </p>
                            <p className="text-xs text-gray-600">
                              {enrollment.academic_year?.year_start}-{enrollment.academic_year?.year_end} •{' '}
                              {enrollment.semester?.name}
                            </p>
                          </div>
                          <Badge
                            variant={
                              enrollment.status === 'officially_enrolled'
                                ? 'success'
                                : 'info'
                            }
                          >
                            {enrollment.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Student Modal */}
        {editModalOpen && selectedStudent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Edit Student Information
                </h3>
                <button
                  onClick={() => setEditModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <Input
                  label="First Name"
                  value={editForm.first_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, first_name: e.target.value })
                  }
                  required
                />
                <Input
                  label="Middle Name"
                  value={editForm.middle_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, middle_name: e.target.value })
                  }
                />
                <Input
                  label="Last Name"
                  value={editForm.last_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, last_name: e.target.value })
                  }
                  required
                />
                <Input
                  label="Phone Number"
                  value={editForm.contact_number}
                  onChange={(e) =>
                    setEditForm({ ...editForm, contact_number: e.target.value })
                  }
                />
                <Input
                  type="date"
                  label="Date of Birth"
                  value={editForm.date_of_birth}
                  onChange={(e) =>
                    setEditForm({ ...editForm, date_of_birth: e.target.value })
                  }
                />
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setEditModalOpen(false)}
                  disabled={processing}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  icon={Save}
                  onClick={handleSaveEdit}
                  disabled={processing}
                >
                  {processing ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Assign Student ID Modal */}
        {assignNumberModalOpen && selectedStudent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Assign Student ID
                </h3>
                <button
                  onClick={() => setAssignNumberModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <p className="text-sm text-gray-600 mb-4">
                  Assigning student ID to:{' '}
                  <strong>
                    {formatFullName(
                      selectedStudent.first_name,
                      selectedStudent.last_name,
                      selectedStudent.middle_name
                    )}
                  </strong>
                </p>
                <Input
                  label="Student ID"
                  value={studentNumber}
                  onChange={(e) => setStudentNumber(e.target.value)}
                  placeholder="YYYY-NNNN (e.g. 2023-0319)"
                  required
                />
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setAssignNumberModalOpen(false)}
                  disabled={processing}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  icon={Hash}
                  onClick={handleSaveStudentNumber}
                  disabled={processing || !studentNumber}
                >
                  {processing ? 'Assigning...' : 'Assign Number'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
