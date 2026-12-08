import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react'
import { useProfile } from './useProfile'
import {
  getCurrentEnrollmentApplication,
  getActiveEnrollmentPeriod,
  getEnrollmentStatistics,
} from '../services/enrollmentService'
import { EnrollmentApplication, EnrollmentPeriod } from '../types'

interface EnrollmentData {
  currentApplication: EnrollmentApplication | null
  enrollmentPeriod: EnrollmentPeriod | null
  statistics: {
    totalRequirements: number
    completedRequirements: number
    totalSubjects: number
    totalUnits: number
    progress: number
  }
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  hasActiveEnrollment: boolean
  canEnroll: boolean
}

const EnrollmentContext = createContext<EnrollmentData | null>(null)

const useEnrollmentData = (): EnrollmentData => {
  const { profile, loading: profileLoading } = useProfile()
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
    let cancelled = false

    const fetchEnrollmentData = async () => {
      if (profileLoading) return

      if (!profile || !('student_number' in profile)) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        
        // Fetch enrollment period
        const period = await getActiveEnrollmentPeriod()
        if (cancelled) return
        setEnrollmentPeriod(period)

        // Fetch current application
        const application = await getCurrentEnrollmentApplication(profile.id)
        if (cancelled) return
        setCurrentApplication(application)

        // Fetch statistics
        if (application) {
          const stats = await getEnrollmentStatistics(profile.id)
          if (cancelled) return
          setStatistics(stats)
        }

        setError(null)
      } catch (err: any) {
        if (cancelled) return
        console.error('Error fetching enrollment data:', err)
        setError(err.message || 'Failed to load enrollment data')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchEnrollmentData()
    return () => {
      cancelled = true
    }
  }, [profile, profileLoading])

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

export const EnrollmentProvider = ({ children }: { children: ReactNode }) => {
  const enrollment = useEnrollmentData()
  return createElement(EnrollmentContext.Provider, { value: enrollment }, children)
}

export const useEnrollment = () => {
  const enrollment = useContext(EnrollmentContext)
  if (!enrollment) {
    throw new Error('useEnrollment must be used within an EnrollmentProvider')
  }
  return enrollment
}
