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
  getAllSections,
  createSection,
  updateSection,
  deleteSection,
  toggleSectionStatus,
  getAllClassSchedules,
  createClassSchedule,
  updateClassSchedule,
  deleteClassSchedule,
  checkScheduleConflicts,
  getAllInstructors,
  getAllClassrooms,
} from '../../services/sectionService'
import { getAllSubjects } from '../../services/subjectService'
import {
  getAcademicYears,
  getAllProgramsWithDepartments,
  getSemesters,
  getYearLevels,
} from '../../services/academicService'
import { Plus, Edit, Trash2, CheckCircle, XCircle, X, Calendar, Clock, AlertTriangle } from 'lucide-react'
import { formatTimeRange } from '../../services/scheduleService'

export default function ScheduleManagementPage() {
  const [activeTab, setActiveTab] = useState<'sections' | 'schedules' | 'timetable'>('sections')
  const [sections, setSections] = useState<any[]>([])
  const [schedules, setSchedules] = useState<any[]>([])
  const [subjects, setSubjects] = useState<any[]>([])
  const [instructors, setInstructors] = useState<any[]>([])
  const [classrooms, setClassrooms] = useState<any[]>([])
  const [programs, setPrograms] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])
  const [yearLevels, setYearLevels] = useState<any[]>([])
  const [academicYears, setAcademicYears] = useState<any[]>([])
  const [programFilter, setProgramFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [selectedSection, setSelectedSection] = useState<any>(null)
  const [selectedSchedule, setSelectedSchedule] = useState<any>(null)
  const [processing, setProcessing] = useState(false)
  const [conflicts, setConflicts] = useState<any>(null)

  const [sectionForm, setSectionForm] = useState({
    name: '',
    semester_id: '',
    program_id: '',
    year_level_id: '',
    academic_year_id: '',
    max_students: 40,
    is_active: true,
  })

  const [scheduleForm, setScheduleForm] = useState({
    section_id: '',
    subject_id: '',
    instructor_id: '',
    classroom_id: '',
    day_of_week: 'Monday',
    start_time: '08:00',
    end_time: '09:00',
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [
        sectionsData,
        schedulesData,
        subjectsData,
        instructorsData,
        classroomsData,
        programsData,
        semestersData,
        yearLevelsData,
        academicYearsData,
      ] = await Promise.all([
        getAllSections(),
        getAllClassSchedules(),
        getAllSubjects(),
        getAllInstructors(),
        getAllClassrooms(),
        getAllProgramsWithDepartments(),
        getSemesters(),
        getYearLevels(),
        getAcademicYears(),
      ])
      setSections(sectionsData)
      setSchedules(schedulesData)
      setSubjects(subjectsData.filter((s: any) => s.is_active))
      setInstructors(instructorsData)
      setClassrooms(classroomsData)
      setPrograms(programsData)
      setSemesters(semestersData)
      setYearLevels(yearLevelsData)
      setAcademicYears(academicYearsData)
    } catch (err: any) {
      setError(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSection = () => {
    setEditMode(false)
    setSelectedSection(null)
    setSectionForm({
      name: '',
      semester_id: semesters[0]?.id || '',
      program_id: '',
      year_level_id: '',
      academic_year_id: academicYears.find((year) => year.is_active)?.id || '',
      max_students: 40,
      is_active: true,
    })
    setModalOpen(true)
  }

  const handleEditSection = (section: any) => {
    setEditMode(true)
    setSelectedSection(section)
    setSectionForm({
      name: section.name,
      semester_id: section.semester_id,
      program_id: section.program_id,
      year_level_id: section.year_level_id,
      academic_year_id: section.academic_year_id,
      max_students: section.max_students,
      is_active: section.is_active,
    })
    setModalOpen(true)
  }

  const handleSaveSection = async () => {
    if (!sectionForm.name || !sectionForm.semester_id || !sectionForm.program_id ||
        !sectionForm.year_level_id || !sectionForm.academic_year_id) {
      setError('All fields are required')
      return
    }

    try {
      setProcessing(true)
      setError('')

      if (editMode && selectedSection) {
        await updateSection(selectedSection.id, sectionForm)
        setSuccess('Section updated successfully')
      } else {
        await createSection(sectionForm)
        setSuccess('Section created successfully')
      }

      setModalOpen(false)
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to save section')
    } finally {
      setProcessing(false)
    }
  }

  const handleDeleteSection = async (section: any) => {
    if (!confirm(`Delete section "${section.name}"? This cannot be undone.`)) return

    try {
      setProcessing(true)
      await deleteSection(section.id)
      setSuccess('Section deleted successfully')
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to delete section')
    } finally {
      setProcessing(false)
    }
  }

  const handleToggleSectionStatus = async (section: any) => {
    try {
      await toggleSectionStatus(section.id, !section.is_active)
      setSuccess(`Section ${section.is_active ? 'deactivated' : 'activated'}`)
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to update status')
    }
  }

  const handleCreateSchedule = (
    dayOfWeek = 'Monday',
    startTime = '08:00',
    endTime = '09:00'
  ) => {
    setEditMode(false)
    setSelectedSchedule(null)
    setScheduleForm({
      section_id: sections.find((section) =>
        !programFilter || section.program_id === programFilter
      )?.id || '',
      subject_id: subjects[0]?.id || '',
      instructor_id: '',
      classroom_id: '',
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
    })
    setConflicts(null)
    setScheduleModalOpen(true)
  }

  const handleEditSchedule = (schedule: any) => {
    setEditMode(true)
    setSelectedSchedule(schedule)
    setScheduleForm({
      section_id: schedule.section_id,
      subject_id: schedule.subject_id,
      instructor_id: schedule.instructor_id || '',
      classroom_id: schedule.classroom_id || '',
      day_of_week: schedule.day_of_week,
      start_time: schedule.start_time,
      end_time: schedule.end_time,
    })
    setConflicts(null)
    setScheduleModalOpen(true)
  }

  const checkConflicts = async () => {
    if (!scheduleForm.section_id || !scheduleForm.day_of_week || !scheduleForm.start_time || !scheduleForm.end_time) {
      return
    }

    try {
      const conflictsData = await checkScheduleConflicts(
        scheduleForm.section_id,
        scheduleForm.instructor_id || null,
        scheduleForm.classroom_id || null,
        scheduleForm.day_of_week,
        scheduleForm.start_time,
        scheduleForm.end_time,
        editMode && selectedSchedule ? selectedSchedule.id : undefined
      )
      setConflicts(conflictsData)
    } catch (err: any) {
      setError(err.message || 'Failed to check conflicts')
    }
  }

  const handleSaveSchedule = async () => {
    if (!scheduleForm.section_id || !scheduleForm.subject_id || !scheduleForm.day_of_week ||
        !scheduleForm.start_time || !scheduleForm.end_time) {
      setError('All fields are required')
      return
    }

    // Check conflicts first
    await checkConflicts()

    try {
      setProcessing(true)
      setError('')

      if (editMode && selectedSchedule) {
        await updateClassSchedule(selectedSchedule.id, scheduleForm)
        setSuccess('Schedule updated successfully')
      } else {
        await createClassSchedule(scheduleForm)
        setSuccess('Schedule created successfully')
      }

      setScheduleModalOpen(false)
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to save schedule')
    } finally {
      setProcessing(false)
    }
  }

  const handleDeleteSchedule = async (schedule: any) => {
    if (!confirm(`Delete this schedule? This cannot be undone.`)) return

    try {
      setProcessing(true)
      await deleteClassSchedule(schedule.id)
      setSuccess('Schedule deleted successfully')
      await loadData()
    } catch (err: any) {
      setError(err.message || 'Failed to delete schedule')
    } finally {
      setProcessing(false)
    }
  }

  const getInstructorName = (instructor: any) => {
    if (!instructor) return 'N/A'
    return `${instructor.first_name} ${instructor.last_name}`
  }

  const getClassroomName = (classroom: any) => {
    if (!classroom) return 'N/A'
    return `${classroom.room_code} (${classroom.building})`
  }

  const matchesProgram = (programId?: string) =>
    !programFilter || programId === programFilter
  const visibleSections = sections.filter((section) =>
    matchesProgram(section.program_id)
  )
  const visibleSchedules = schedules.filter((schedule) =>
    matchesProgram(schedule.section?.program_id)
  )
  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const timeSlots = Array.from(new Map(
    visibleSchedules.map((schedule) => {
      const startTime = schedule.start_time?.slice(0, 5) || ''
      const endTime = schedule.end_time?.slice(0, 5) || ''
      return [`${startTime}-${endTime}`, { startTime, endTime }]
    })
  ).values())
    .filter((slot) => slot.startTime && slot.endTime)
    .sort((left, right) =>
      left.startTime.localeCompare(right.startTime) ||
      left.endTime.localeCompare(right.endTime)
    )

  return (
    <AdminLayout>
      <div>
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              Schedule & Section Management
            </h1>
            <p className="text-gray-600">
              Manage class sections and schedules with conflict detection
            </p>
          </div>
          <Button
            variant="primary"
            icon={Plus}
            onClick={
              activeTab === 'sections' || visibleSections.length === 0
                ? handleCreateSection
                : () => handleCreateSchedule()
            }
            className="w-full sm:w-auto"
          >
            {activeTab === 'sections'
              ? 'Add Section'
              : activeTab === 'schedules'
                ? visibleSections.length > 0 ? 'Add Schedule' : 'Add Section'
                : visibleSections.length > 0 ? 'Assign Class' : 'Add Section'}
          </Button>
        </div>

        {error && <Alert variant="error" message={error} onClose={() => setError('')} className="mb-6" />}
        {success && <Alert variant="success" message={success} onClose={() => setSuccess('')} className="mb-6" />}

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200">
          <div className="flex gap-4 overflow-x-auto sm:gap-8">
            <button
              onClick={() => setActiveTab('sections')}
              className={`shrink-0 whitespace-nowrap pb-4 px-2 font-medium transition-colors ${
                activeTab === 'sections'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Sections ({sections.length})
            </button>
            <button
              onClick={() => setActiveTab('schedules')}
              className={`shrink-0 whitespace-nowrap pb-4 px-2 font-medium transition-colors ${
                activeTab === 'schedules'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Class Schedules ({schedules.length})
            </button>
            <button
              onClick={() => setActiveTab('timetable')}
              className={`shrink-0 whitespace-nowrap pb-4 px-2 font-medium transition-colors ${
                activeTab === 'timetable'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Weekly Timetable
            </button>
          </div>
        </div>

        <div className="mb-6 max-w-sm">
          <label htmlFor="schedule-program-filter" className="mb-1 block text-sm font-medium text-gray-700">
            Filter by program
          </label>
          <select
            id="schedule-program-filter"
            className="input"
            value={programFilter}
            onChange={(event) => setProgramFilter(event.target.value)}
          >
            <option value="">All Programs</option>
            {programs.map((program) => (
              <option key={program.id} value={program.id}>
                {program.code} - {program.name}
              </option>
            ))}
          </select>
        </div>

        <Card>
          {loading ? (
            <Loading message="Loading data..." />
          ) : activeTab === 'sections' ? (
            /* Sections Table */
            visibleSections.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">
                  {sections.length === 0
                    ? 'No sections configured'
                    : 'No sections found for this department'}
                </p>
                {sections.length === 0 && (
                  <Button variant="primary" icon={Plus} onClick={handleCreateSection}>
                    Add First Section
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Section</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Program / Year</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Term</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Schedules</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Capacity</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {visibleSections.map((section) => (
                      <ClickableTableRow
                        key={section.id}
                        onOpen={() => handleEditSection(section)}
                        ariaLabel={`View section details for ${section.name}`}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-6 py-4">
                          <span className="text-sm font-medium text-gray-900">{section.name}</span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-900">{section.program?.code}</p>
                          <p className="text-xs text-gray-500">{section.year_level?.name}</p>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          <p>{section.semester?.name}</p>
                          <p className="text-xs text-gray-500">
                            {section.academic_year?.year_start}-{section.academic_year?.year_end}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{section.class_schedules?.length || 0}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900">{section.max_students}</span>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={section.is_active ? 'success' : 'danger'}>
                            {section.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditSection(section)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleToggleSectionStatus(section)}
                              className={section.is_active ? "text-orange-600 hover:text-orange-900" : "text-green-600 hover:text-green-900"}
                              title={section.is_active ? 'Deactivate' : 'Activate'}
                            >
                              {section.is_active ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => handleDeleteSection(section)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete"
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
          ) : activeTab === 'schedules' ? (
            /* Schedules Table */
            visibleSchedules.length === 0 ? (
              <div className="text-center py-12">
                <Clock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">
                  {schedules.length === 0
                    ? 'No schedules configured'
                    : 'No schedules found for this department'}
                </p>
                {schedules.length === 0 && (
                  <Button variant="primary" icon={Plus} onClick={() => handleCreateSchedule()}>
                    Add First Schedule
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Section</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Day</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Instructor</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Room</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {visibleSchedules.map((schedule) => (
                      <ClickableTableRow
                        key={schedule.id}
                        onOpen={() => handleEditSchedule(schedule)}
                        ariaLabel={`View schedule details for ${schedule.subject?.code || 'schedule'}`}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {schedule.section?.name}
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-900">{schedule.subject?.code}</p>
                          <p className="text-xs text-gray-500">{schedule.subject?.description}</p>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">{schedule.day_of_week}</td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {formatTimeRange(schedule.start_time, schedule.end_time)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {getInstructorName(schedule.instructor)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {getClassroomName(schedule.classroom)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditSchedule(schedule)}
                              className="text-blue-600 hover:text-blue-900"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteSchedule(schedule)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete"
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
          ) : visibleSchedules.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="mb-4 text-gray-600">
                No schedules available for this program yet.
              </p>
              <Button
                variant="primary"
                icon={Plus}
                onClick={visibleSections.length > 0 ? () => handleCreateSchedule() : handleCreateSection}
              >
                {visibleSections.length > 0 ? 'Assign First Class' : 'Add Section First'}
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="mb-4">
                <h3 className="font-semibold text-gray-900">Weekly Subject Assignments</h3>
                <p className="text-sm text-gray-600">
                  {programFilter
                    ? `Showing ${programs.find((program) => program.id === programFilter)?.name || 'selected program'}`
                    : 'Showing all programs'}
                  . Click a class to edit its assignment or an empty slot to assign a class.
                </p>
              </div>
              <table className="w-full min-w-[72rem] border-collapse">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="sticky left-0 z-10 border border-gray-200 bg-gray-50 px-3 py-3 text-left text-xs font-medium uppercase text-gray-600">
                      Time
                    </th>
                    {weekDays.map((day) => (
                      <th
                        key={day}
                        className="border border-gray-200 px-3 py-3 text-left text-xs font-medium uppercase text-gray-600"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeSlots.map((timeSlot) => (
                    <tr key={`${timeSlot.startTime}-${timeSlot.endTime}`}>
                      <th className="sticky left-0 z-10 whitespace-nowrap border border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-medium text-gray-700">
                        {formatTimeRange(timeSlot.startTime, timeSlot.endTime)}
                      </th>
                      {weekDays.map((day) => {
                        const cellSchedules = visibleSchedules.filter((schedule) =>
                          schedule.day_of_week === day &&
                          schedule.start_time?.slice(0, 5) === timeSlot.startTime &&
                          schedule.end_time?.slice(0, 5) === timeSlot.endTime
                        )

                        return (
                          <td key={day} className="min-w-36 border border-gray-200 p-2 align-top">
                            {cellSchedules.length > 0 ? (
                              <div className="space-y-2">
                                {cellSchedules.map((schedule) => {
                                  const section = sections.find(
                                    (item) => item.id === schedule.section_id
                                  )
                                  return (
                                    <button
                                      key={schedule.id}
                                      type="button"
                                      onClick={() => handleEditSchedule(schedule)}
                                      className="block w-full rounded-md border border-primary-200 bg-primary-50 p-2 text-left text-xs transition-colors hover:bg-primary-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600"
                                      aria-label={`Edit ${schedule.subject?.code || 'subject'} assignment for ${section?.name || schedule.section?.name || 'section'} on ${day}`}
                                    >
                                      <span className="block font-semibold text-gray-900">
                                        {schedule.subject?.code || 'Subject'}
                                      </span>
                                      {schedule.subject?.description && (
                                        <span className="mt-0.5 block text-gray-700">
                                          {schedule.subject.description}
                                        </span>
                                      )}
                                      <span className="mt-0.5 block text-gray-700">
                                        {section?.name || schedule.section?.name || 'Section'}
                                        {section?.year_level?.name ? ` · ${section.year_level.name}` : ''}
                                        {section?.program?.code ? ` · ${section.program.code}` : ''}
                                      </span>
                                      <span className="mt-1 block text-gray-600">
                                        {getInstructorName(schedule.instructor)} · {getClassroomName(schedule.classroom)}
                                      </span>
                                    </button>
                                  )
                                })}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleCreateSchedule(
                                  day,
                                  timeSlot.startTime,
                                  timeSlot.endTime
                                )}
                                className="min-h-16 w-full rounded-md border border-dashed border-gray-300 p-2 text-xs text-gray-500 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600"
                                aria-label={`Assign a class on ${day} from ${formatTimeRange(timeSlot.startTime, timeSlot.endTime)}`}
                              >
                                + Assign class
                              </button>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Section Modal */}
        {modalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="border-b px-6 py-4 flex items-center justify-between sticky top-0 bg-white">
                <h3 className="text-lg font-semibold">
                  {editMode ? 'Edit Section' : 'Add Section'}
                </h3>
                <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <Input
                  label="Section Name"
                  value={sectionForm.name}
                  onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                  required
                  placeholder="e.g., BSCS-1A"
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Select
                    label="Semester"
                    value={sectionForm.semester_id}
                    onChange={(e) => setSectionForm({ ...sectionForm, semester_id: e.target.value })}
                    required
                    options={semesters.map((semester) => ({
                      value: semester.id,
                      label: semester.name,
                    }))}
                  />
                  <Select
                    label="Program"
                    value={sectionForm.program_id}
                    onChange={(e) => setSectionForm({ ...sectionForm, program_id: e.target.value })}
                    required
                    options={programs.filter((program) => program.is_active).map((program) => ({
                      value: program.id,
                      label: `${program.code} - ${program.name}`,
                    }))}
                  />
                </div>
                <Select
                  label="Year Level"
                  value={sectionForm.year_level_id}
                  onChange={(e) => setSectionForm({ ...sectionForm, year_level_id: e.target.value })}
                  required
                  options={yearLevels.map((level) => ({
                    value: level.id,
                    label: level.name,
                  }))}
                />
                <Select
                  label="Academic Year"
                  value={sectionForm.academic_year_id}
                  onChange={(e) => setSectionForm({ ...sectionForm, academic_year_id: e.target.value })}
                  required
                  options={academicYears.map((year) => ({
                    value: year.id,
                    label: `${year.year_start}-${year.year_end}`,
                  }))}
                />
                <Input
                  type="number"
                  label="Maximum Students"
                  value={sectionForm.max_students}
                  onChange={(e) => setSectionForm({ ...sectionForm, max_students: parseInt(e.target.value) })}
                  required
                  min={1}
                />
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={sectionForm.is_active}
                    onChange={(e) => setSectionForm({ ...sectionForm, is_active: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm font-medium">Active</span>
                </label>
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3 sticky bottom-0 bg-white">
                <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={processing}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSaveSection} disabled={processing}>
                  {processing ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Schedule Modal */}
        {scheduleModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {editMode ? 'Edit Schedule' : 'Add Schedule'}
                </h3>
                <button onClick={() => setScheduleModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <Select
                  label="Section"
                  value={scheduleForm.section_id}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, section_id: e.target.value })}
                  required
                  options={sections
                    .filter((section) => section.is_active)
                    .map((section) => ({
                      value: section.id,
                      label: section.name,
                    }))}
                />
                <Select
                  label="Subject"
                  value={scheduleForm.subject_id}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, subject_id: e.target.value })}
                  required
                  options={subjects.map((subject) => ({
                    value: subject.id,
                    label: `${subject.code} - ${subject.description}`,
                  }))}
                />
                <Select
                  label="Instructor"
                  value={scheduleForm.instructor_id}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, instructor_id: e.target.value })}
                  options={instructors.map((instructor) => ({
                    value: instructor.id,
                    label: `${instructor.first_name} ${instructor.last_name}`,
                  }))}
                />
                <Select
                  label="Classroom"
                  value={scheduleForm.classroom_id}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, classroom_id: e.target.value })}
                  options={classrooms.map((classroom) => ({
                    value: classroom.id,
                    label: `${classroom.room_code} (${classroom.building}) - Capacity: ${classroom.capacity}`,
                  }))}
                />
                <Select
                  label="Day of Week"
                  value={scheduleForm.day_of_week}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, day_of_week: e.target.value })}
                  required
                  options={['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => ({
                    value: day,
                    label: day,
                  }))}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    type="time"
                    label="Start Time"
                    value={scheduleForm.start_time}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, start_time: e.target.value })}
                    required
                  />
                  <Input
                    type="time"
                    label="End Time"
                    value={scheduleForm.end_time}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, end_time: e.target.value })}
                    required
                  />
                </div>
                <Button variant="secondary" onClick={checkConflicts} className="w-full">
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Check for Conflicts
                </Button>
                {conflicts && (
                  <div className="space-y-2">
                    {conflicts.roomConflicts.length > 0 && (
                      <Alert variant="error" message={`Room conflict: ${conflicts.roomConflicts.length} schedule(s) overlap`} />
                    )}
                    {conflicts.instructorConflicts.length > 0 && (
                      <Alert variant="error" message={`Instructor conflict: ${conflicts.instructorConflicts.length} schedule(s) overlap`} />
                    )}
                    {conflicts.roomConflicts.length === 0 && conflicts.instructorConflicts.length === 0 && (
                      <Alert variant="success" message="No conflicts found!" />
                    )}
                  </div>
                )}
              </div>
              <div className="border-t px-6 py-4 flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setScheduleModalOpen(false)} disabled={processing}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSaveSchedule} disabled={processing}>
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
