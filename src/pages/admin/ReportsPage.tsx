import { Fragment, useState, useEffect } from 'react'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { Card } from '../../components/common/Card'
import { ClickableTableRow } from '../../components/common/ClickableTableRow'
import { Button } from '../../components/common/Button'
import { Select } from '../../components/common/Select'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import {
  getEnrollmentStatisticsReport,
  getStudentListReport,
  getProgramEnrollmentReport,
  getEnrollmentByStatusReport,
  exportToCSV,
  formatEnrollmentDataForExport,
  formatStudentDataForExport,
  printReport,
} from '../../services/reportService'
import { getAllProgramsWithDepartments, getSemesters, getYearLevels } from '../../services/academicService'
import { getAllAcademicYears } from '../../services/enrollmentPeriodService'
import { FileText, Download, Printer, BarChart3, Users, TrendingUp, PieChart } from 'lucide-react'
import { formatDate } from '../../utils/format'

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState<'enrollment' | 'students' | 'programs' | 'status'>('enrollment')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [reportData, setReportData] = useState<any[]>([])
  const [selectedReportRowId, setSelectedReportRowId] = useState<string | null>(null)

  // Filters
  const [programs, setPrograms] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])
  const [academicYears, setAcademicYears] = useState<any[]>([])
  const [yearLevels, setYearLevels] = useState<any[]>([])

  const [filters, setFilters] = useState({
    academicYearId: '',
    semesterId: '',
    programId: '',
    yearLevelId: '',
    status: '',
  })

  useEffect(() => {
    loadFilterOptions()
  }, [])

  const loadFilterOptions = async () => {
    try {
      const [programsData, semestersData, yearsData, levelsData] = await Promise.all([
        getAllProgramsWithDepartments(),
        getSemesters(),
        getAllAcademicYears(),
        getYearLevels(),
      ])
      setPrograms(programsData)
      setSemesters(semestersData)
      setAcademicYears(yearsData)
      setYearLevels(levelsData)
    } catch (err: any) {
      setError(err.message || 'Failed to load filter options')
    }
  }

  const handleGenerateReport = async () => {
    setError('')
    setSuccess('')
    setSelectedReportRowId(null)
    setLoading(true)

    try {
      let data: any[] = []

      switch (activeReport) {
        case 'enrollment':
          data = await getEnrollmentStatisticsReport({
            academicYearId: filters.academicYearId,
            semesterId: filters.semesterId,
            programId: filters.programId,
          })
          break

        case 'students':
          data = await getStudentListReport({
            programId: filters.programId,
            yearLevelId: filters.yearLevelId,
            status: filters.status,
          })
          break

        case 'programs':
          data = await getProgramEnrollmentReport(
            filters.academicYearId,
            filters.semesterId
          )
          break

        case 'status':
          data = await getEnrollmentByStatusReport(
            filters.academicYearId,
            filters.semesterId
          )
          break
      }

      setReportData(data)
      setSuccess(`Report generated successfully with ${data.length} records`)
    } catch (err: any) {
      setError(err.message || 'Failed to generate report')
    } finally {
      setLoading(false)
    }
  }

  const handleExportCSV = () => {
    if (reportData.length === 0) {
      setError('No data to export. Please generate a report first.')
      return
    }

    try {
      let formattedData: any[] = []

      if (activeReport === 'enrollment') {
        formattedData = formatEnrollmentDataForExport(reportData)
      } else if (activeReport === 'students') {
        formattedData = formatStudentDataForExport(reportData)
      } else if (activeReport === 'programs') {
        formattedData = reportData.map((item) => ({
          'Program Code': item.program?.code || 'N/A',
          'Program Name': item.program?.name || 'N/A',
          'Academic Year': item.academicYear || 'N/A',
          'Semester': item.semester || 'N/A',
          'Enrolled Students': item.count,
        }))
      } else if (activeReport === 'status') {
        formattedData = reportData.map((item) => ({
          'Status': item.status,
          'Academic Year': item.academicYear || 'N/A',
          'Semester': item.semester || 'N/A',
          'Count': item.count,
        }))
      }

      exportToCSV(formattedData, `${activeReport}_report`)
      setSuccess('Report exported successfully')
    } catch (err: any) {
      setError(err.message || 'Failed to export report')
    }
  }

  const handlePrint = () => {
    if (reportData.length === 0) {
      setError('No data to print. Please generate a report first.')
      return
    }

    try {
      const reportTitle = getReportTitle()
      const reportHtml = generateReportHTML()
      printReport(reportHtml, reportTitle)
    } catch (err: any) {
      setError(err.message || 'Failed to print report')
    }
  }

  const getReportTitle = () => {
    const titles = {
      enrollment: 'Enrollment Statistics Report',
      students: 'Student List Report',
      programs: 'Program Enrollment Report',
      status: 'Enrollment Status Report',
    }
    return titles[activeReport]
  }

  const generateReportHTML = () => {
    if (activeReport === 'enrollment') {
      return `
        <table>
          <thead>
            <tr>
              <th>Reference No.</th>
              <th>Student Name</th>
              <th>Program</th>
              <th>Year Level</th>
              <th>Status</th>
              <th>Submission Date</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.map((item) => `
              <tr>
                <td>${item.reference_number || 'N/A'}</td>
                <td>${item.student ? `${item.student.first_name} ${item.student.last_name}` : 'N/A'}</td>
                <td>${item.program?.name || 'N/A'}</td>
                <td>${item.year_level?.name || 'N/A'}</td>
                <td>${item.status}</td>
                <td>${item.submitted_at ? formatDate(item.submitted_at) : 'N/A'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
    } else if (activeReport === 'students') {
      return `
        <table>
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.map((item) => `
              <tr>
                <td>${item.student_number || 'Not Assigned'}</td>
                <td>${item.first_name} ${item.last_name}</td>
                <td>${item.user?.email || 'N/A'}</td>
                <td>${item.contact_number || 'N/A'}</td>
                <td>${item.user?.is_active ? 'Active' : 'Inactive'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
    } else if (activeReport === 'programs') {
      return `
        <table>
          <thead>
            <tr>
              <th>Program</th>
              <th>Academic Year</th>
              <th>Semester</th>
              <th>Enrolled Students</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.map((item) => `
              <tr>
                <td>${item.program?.name || 'N/A'}</td>
                <td>${item.academicYear || 'N/A'}</td>
                <td>${item.semester || 'N/A'}</td>
                <td>${item.count}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
    } else {
      return `
        <table>
          <thead>
            <tr>
              <th>Status</th>
              <th>Academic Year</th>
              <th>Semester</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            ${reportData.map((item) => `
              <tr>
                <td>${item.status}</td>
                <td>${item.academicYear || 'N/A'}</td>
                <td>${item.semester || 'N/A'}</td>
                <td>${item.count}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
    }
  }

  const reportTypes = [
    {
      id: 'enrollment',
      name: 'Enrollment Statistics',
      description: 'Comprehensive enrollment application data',
      icon: FileText,
    },
    {
      id: 'students',
      name: 'Student List',
      description: 'Complete list of registered students',
      icon: Users,
    },
    {
      id: 'programs',
      name: 'Program Enrollment',
      description: 'Enrollment distribution by program',
      icon: TrendingUp,
    },
    {
      id: 'status',
      name: 'Enrollment Status',
      description: 'Applications grouped by status',
      icon: PieChart,
    },
  ]

  return (
    <AdminLayout>
      <div>
        <div className="mb-8">
          <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">Reports & Analytics</h1>
          <p className="text-gray-600">Generate and export comprehensive reports</p>
        </div>

        {error && <Alert variant="error" message={error} onClose={() => setError('')} className="mb-6" />}
        {success && <Alert variant="success" message={success} onClose={() => setSuccess('')} className="mb-6" />}

        {/* Report Type Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {reportTypes.map((type) => {
            const Icon = type.icon
            const isActive = activeReport === type.id
            return (
              <button
                key={type.id}
                onClick={() => {
                  setActiveReport(type.id as any)
                  setReportData([])
                }}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  isActive
                    ? 'border-primary-600 bg-primary-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <Icon className={`w-8 h-8 mb-2 ${isActive ? 'text-primary-600' : 'text-gray-600'}`} />
                <h3 className={`font-semibold mb-1 ${isActive ? 'text-primary-900' : 'text-gray-900'}`}>
                  {type.name}
                </h3>
                <p className="text-sm text-gray-600">{type.description}</p>
              </button>
            )
          })}
        </div>

        <Card>
          <div className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Report Filters</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {(activeReport === 'enrollment' || activeReport === 'programs' || activeReport === 'status') && (
                <>
                  <Select
                    label="Academic Year"
                    value={filters.academicYearId}
                    onChange={(e) => setFilters({ ...filters, academicYearId: e.target.value })}
                    options={[
                      { value: '', label: 'All Academic Years' },
                      ...academicYears.map((year) => ({
                        value: year.id,
                        label: `${year.year_start}-${year.year_end}`,
                      })),
                    ]}
                  />

                  <Select
                    label="Semester"
                    value={filters.semesterId}
                    onChange={(e) => setFilters({ ...filters, semesterId: e.target.value })}
                    options={[
                      { value: '', label: 'All Semesters' },
                      ...semesters.map((semester) => ({
                        value: semester.id,
                        label: semester.name,
                      })),
                    ]}
                  />
                </>
              )}

              {(activeReport === 'enrollment' || activeReport === 'students') && (
                <Select
                  label="Program"
                  value={filters.programId}
                  onChange={(e) => setFilters({ ...filters, programId: e.target.value })}
                  options={[
                    { value: '', label: 'All Programs' },
                    ...programs.map((program) => ({
                      value: program.id,
                      label: program.name,
                    })),
                  ]}
                />
              )}

              {activeReport === 'students' && (
                <>
                  <Select
                    label="Year Level"
                    value={filters.yearLevelId}
                    onChange={(e) => setFilters({ ...filters, yearLevelId: e.target.value })}
                    options={[
                      { value: '', label: 'All Year Levels' },
                      ...yearLevels.map((level) => ({
                        value: level.id,
                        label: level.name,
                      })),
                    ]}
                  />

                  <Select
                    label="Status"
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    options={[
                      { value: '', label: 'All Status' },
                      { value: 'active', label: 'Active' },
                      { value: 'inactive', label: 'Inactive' },
                    ]}
                  />
                </>
              )}
            </div>

            <div className="flex gap-3">
              <Button variant="primary" icon={BarChart3} onClick={handleGenerateReport} disabled={loading}>
                {loading ? 'Generating...' : 'Generate Report'}
              </Button>
              {reportData.length > 0 && (
                <>
                  <Button variant="secondary" icon={Download} onClick={handleExportCSV}>
                    Export CSV
                  </Button>
                  <Button variant="secondary" icon={Printer} onClick={handlePrint}>
                    Print
                  </Button>
                </>
              )}
            </div>
          </div>

          {loading && (
            <div className="border-t p-12">
              <Loading message="Generating report..." />
            </div>
          )}

          {!loading && reportData.length > 0 && (
            <div className="border-t">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {getReportTitle()} ({reportData.length} records)
                  </h3>
                  <span className="text-sm text-gray-500">
                    Generated on {formatDate(new Date().toISOString())}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  {activeReport === 'enrollment' && (
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Reference No.</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Student</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Program</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Year Level</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Units</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {reportData.map((item) => {
                          const rowId = `enrollment-${item.id}`
                          const isSelected = selectedReportRowId === rowId
                          return (
                            <Fragment key={item.id}>
                              <ClickableTableRow
                                onOpen={() => setSelectedReportRowId(isSelected ? null : rowId)}
                                ariaLabel={`View enrollment report details for ${item.reference_number || 'application'}`}
                                className="hover:bg-gray-50"
                              >
                                <td className="px-4 py-3">{item.reference_number || 'N/A'}</td>
                                <td className="px-4 py-3">
                                  {item.student ? `${item.student.first_name} ${item.student.last_name}` : 'N/A'}
                                </td>
                                <td className="px-4 py-3">{item.program?.name || 'N/A'}</td>
                                <td className="px-4 py-3">{item.year_level?.name || 'N/A'}</td>
                                <td className="px-4 py-3">{item.status}</td>
                                <td className="px-4 py-3">{item.total_units || 0}</td>
                                <td className="px-4 py-3">
                                  {item.submitted_at ? formatDate(item.submitted_at) : 'N/A'}
                                </td>
                              </ClickableTableRow>
                              {isSelected && (
                                <tr>
                                  <td colSpan={7} className="bg-blue-50 px-4 py-3">
                                    <div
                                      role="region"
                                      aria-label={`Enrollment details for ${item.reference_number || 'application'}`}
                                      className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4"
                                    >
                                      <p><span className="font-medium">Student ID:</span> {item.student?.student_number || 'N/A'}</p>
                                      <p><span className="font-medium">Program:</span> {item.program?.code || 'N/A'}</p>
                                      <p><span className="font-medium">Semester:</span> {item.semester?.name || 'N/A'}</p>
                                      <p><span className="font-medium">Academic Year:</span> {item.academic_year ? `${item.academic_year.year_start}-${item.academic_year.year_end}` : 'N/A'}</p>
                                      <p><span className="font-medium">Classification:</span> {item.student_classification || 'N/A'}</p>
                                      <p><span className="font-medium">Academic Standing:</span> {item.academic_standing || 'N/A'}</p>
                                      <p><span className="font-medium">Created:</span> {item.created_at ? formatDate(item.created_at) : 'N/A'}</p>
                                      <p><span className="font-medium">Submitted:</span> {item.submitted_at ? formatDate(item.submitted_at) : 'N/A'}</p>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          )
                        })}
                      </tbody>
                    </table>
                  )}

                  {activeReport === 'students' && (
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Student No.</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Name</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Email</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Phone</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {reportData.map((item) => {
                          const rowId = `student-${item.id}`
                          const isSelected = selectedReportRowId === rowId
                          return (
                            <Fragment key={item.id}>
                              <ClickableTableRow
                                onOpen={() => setSelectedReportRowId(isSelected ? null : rowId)}
                                ariaLabel={`View student report details for ${item.first_name} ${item.last_name}`}
                                className="hover:bg-gray-50"
                              >
                                <td className="px-4 py-3">{item.student_number || 'Not Assigned'}</td>
                                <td className="px-4 py-3">{`${item.first_name} ${item.last_name}`}</td>
                                <td className="px-4 py-3">{item.user?.email || 'N/A'}</td>
                                <td className="px-4 py-3">{item.contact_number || 'N/A'}</td>
                                <td className="px-4 py-3">{item.user?.is_active ? 'Active' : 'Inactive'}</td>
                              </ClickableTableRow>
                              {isSelected && (
                                <tr>
                                  <td colSpan={5} className="bg-blue-50 px-4 py-3">
                                    <div
                                      role="region"
                                      aria-label={`Student details for ${item.first_name} ${item.last_name}`}
                                      className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4"
                                    >
                                      <p><span className="font-medium">Middle Name:</span> {item.middle_name || 'N/A'}</p>
                                      <p><span className="font-medium">Date of Birth:</span> {item.date_of_birth ? formatDate(item.date_of_birth) : 'N/A'}</p>
                                      <p><span className="font-medium">Gender:</span> {item.gender || 'N/A'}</p>
                                      <p><span className="font-medium">Civil Status:</span> {item.civil_status || 'N/A'}</p>
                                      <p><span className="font-medium">Nationality:</span> {item.nationality || 'N/A'}</p>
                                      <p><span className="font-medium">Address:</span> {[item.address, item.city, item.province, item.postal_code].filter(Boolean).join(', ') || 'N/A'}</p>
                                      <p><span className="font-medium">Registered:</span> {item.created_at ? formatDate(item.created_at) : 'N/A'}</p>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          )
                        })}
                      </tbody>
                    </table>
                  )}

                  {activeReport === 'programs' && (
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Program</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Academic Year</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Semester</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Enrolled Students</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {reportData.map((item: any, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-4 py-3">{item.program?.name || 'N/A'}</td>
                            <td className="px-4 py-3">{item.academicYear || 'N/A'}</td>
                            <td className="px-4 py-3">{item.semester || 'N/A'}</td>
                            <td className="px-4 py-3 text-right font-semibold">{item.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {activeReport === 'status' && (
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Academic Year</th>
                          <th className="px-4 py-3 text-left font-medium text-gray-700">Semester</th>
                          <th className="px-4 py-3 text-right font-medium text-gray-700">Count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {reportData.map((item: any, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium">{item.status}</td>
                            <td className="px-4 py-3">{item.academicYear || 'N/A'}</td>
                            <td className="px-4 py-3">{item.semester || 'N/A'}</td>
                            <td className="px-4 py-3 text-right font-semibold">{item.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {!loading && reportData.length === 0 && (
            <div className="border-t p-12 text-center text-gray-500">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p>No report generated yet. Configure filters and click "Generate Report".</p>
            </div>
          )}
        </Card>
      </div>
    </AdminLayout>
  )
}
