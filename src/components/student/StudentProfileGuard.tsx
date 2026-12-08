import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { Alert } from '../common/Alert'
import { Button } from '../common/Button'
import { Loading } from '../common/Loading'
import { useProfile } from '../../hooks/useProfile'
import { isStudentProfileComplete } from '../../utils/studentProfile'

interface StudentProfileGuardProps {
  children: ReactNode
}

export function StudentProfileGuard({ children }: StudentProfileGuardProps) {
  const { profile, loading, error, refetchProfile } = useProfile()
  const studentProfile = profile && 'student_number' in profile ? profile : null

  if (loading) {
    return <Loading fullScreen message="Checking your profile..." />
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <Alert variant="error" title="Profile could not be checked" message={error} />
        <Button className="mt-4" onClick={() => void refetchProfile()}>
          Try again
        </Button>
      </div>
    )
  }

  if (!isStudentProfileComplete(studentProfile)) {
    return <Navigate to="/student/profile" replace />
  }

  return <>{children}</>
}
