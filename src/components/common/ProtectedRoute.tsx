import { Navigate } from 'react-router-dom'
import { useAuth } from '../../lib/AuthContext'
import { UserRole } from '../../types'
import { Loading } from './Loading'

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles: UserRole[]
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, role, loading } = useAuth()

  if (loading) {
    return <Loading fullScreen message="Verifying access..." />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (role && !allowedRoles.includes(role)) {
    // Redirect to appropriate dashboard based on role
    if (role === 'student') {
      return <Navigate to="/student/dashboard" replace />
    } else if (role === 'admin' || role === 'registrar') {
      return <Navigate to="/admin/dashboard" replace />
    }
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
