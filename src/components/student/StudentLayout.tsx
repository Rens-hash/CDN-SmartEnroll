import React, { createContext, useContext, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/AuthContext'
import { useProfile } from '../../hooks/useProfile'
import { useEnrollment } from '../../hooks/useEnrollment'
import { Button } from '../common/Button'
import { NotificationBell } from '../common/NotificationBell'
import { Loading } from '../common/Loading'
import { 
  Home,
  FileText, 
  Upload,
  BookOpen, 
  CheckSquare,
  User,
  LogOut,
  Moon,
  Sun
} from 'lucide-react'
import { formatFullName } from '../../utils/format'
import { isStudentProfileComplete } from '../../utils/studentProfile'
import { EnrollmentApplication } from '../../types'
import { isEnrollmentFormComplete } from '../../services/enrollmentService'

interface StudentLayoutProps {
  children: React.ReactNode
  currentApplication?: EnrollmentApplication | null
}

const StudentLayoutContext = createContext(false)

export const StudentLayout: React.FC<StudentLayoutProps> = (props) => {
  const isNested = useContext(StudentLayoutContext)
  if (isNested) return <>{props.children}</>

  return <StudentLayoutShell {...props} />
}

const StudentLayoutShell: React.FC<StudentLayoutProps> = ({ children, currentApplication }) => {
  const location = useLocation()
  const { signOut, user } = useAuth()
  const { profile } = useProfile()
  const enrollment = useEnrollment()
  const [darkMode, setDarkMode] = useState(
    () => window.localStorage.getItem('student-portal-theme') === 'dark'
  )

  useEffect(() => {
    window.localStorage.setItem('student-portal-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  if (enrollment.loading) {
    return <Loading fullScreen message="Loading your portal..." />
  }

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  const activeApplication = currentApplication ?? enrollment.currentApplication
  const canEditEnrollmentForm =
    !activeApplication ||
    activeApplication.status === 'for_revision' ||
    (activeApplication.status === 'in_progress' &&
      !isEnrollmentFormComplete(activeApplication))
  const studentProfile = profile && 'student_number' in profile ? profile : null
  const profileComplete = isStudentProfileComplete(studentProfile)

  const navigation = [
    { name: 'Dashboard', href: '/student/dashboard', icon: Home },
    ...(profileComplete
      ? [
          ...(canEditEnrollmentForm
            ? [{ name: 'Enroll', href: '/student/enroll', icon: FileText }]
            : []),
          { name: 'Requirements', href: '/student/requirements', icon: Upload },
          { name: 'Subjects', href: '/student/subjects', icon: BookOpen },
          { name: 'Review', href: '/student/review', icon: CheckSquare },
        ]
      : []),
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <StudentLayoutContext.Provider value={true}>
    <div className={`student-portal ${darkMode ? 'portal-theme-dark' : ''} min-h-screen bg-gray-50`}>
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 py-3 sm:py-4">
            {/* Logo */}
            <Link to="/student/dashboard" className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <img src="/logo.jpg" alt="Colegio de Naujan" className="h-10 w-10 shrink-0 rounded-full border-2 border-secondary-400 sm:h-12 sm:w-12" />
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold text-primary-700 sm:text-xl">SMART ENROLL</h1>
                <p className="text-xs text-gray-500">Student Portal</p>
              </div>
            </Link>

            {/* User Menu */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-4">
              {/* Notification Bell */}
              {user && <NotificationBell userId={user.id} />}
              
              <div className="hidden min-w-0 max-w-40 items-center space-x-2 md:flex">
                <User className="h-5 w-5 shrink-0 text-gray-600" />
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium text-gray-900">
                    {profile && 'student_number' in profile
                      ? formatFullName(profile.first_name, profile.last_name, profile.middle_name)
                      : user?.email}
                  </p>
                  {profile && 'student_number' in profile && profile.student_number && (
                    <p className="truncate text-xs text-gray-500">{profile.student_number}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDarkMode((enabled) => !enabled)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-pressed={darkMode}
                title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSignOut}
                icon={LogOut}
                aria-label="Sign out"
                className="px-2 sm:px-3"
              >
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex space-x-1 overflow-x-auto pb-2 -mb-px">
            {navigation.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`
                    flex items-center space-x-2 px-4 py-2 border-b-2 text-sm font-medium transition-colors whitespace-nowrap
                    ${
                      active
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
          <p className="text-center text-sm text-gray-500">
            © 2024 Colegio de Naujan. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
    </StudentLayoutContext.Provider>
  )
}
