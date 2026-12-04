import { useState, useEffect } from 'react'
import { useAuth } from '../lib/AuthContext'
import { getUserProfile } from '../services/authService'
import { StudentProfile, AdminProfile } from '../types'

type Profile = StudentProfile | AdminProfile | null

export const useProfile = () => {
  const { user, role } = useAuth()
  const [profile, setProfile] = useState<Profile>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user || !role) {
        setProfile(null)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const profileData = await getUserProfile(user.id, role)
        setProfile(profileData)
        setError(null)
      } catch (err: any) {
        console.error('Error fetching profile:', err)
        setError(err.message || 'Failed to fetch profile')
        setProfile(null)
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [user, role])

  const refetchProfile = async () => {
    if (!user || !role) return

    try {
      setLoading(true)
      const profileData = await getUserProfile(user.id, role)
      setProfile(profileData)
      setError(null)
    } catch (err: any) {
      console.error('Error refetching profile:', err)
      setError(err.message || 'Failed to refetch profile')
    } finally {
      setLoading(false)
    }
  }

  return {
    profile,
    loading,
    error,
    refetchProfile,
    isStudent: role === 'student',
    isAdmin: role === 'admin',
    isRegistrar: role === 'registrar',
  }
}
