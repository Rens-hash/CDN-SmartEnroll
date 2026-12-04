import { useState, useEffect } from 'react'
import { useProfile } from './useProfile'
import {
  getCurrentEnrollmentApplication,
  getActiveEnrollmentPeriod,
  getEnrollmentStatistics,
} from '../services/enrollmentService'
import { EnrollmentApplication, EnrollmentPeriod } from '../types'

export const useEnrollment = () => {
  const { profile } = useProfile()
  const [currentApplication, setCurrentApplication] = useState<EnrollmentApplication | null>(null)
  const [enrollmentPeriod, setEnrollmentPeriod] = useState<EnrollmentPeriod | null>(null)
  const [statistics, setStatistics] = useState({
    totalRequirements: 0,
    completedRequirements: 0,
    totalSubjects: 0,
    totalUnits: 0,
    progress: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchEnrollmentData = async () => {
      if (!profile || !('student_number' in profile)) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        
        // Fetch enrollment period
        const period = await getActiveEnrollmentPeriod()
        setEnrollmentPeriod(period)

        // Fetch current application
        const application = await getCurrentEnrollmentApplication(profile.id)
        setCurrentApplication(application)

        // Fetch statistics
        if (application) {
          const stats = await getEnrollmentStatistics(profile.id)
          setStatistics(stats)
        }

        setError(null)
      } catch (err: any) {
        console.error('Error fetching enrollment data:', err)
        setError(err.message || 'Failed to load enrollment data')
      } finally {
        setLoading(false)
      }
    }

    fetchEnrollmentData()
  }, [profile])

  const refetch = async () => {
    if (!profile || !('student_number' in profile)) return

    try {
      const application = await getCurrentEnrollmentApplication(profile.id)
      setCurrentApplication(application)

      if (application) {
        const stats = await getEnrollmentStatistics(profile.id)
        setStatistics(stats)
      }
    } catch (err: any) {
      console.error('Error refetching enrollment data:', err)
    }
  }

  return {
    currentApplication,
    enrollmentPeriod,
    statistics,
    loading,
    error,
    refetch,
    hasActiveEnrollment: currentApplication !== null,
    canEnroll: enrollmentPeriod !== null && enrollmentPeriod.is_open,
  }
}
