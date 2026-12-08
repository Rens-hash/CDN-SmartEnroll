import React, { createContext, useContext } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/AuthContext'
import { NotificationBell } from '../common/NotificationBell'
import {
  LayoutDashboard,
  Users,
  FileText,
  BookOpen,
  Calendar,
  Settings,
  School,
  ClipboardList,
  BarChart3,
  LogOut,
  Menu,
  X,
  Moon,
  Sun,
  Newspaper,
} from 'lucide-react'

interface AdminLayoutProps {
  children: React.ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const isNested = useContext(AdminLayoutContext)
  if (isNested) return <>{children}</>

  return <AdminLayoutShell>{children}</AdminLayoutShell>
}

const AdminLayoutContext = createContext(false)

function AdminLayoutShell({ children }: AdminLayoutProps) {
  const { user, role, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [darkMode, setDarkMode] = React.useState(
    () => window.localStorage.getItem('admin-portal-theme') === 'dark'
  )

  React.useEffect(() => {
    window.localStorage.setItem('admin-portal-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  React.useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const navigation = [
    { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Students', href: '/admin/students', icon: Users },
    { name: 'Enrollments', href: '/admin/enrollments', icon: FileText },
    ...(role === 'admin'
      ? [
          { name: 'Programs', href: '/admin/programs', icon: School },
          { name: 'Subjects', href: '/admin/subjects', icon: BookOpen },
          { name: 'Schedules', href: '/admin/schedules', icon: Calendar },
          { name: 'Requirements', href: '/admin/requirements', icon: ClipboardList },
          { name: 'Enrollment Period', href: '/admin/enrollment-period', icon: Settings },
          { name: 'Landing Page', href: '/admin/landing-page', icon: Newspaper },
        ]
      : []),
    { name: 'Reports', href: '/admin/reports', icon: BarChart3 },
  ]
  const portalName = role === 'registrar' ? 'Registrar Portal' : 'Admin Portal'
  const roleName = role === 'registrar' ? 'Registrar' : 'Administrator'

  const isActive = (href: string) => location.pathname === href

  return (
    <AdminLayoutContext.Provider value={true}>
    <div className={`admin-portal ${darkMode ? 'portal-theme-dark' : ''} min-h-screen bg-gray-50`}>
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div className="flex min-h-16 items-center justify-between gap-2 py-2 sm:gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-md text-gray-600 hover:bg-gray-100"
              >
                {mobileMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
              <Link to="/admin/dashboard" className="flex min-w-0 items-center gap-2">
                <img src="/logo.jpg" alt="Colegio de Naujan" className="h-9 w-9 shrink-0 rounded-full border-2 border-secondary-400 sm:h-10 sm:w-10" />
                <div className="min-w-0">
                  <h1 className="truncate text-base font-bold text-primary-700 sm:text-lg">SMART ENROLL</h1>
                  <p className="text-xs text-gray-500">{portalName}</p>
                </div>
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              {/* Notification Bell */}
              {user && <NotificationBell userId={user.id} />}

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

              <div className="hidden min-w-0 max-w-40 text-right sm:block">
                <p className="text-sm font-medium text-gray-900">{roleName}</p>
                <p className="truncate text-xs text-gray-500">{user?.email}</p>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 sm:px-4"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar Navigation - Desktop */}
          <nav className="hidden lg:block w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <ul className="space-y-1">
                {navigation.map((item) => {
                  const Icon = item.icon
                  const active = isActive(item.href)
                  return (
                    <li key={item.name}>
                      <Link
                        to={item.href}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                          active
                            ? 'bg-primary-50 text-primary-700'
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        {item.name}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          </nav>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <div className="lg:hidden fixed inset-0 z-50 bg-black bg-opacity-50">
              <div className="h-full w-64 max-w-[85vw] overflow-y-auto bg-white p-4 shadow-xl">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">Menu</h2>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 rounded-md text-gray-600 hover:bg-gray-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <ul className="space-y-1">
                  {navigation.map((item) => {
                    const Icon = item.icon
                    const active = isActive(item.href)
                    return (
                      <li key={item.name}>
                        <Link
                          to={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                            active
                              ? 'bg-primary-50 text-primary-700'
                              : 'text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                          {item.name}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          )}

          {/* Main Content */}
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
          <p className="text-center text-sm text-gray-600">
            © 2024 Colegio de Naujan - SMART ENROLL System
          </p>
        </div>
      </footer>
    </div>
    </AdminLayoutContext.Provider>
  )
}
