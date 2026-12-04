import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { StudentLayout } from '../../components/student/StudentLayout'
import { Card } from '../../components/common/Card'
import { Button } from '../../components/common/Button'
import { Badge } from '../../components/common/Badge'
import { Loading } from '../../components/common/Loading'
import { Alert } from '../../components/common/Alert'
import { useProfile } from '../../hooks/useProfile'
import { useEnrollment } from '../../hooks/useEnrollment'
import { getEnrollmentActionErrorMessage } from '../../utils/enrollmentErrorMessages'
import {
  getAvailableSchedules,
  getEnrolledSubjects,
  addEnrollmentSubject,
  removeEnrollmentSubject,
  checkScheduleConflict,
  isSubjectAlreadyEnrolled,
  calculateTotalUnits,
  isSectionFull,
  updateEnrollmentUnits,
  groupSchedulesBySubject,
  formatTimeRange,
  getScheduleConflictsSummary,
} from '../../services/scheduleService'
import { ClassSchedule } from '../../types'
import { 
  BookOpen, 
  Clock, 
  Users, 
  MapPin,
  Plus,
  Trash2,
  Calendar,
  AlertCircle,
  CheckCircle2
} from 'lucide-react'
import { formatUnits } from '../../utils/format'

export default function SubjectSelectionPage() {
  const navigate = useNavigate()
  const { profile } = useProfile()
  const { currentApplication, refetch } = useEnrollment()
  const canEditSubjects =
    currentApplication?.status === 'in_progress' ||
    currentApplication?.status === 'for_revision'
  
  const [availableSchedules, setAvailableSchedules] = useState<ClassSchedule[]>([])
  const [enrolledSchedules, setEnrolledSchedules] = useState<ClassSchedule[]>([])
  const [enrollmentSubjectsMap, setEnrollmentSubjectsMap] = useState<Map<string, string>>(new Map())
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null)

  useEffect(() => {
    loadSchedules()
  }, [currentApplication])

  const loadSchedules = async () => {
    if (!currentApplication) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)

      // Load available schedules
      const schedules = await getAvailableSchedules(
        currentApplication.program_id,
        currentApplication.year_level_id,
        currentApplication.semester_id,
        currentApplication.academic_year_id
      )
      setAvailableSchedules(schedules)

      // Load enrolled subjects
      const enrolled = await getEnrolledSubjects(currentApplication.id)
      const enrolledScheds = enrolled.map(e => e.class_schedule).filter(Boolean) as ClassSchedule[]
      setEnrolledSchedules(enrolledScheds)

      // Create map of enrollment_subject IDs
      const map = new Map<string, string>()
      enrolled.forEach(e => {
        if (e.class_schedule_id) {
          map.set(e.class_schedule_id, e.id)
        }
      })
      setEnrollmentSubjectsMap(map)

    } catch (err: any) {
      console.error('Error loading schedules:', err)
      setError(err.message || 'Failed to load schedules')
    } finally {
      setLoading(false)
    }
  }

  const handleAddSubject = async (schedule: ClassSchedule) => {
    if (!currentApplication || !canEditSubjects) return

    setError('')
    setSuccess('')

    // Check for conflicts
    const conflicts = getScheduleConflictsSummary(schedule, enrolledSchedules)
    if (conflicts.length > 0) {
      setError(conflicts.join('. '))
      return
    }

    try {
      setProcessing(schedule.id)

      await addEnrollmentSubject(currentApplication.id, schedule.id)
      
      // Update enrolled schedules
      const newEnrolled = [...enrolledSchedules, schedule]
      setEnrolledSchedules(newEnrolled)

      // Update total units
      const totalUnits = calculateTotalUnits(newEnrolled)
      await updateEnrollmentUnits(currentApplication.id, totalUnits)

      setSuccess(`Added ${schedule.subject?.description} successfully!`)
      await loadSchedules()
      await refetch()
    } catch (err: any) {
      console.error('Error adding subject:', err)
      setError(getEnrollmentActionErrorMessage(err, currentApplication.status, 'add_subject'))
    } finally {
      setProcessing(null)
    }
  }

  const handleRemoveSubject = async (schedule: ClassSchedule) => {
    if (!currentApplication || !canEditSubjects) return
    if (!confirm(`Remove ${schedule.subject?.description} from your enrollment?`)) return

    const enrollmentSubjectId = enrollmentSubjectsMap.get(schedule.id)
    if (!enrollmentSubjectId) return

    try {
      setProcessing(schedule.id)

      await removeEnrollmentSubject(enrollmentSubjectId)
      
      // Update enrolled schedules
      const newEnrolled = enrolledSchedules.filter(s => s.id !== schedule.id)
      setEnrolledSchedules(newEnrolled)

      // Update total units
      const totalUnits = calculateTotalUnits(newEnrolled)
      await updateEnrollmentUnits(currentApplication.id, totalUnits)

      setSuccess(`Removed ${schedule.subject?.description} successfully!`)
      await loadSchedules()
      await refetch()
    } catch (err: any) {
      console.error('Error removing subject:', err)
      setError(getEnrollmentActionErrorMessage(err, currentApplication.status, 'remove_subject'))
    } finally {
      setProcessing(null)
    }
  }

  if (!currentApplication) {
    return (
      <StudentLayout currentApplication={currentApplication}>
        <Alert
          variant="warning"
          title="No Active Enrollment"
          message="Please complete your enrollment form first before selecting subjects."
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
        <Loading fullScreen message="Loading available subjects..." />
      </StudentLayout>
    )
  }

  const groupedSchedules = groupSchedulesBySubject(availableSchedules)
  const totalUnits = calculateTotalUnits(enrolledSchedules)

  return (
    <StudentLayout currentApplication={currentApplication}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">Subject Selection</h1>
          <p className="text-gray-600">
            Browse available subjects and select your class schedules for this semester
          </p>
        </div>

        {/* Summary Card */}
        <Card className="mb-6 bg-gradient-to-r from-primary-50 to-blue-50 border-primary-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Your Enrollment</h3>
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary-600" />
                  <span className="text-gray-600">
                    <strong>{enrolledSchedules.length}</strong> subjects selected
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary-600" />
                  <span className="text-gray-600">
                    <strong>{formatUnits(totalUnits)}</strong> total units
                  </span>
                </div>
              </div>
            </div>
            <Button
              variant="primary"
              onClick={() => navigate('/student/review')}
              disabled={!canEditSubjects || enrolledSchedules.length === 0}
            >
              {canEditSubjects ? 'Review & Submit' : 'View Application'}
            </Button>
          </div>
        </Card>

        {/* Alerts */}
        {error && (
          <Alert variant="error" message={error} onClose={() => setError('')} className="mb-6" />
        )}
        {success && (
          <Alert variant="success" message={success} onClose={() => setSuccess('')} className="mb-6" />
        )}
        {!canEditSubjects && (
          <Alert
            variant="warning"
            title="Subject selection is locked"
            message={`This application is ${currentApplication.status.replace('_', ' ')}. Contact the registrar if it needs to be reopened for revision.`}
            className="mb-6"
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Available Subjects */}
          <div className="lg:col-span-2">
            <Card title="Available Subjects" subtitle="Select your classes for this semester">
              {groupedSchedules.size === 0 ? (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">
                    No class schedules are configured for your selected program, year level,
                    semester, and academic year. Please contact the registrar to add an active
                    section and its class schedules.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {Array.from(groupedSchedules.entries()).map(([subjectId, schedules]) => {
                    const subject = schedules[0]?.subject
                    if (!subject) return null

                    const isExpanded = selectedSubjectId === subjectId
                    const isEnrolled = isSubjectAlreadyEnrolled(subjectId, enrolledSchedules)

                    return (
                      <div key={subjectId} className="border rounded-lg overflow-hidden">
                        <div
                          className="p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
                          onClick={() => setSelectedSubjectId(isExpanded ? null : subjectId)}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-semibold text-gray-900">{subject.description}</h4>
                              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-600">
                                <span className="font-mono">{subject.code}</span>
                                <span>•</span>
                                <span>{formatUnits(subject.total_units)} units</span>
                                <span>•</span>
                                <span>{schedules.length} section{schedules.length > 1 ? 's' : ''}</span>
                              </div>
                            </div>
                            {isEnrolled && (
                              <Badge variant="success">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Enrolled
                              </Badge>
                            )}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="p-4 space-y-3 border-t">
                            {schedules.map((schedule) => {
                              const isScheduleEnrolled = enrolledSchedules.some(s => s.id === schedule.id)
                              const conflicts = getScheduleConflictsSummary(schedule, enrolledSchedules)
                              const hasConflicts = conflicts.length > 0 && !isScheduleEnrolled
                              const isFull = isSectionFull(schedule)
                              const isProcessing = processing === schedule.id

                              return (
                                <div
                                  key={schedule.id}
                                  className={`p-4 border-2 rounded-lg ${
                                    isScheduleEnrolled
                                      ? 'border-green-500 bg-green-50'
                                      : hasConflicts || isFull
                                      ? 'border-red-200 bg-red-50'
                                      : 'border-gray-200 bg-white'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1 space-y-2">
                                      <div className="flex items-center gap-2">
                                        <Badge variant="info">{schedule.section?.name}</Badge>
                                        {isFull && <Badge variant="danger">Full</Badge>}
                                      </div>

                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                                        <div className="flex items-center gap-2 text-gray-600">
                                          <Calendar className="w-4 h-4" />
                                          <span>{schedule.day_of_week}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-600">
                                          <Clock className="w-4 h-4" />
                                          <span>{formatTimeRange(schedule.start_time, schedule.end_time)}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-600">
                                          <Users className="w-4 h-4" />
                                          <span>{schedule.instructor?.first_name} {schedule.instructor?.last_name}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-gray-600">
                                          <MapPin className="w-4 h-4" />
                                          <span>{schedule.classroom?.room_code}</span>
                                        </div>
                                      </div>

                                      {schedule.section && (
                                        <div className="text-xs text-gray-500">
                                          Slots: {schedule.enrolled_count}/{schedule.section.max_students}
                                        </div>
                                      )}

                                      {hasConflicts && (
                                        <div className="flex items-start gap-2 text-sm text-red-700 mt-2">
                                          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                          <div>
                                            {conflicts.map((conflict, idx) => (
                                              <div key={idx}>{conflict}</div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>

                                    {canEditSubjects && (
                                    <div>
                                      {isScheduleEnrolled ? (
                                        <Button
                                          variant="danger"
                                          size="sm"
                                          icon={Trash2}
                                          onClick={() => handleRemoveSubject(schedule)}
                                          disabled={isProcessing}
                                        >
                                          Remove
                                        </Button>
                                      ) : (
                                        <Button
                                          variant="primary"
                                          size="sm"
                                          icon={Plus}
                                          onClick={() => handleAddSubject(schedule)}
                                          disabled={hasConflicts || isFull || isProcessing}
                                        >
                                          Add
                                        </Button>
                                      )}
                                    </div>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Weekly Schedule Preview */}
          <div>
            <Card title="Your Schedule" subtitle="Weekly class schedule">
              {enrolledSchedules.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-sm text-gray-600">No classes selected yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((day) => {
                    const daySchedules = enrolledSchedules.filter(s => s.day_of_week === day)
                    if (daySchedules.length === 0) return null

                    return (
                      <div key={day} className="border-l-4 border-primary-500 pl-3">
                        <h4 className="font-semibold text-gray-900 mb-2">{day}</h4>
                        <div className="space-y-2">
                          {daySchedules
                            .sort((a, b) => a.start_time.localeCompare(b.start_time))
                            .map((schedule) => (
                              <div key={schedule.id} className="text-sm">
                                <div className="font-medium text-gray-900">
                                  {schedule.subject?.code}
                                </div>
                                <div className="text-xs text-gray-600">
                                  {formatTimeRange(schedule.start_time, schedule.end_time)}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {schedule.classroom?.room_code}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>

        {/* Navigation */}
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button
            variant="secondary"
            onClick={() => navigate('/student/requirements')}
            className="w-full sm:w-auto"
          >
            Back to Requirements
          </Button>
          <Button
            variant="primary"
            onClick={() => navigate('/student/review')}
            disabled={enrolledSchedules.length === 0}
            className="w-full sm:w-auto"
          >
            Continue to Review
          </Button>
        </div>
      </div>
    </StudentLayout>
  )
}
