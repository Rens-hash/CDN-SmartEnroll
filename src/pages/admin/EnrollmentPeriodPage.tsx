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
  getAllEnrollmentPeriods,
  createEnrollmentPeriod,
  updateEnrollmentPeriod,
  deleteEnrollmentPeriod,
  activateEnrollmentPeriod,
  deactivateEnrollmentPeriod,
  getAllAcademicYears,
  createAcademicYear,
  updateAcademicYear,
  deleteAcademicYear,
  toggleAcademicYearStatus,
  checkPeriodOverlap,
} from '../../services/enrollmentPeriodService'
import { Plus, Edit, Trash2, CheckCircle, XCircle, X, Calendar, AlertCircle } from 'lucide-react'
import { formatDate } from '../../utils/format'
import { getSemesters } from '../../services/academicService'
import type { StudentClassification } from '../../types'

export default function EnrollmentPeriodPage() {
  const [activeTab, setActiveTab] = useState<'periods' | 'years'>('periods')
  const [periods, setPeriods] = useState<any[]>([])
  const [academicYears, setAcademicYears] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [yearModalOpen, setYearModalOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState<any>(null)
  const [selectedYear, setSelectedYear] = useState<any>(null)
  const [processing, setProcessing] = useState(false)

  const [periodForm, setPeriodForm] = useState({
    academic_year_id: '',
    semester_id: '',
    opening_date: '',
    closing_date: '',
    allowed_classifications: ['new', 'old', 'transferee', 'returning'] as StudentClassification[],
    is_open: false,
  })

  const [yearForm, setYearForm] = useState({
    year_start: '',
    year_end: '',
    is_active: true,
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [periodsData, yearsData, semestersData] = await Promise.all([
        getAllEnrollmentPeriods(),
        getAllAcademicYears(),
        getSemesters(),
      ])
      setPeriods(periodsData)
      setAcademicYears(yearsData)
      setSemesters(semestersData)
    } catch (err: any) {
      setError(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePeriod = () => {
    setEditMode(false)
    setSelectedPeriod(null)
    setPeriodForm({
      academic_year_id: academicYears.find(y => y.is_active)?.id || '',
      semester_id: semesters[0]?.id || '',
      opening_date: '',
      closing_date: '',
      allowed_classifications: ['new', 'old', 'transferee', 'returning'],
      is_open: false,
    })
    setModalOpen(true)
  }

  const handleEditPeriod = (period: any) => {
    setEditMode(true)
    setSelectedPeriod(period)
    setPeriodForm({
      academic_year_id: period.academic_year_id,
      semester_id: period.semester_id,
      opening_date: period.opening_date.slice(0, 10),
      closing_date: period.closing_date.slice(0, 10),
      allowed_classifications: period.allowed_classifications,
      is_open: period.is_open,
    })
    setModalOpen(true)
  }

  const handleSavePeriod = async () => {
    if (!periodForm.academic_year_id || !periodForm.semester_id ||
        !periodForm.opening_date || !periodForm.closing_date) {
      setError('All fields are required')
      return
    }

    if (new Date(periodForm.opening_date) >= new Date(periodForm.closing_date)) {
      setError('End date must be after start date')
      return
    }

    const openingDate = `${periodForm.opening_date}T00:00:00`
    const closingDate = `${periodForm.closing_date}T23:59:59`

    try {
      setProcessing(true)
      setError('')
      const hasOverlap = await checkPeriodOverlap(
        openingDate,
        closingDate,
        editMode && selectedPeriod ? selectedPeriod.id : undefined
      )

      if (hasOverlap) {
        setError('This period overlaps with an existing enrollment period')
        return
      }

      const periodInput = {
        ...periodForm,
        opening_date: openingDate,
        closing_date: closingDate,
      }

      if (editMode && selectedPeriod) {
        await updateEnrollmentPeriod(selectedPeriod.id, periodInput)
        setSuccess('Enrollment period updated successfully')
      } else {
        await createEnrollmentPeriod(periodInput)
        setSuccess('Enrollment period created successfully')
      }

      setModalOpen(false)
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to save enrollment period')
    } finally {
      setProcessing(false)
    }
  }

  const handleDeletePeriod = async (period: any) => {
    if (!confirm(`Delete enrollment period? This cannot be undone.`)) return

    try {
      setProcessing(true)
      await deleteEnrollmentPeriod(period.id)
      setSuccess('Enrollment period deleted successfully')
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to delete enrollment period')
    } finally {
      setProcessing(false)
    }
  }

  const handleActivatePeriod = async (period: any) => {
    if (!confirm(`Activate this enrollment period? This will deactivate all other periods.`)) return

    try {
      setProcessing(true)
      await activateEnrollmentPeriod(period.id)
      setSuccess('Enrollment period activated successfully')
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to activate enrollment period')
    } finally {
      setProcessing(false)
    }
  }

  const handleDeactivatePeriod = async (period: any) => {
    if (!confirm(`Deactivate this enrollment period?`)) return

    try {
      setProcessing(true)
      await deactivateEnrollmentPeriod(period.id)
      setSuccess('Enrollment period deactivated successfully')
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to deactivate enrollment period')
    } finally {
      setProcessing(false)
    }
  }

  const handleCreateYear = () => {
    setEditMode(false)
    setSelectedYear(null)
    setYearForm({
      year_start: '',
      year_end: '',
      is_active: true,
    })
    setYearModalOpen(true)
  }

  const handleEditYear = (year: any) => {
    setEditMode(true)
    setSelectedYear(year)
    setYearForm({
      year_start: String(year.year_start),
      year_end: String(year.year_end),
      is_active: year.is_active,
    })
    setYearModalOpen(true)
  }

  const handleSaveYear = async () => {
    const yearStart = Number(yearForm.year_start)
    const yearEnd = Number(yearForm.year_end)
    if (!yearForm.year_start || !yearForm.year_end ||
        !Number.isInteger(yearStart) || !Number.isInteger(yearEnd) || yearEnd <= yearStart) {
      setError('Enter valid start and end years, with the end year after the start year')
      return
    }

    try {
      setProcessing(true)
      setError('')
      const yearInput = {
        year_start: yearStart,
        year_end: yearEnd,
        is_active: yearForm.is_active,
      }

      if (editMode && selectedYear) {
        await updateAcademicYear(selectedYear.id, yearInput)
        setSuccess('Academic year updated successfully')
      } else {
        await createAcademicYear(yearInput)
        setSuccess('Academic year created successfully')
      }

      setYearModalOpen(false)
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to save academic year')
    } finally {
      setProcessing(false)
    }
  }

  const handleDeleteYear = async (year: any) => {
    if (!confirm(`Delete academic year "${year.year_start}-${year.year_end}"? This cannot be undone.`)) return

    try {
      setProcessing(true)
      await deleteAcademicYear(year.id)
      setSuccess('Academic year deleted successfully')
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to delete academic year')
    } finally {
      setProcessing(false)
    }
  }

  const handleToggleYearStatus = async (year: any) => {
    try {
      setProcessing(true)
      await toggleAcademicYearStatus(year.id, !year.is_active)
      setSuccess(`Academic year ${year.is_active ? 'deactivated' : 'activated'}`)
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to update status')
    } finally {
      setProcessing(false)
    }
  }

  const activePeriod = periods.find(p => p.is_open)

  return (
    <AdminLayout>
      <div>
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Enrollment Period Configuration
            </h1>
            <p className="text-gray-600">
              Manage enrollment periods and academic years
            </p>
          </div>
          <Button
            variant="primary"
            icon={Plus}
            onClick={activeTab === 'periods' ? handleCreatePeriod : handleCreateYear}
            className="w-full sm:w-auto"
          >
            Add {activeTab === 'periods' ? 'Period' : 'Academic Year'}
          </Button>
        </div>

        {/* Active Period Alert */}
        {activePeriod && activeTab === 'periods' && (
          <Alert
            variant="success"
            message={`Active Enrollment Period: ${formatDate(activePeriod.opening_date)} to ${formatDate(activePeriod.closing_date)} (${activePeriod.academic_year?.year_start}-${activePeriod.academic_year?.year_end})`}
            className="mb-6"
          />
        )}

        {error && <Alert variant="error" message={error} onClose={() => setError('')} className="mb-6" />}
        {success && <Alert variant="success" message={success} onClose={() => setSuccess('')} className="mb-6" />}

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200">
          <div className="flex gap-4 overflow-x-auto sm:gap-8">
            <button
              onClick={() => setActiveTab('periods')}
              className={`shrink-0 whitespace-nowrap pb-4 px-2 font-medium transition-colors ${
                activeTab === 'periods'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Enrollment Periods ({periods.length})
            </button>
            <button
              onClick={() => setActiveTab('years')}
              className={`shrink-0 whitespace-nowrap pb-4 px-2 font-medium transition-colors ${
                activeTab === 'years'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Academic Years ({academicYears.length})
            </button>
          </div>
        </div>

        <Card>
          {loading ? (
            <Loading message="Loading data..." />
          ) : activeTab === 'periods' ? (
            /* Enrollment Periods Table */
            periods.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">No enrollment periods configured</p>
                <Button variant="primary" icon={Plus} onClick={handleCreatePeriod}>
                  Add First Period
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[42rem]">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Academic Year</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Start Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">End Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Duration</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {periods.map((period) => {
                      const startDate = new Date(period.opening_date)
                      const endDate = new Date(period.closing_date)
                      const durationDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
                      
                      return (
                        <ClickableTableRow
                          key={period.id}
                          onOpen={() => handleEditPeriod(period)}
                          ariaLabel={`View enrollment period for ${period.academic_year?.year_start}-${period.academic_year?.year_end}`}
                          className="hover:bg-gray-50"
                        >
                          <td className="px-6 py-4">
                            <span className="text-sm font-medium text-gray-900">
                              {period.academic_year?.year_start}-{period.academic_year?.year_end} • {period.semester?.name}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">{formatDate(period.opening_date)}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">{formatDate(period.closing_date)}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{durationDays} days</td>
                          <td className="px-6 py-4">
                            <Badge variant={period.is_open ? 'success' : 'danger'}>
                              {period.is_open ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEditPeriod(period)}
                                className="text-blue-600 hover:text-blue-900"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              {period.is_open ? (
                                <button
                                  onClick={() => handleDeactivatePeriod(period)}
                                  className="text-orange-600 hover:text-orange-900"
                                  title="Deactivate"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleActivatePeriod(period)}
                                  className="text-green-600 hover:text-green-900"
                                  title="Activate"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDeletePeriod(period)}
                                className="text-red-600 hover:text-red-900"
                                title="Delete"
                                disabled={period.is_open}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </ClickableTableRow>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            /* Academic Years Table */
            academicYears.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">No academic years configured</p>
                <Button variant="primary" icon={Plus} onClick={handleCreateYear}>
                  Add First Academic Year
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem]">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Academic Year</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {academicYears.map((year) => (
                      <ClickableTableRow
                        key={year.id}
                        onOpen={() => handleEditYear(year)}
                        ariaLabel={`View academic year ${year.year_start}-${year.year_end}`}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-6 py-4">
                          <span className="text-sm font-medium text-gray-900">{year.year_start}-{year.year_end}</span>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={year.is_active ? 'success' : 'danger'}>
                            {year.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditYear(year)}
                              className="inline-flex h-10 w-10 items-center justify-center text-blue-600 hover:text-blue-900"
                              title="Edit"
                              disabled={processing}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleToggleYearStatus(year)}
                              className={`inline-flex h-10 w-10 items-center justify-center ${year.is_active ? "text-orange-600 hover:text-orange-900" : "text-green-600 hover:text-green-900"}`}
                              title={year.is_active ? 'Deactivate' : 'Activate'}
                              disabled={processing}
                            >
                              {year.is_active ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => handleDeleteYear(year)}
                              className="inline-flex h-10 w-10 items-center justify-center text-red-600 hover:text-red-900"
                              title="Delete"
                              disabled={processing}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </ClickableTableRow>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </Card>

        {/* Enrollment Period Modal */}
        {modalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-lg bg-white">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {editMode ? 'Edit Enrollment Period' : 'Add Enrollment Period'}
                </h3>
                <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
                  <select
                    value={periodForm.academic_year_id}
                    onChange={(e) => setPeriodForm({ ...periodForm, academic_year_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    required
                  >
                    <option value="">Select academic year</option>
                    {academicYears.filter(y => y.is_active).map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.year_start}-{year.year_end}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                  <select
                    value={periodForm.semester_id}
                    onChange={(e) => setPeriodForm({ ...periodForm, semester_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    required
                  >
                    <option value="">Select semester</option>
                    {semesters.map((semester) => (
                      <option key={semester.id} value={semester.id}>
                        {semester.name}
                      </option>
                    ))}
                  </select>
                </div>
                <Input
                  type="date"
                  label="Opening Date"
                  value={periodForm.opening_date}
                  onChange={(e) => setPeriodForm({ ...periodForm, opening_date: e.target.value })}
                  required
                />
                <Input
                  type="date"
                  label="Closing Date"
                  value={periodForm.closing_date}
                  onChange={(e) => setPeriodForm({ ...periodForm, closing_date: e.target.value })}
                  required
                />
                <div className="p-3 bg-blue-50 rounded-lg flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium mb-1">Important Notes:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Only one period can be active at a time</li>
                      <li>Periods cannot overlap with existing periods</li>
                      <li>Students can only enroll during active periods</li>
                    </ul>
                  </div>
                </div>
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={processing}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSavePeriod} disabled={processing}>
                  {processing ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Academic Year Modal */}
        {yearModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-lg bg-white">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {editMode ? 'Edit Academic Year' : 'Add Academic Year'}
                </h3>
                <button onClick={() => setYearModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <Input
                  type="number"
                  label="Year Start"
                  value={yearForm.year_start}
                  onChange={(e) => setYearForm({ ...yearForm, year_start: e.target.value })}
                  required
                  placeholder="e.g., 2024"
                />
                <Input
                  type="number"
                  label="Year End"
                  value={yearForm.year_end}
                  onChange={(e) => setYearForm({ ...yearForm, year_end: e.target.value })}
                  required
                  placeholder="e.g., 2025"
                />
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={yearForm.is_active}
                    onChange={(e) => setYearForm({ ...yearForm, is_active: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm font-medium">Active</span>
                </label>
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setYearModalOpen(false)} disabled={processing}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSaveYear} disabled={processing}>
                  {processing ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
