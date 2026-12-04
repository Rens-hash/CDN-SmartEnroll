import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from './supabase'
import { UserRole } from '../types'

interface AuthContextType {
  user: User | null
  session: Session | null
  role: UserRole | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, role: UserRole) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState<UserRole | null>(null)
  const [loading, setLoading] = useState(true)
  const [initError, setInitError] = useState<string | null>(null)

  useEffect(() => {
    // Check if Supabase credentials are configured
    if (!isSupabaseConfigured) {
      setInitError(
        'Supabase configuration is missing or invalid. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel, then redeploy.'
      )
      setLoading(false)
      return
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchUserRole(session.user.id)
      } else {
        setLoading(false)
      }
    }).catch((error) => {
      console.error('Error getting session:', error)
      setInitError('Failed to connect to Supabase. Please check your credentials.')
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchUserRole(session.user.id)
      } else {
        setRole(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchUserRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('role')
        .eq('id', userId)
        .single()

      if (error) throw error
      setRole(data?.role as UserRole || null)
    } catch (error) {
      console.error('Error fetching user role:', error)
      setRole(null)
    } finally {
      setLoading(false)
    }
  }

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
  }

  const signUp = async (email: string, password: string, userRole: UserRole) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { role: userRole },
      },
    })
    if (error) throw error
    
    if (data.user && userRole !== 'student') {
      // Insert user role into users table
      const { error: roleError } = await supabase
        .from('users')
        .insert({
          id: data.user.id,
          email: data.user.email,
          role: userRole,
        })
      
      if (roleError) throw roleError
    }
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setUser(null)
    setSession(null)
    setRole(null)
  }

  const value = {
    user,
    session,
    role,
    loading,
    signIn,
    signUp,
    signOut,
  }

  // Show error screen if Supabase is not configured
  if (initError) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '2rem',
        backgroundColor: '#f9fafb',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        <div style={{
          maxWidth: '600px',
          backgroundColor: 'white',
          padding: '2rem',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          border: '1px solid #e5e7eb'
        }}>
          <h1 style={{ color: '#dc2626', marginBottom: '1rem', fontSize: '1.5rem' }}>
            ⚠️ Configuration Required
          </h1>
          <p style={{ color: '#374151', marginBottom: '1.5rem', lineHeight: '1.6' }}>
            {initError}
          </p>
          <div style={{ backgroundColor: '#f3f4f6', padding: '1rem', borderRadius: '4px', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1rem', marginBottom: '0.5rem', color: '#1f2937' }}>
              Setup Instructions:
            </h2>
            <ol style={{ marginLeft: '1.5rem', color: '#4b5563', lineHeight: '1.8' }}>
              <li>In Vercel, open your project and go to Settings → Environment Variables.</li>
              <li>
                Add <code style={{ backgroundColor: '#e5e7eb', padding: '2px 6px', borderRadius: '3px' }}>VITE_SUPABASE_URL</code> and{' '}
                <code style={{ backgroundColor: '#e5e7eb', padding: '2px 6px', borderRadius: '3px' }}>VITE_SUPABASE_ANON_KEY</code>
                {' '}using the Project URL and anon/public key from Supabase Project Settings → API.
              </li>
              <li>Select Production (and Preview if needed), save, then redeploy the latest deployment.</li>
              <li>For local development, put the same values in the root `.env` file and restart `npm run dev`.</li>
            </ol>
          </div>
          <p style={{ color: '#4b5563', marginBottom: '1rem', fontSize: '0.9rem', lineHeight: '1.6' }}>
            Vite reads these values during the build. Use only the anon/public key in the frontend; never use the Supabase service-role key.
          </p>
          <div style={{ backgroundColor: '#fef3c7', padding: '1rem', borderRadius: '4px', border: '1px solid #fcd34d' }}>
            <strong style={{ color: '#92400e' }}>Note:</strong>
            <p style={{ color: '#78350f', marginTop: '0.5rem', fontSize: '0.9rem' }}>
              You'll also need to run the database migrations from the <code style={{ backgroundColor: '#fde68a', padding: '2px 6px', borderRadius: '3px' }}>database/migrations</code> folder in your Supabase SQL Editor.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
