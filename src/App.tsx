import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider } from './lib/AuthContext'
import { ProtectedRoute } from './components/common/ProtectedRoute'
import { StudentLayout } from './components/student/StudentLayout'
import { AdminLayout } from './components/admin/AdminLayout'
import { EnrollmentProvider } from './hooks/useEnrollment'

// Public Pages
import LandingPage from './pages/LandingPage'

// Auth Pages
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard'
import EnrollmentForm from './pages/student/EnrollmentForm'
import RequirementsPage from './pages/student/RequirementsPage'
import SubjectSelectionPage from './pages/student/SubjectSelectionPage'
import EnrollmentReviewPage from './pages/student/EnrollmentReviewPage'
import StudentProfilePage from './pages/student/StudentProfilePage'
import { StudentProfileGuard } from './components/student/StudentProfileGuard'

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard'
import StudentManagementPage from './pages/admin/StudentManagementPage'
import EnrollmentManagementPage from './pages/admin/EnrollmentManagementPage'
import RequirementsManagementPage from './pages/admin/RequirementsManagementPage'
import ProgramManagementPage from './pages/admin/ProgramManagementPage'
import SubjectManagementPage from './pages/admin/SubjectManagementPage'
import ScheduleManagementPage from './pages/admin/ScheduleManagementPage'
import EnrollmentPeriodPage from './pages/admin/EnrollmentPeriodPage'
import ReportsPage from './pages/admin/ReportsPage'
import LandingPageManagementPage from './pages/admin/LandingPageManagementPage'

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
          {/* Student Routes */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <EnrollmentProvider>
                  <StudentLayout>
                    <Outlet />
                  </StudentLayout>
                </EnrollmentProvider>
              </ProtectedRoute>
            }
          >
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/enroll"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentProfileGuard>
                  <EnrollmentForm />
                </StudentProfileGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/requirements"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentProfileGuard>
                  <RequirementsPage />
                </StudentProfileGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/subjects"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentProfileGuard>
                  <SubjectSelectionPage />
                </StudentProfileGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/review"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentProfileGuard>
                  <EnrollmentReviewPage />
                </StudentProfileGuard>
              </ProtectedRoute>
            }
          />
          </Route>
          
          {/* Admin Routes */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['admin', 'registrar']}>
                <AdminLayout>
                  <Outlet />
                </AdminLayout>
              </ProtectedRoute>
            }
          >
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin', 'registrar']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/students"
            element={
              <ProtectedRoute allowedRoles={['admin', 'registrar']}>
                <StudentManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/enrollments"
            element={
              <ProtectedRoute allowedRoles={['admin', 'registrar']}>
                <EnrollmentManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/requirements"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <RequirementsManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/programs"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ProgramManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/subjects"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <SubjectManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/schedules"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ScheduleManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/enrollment-period"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <EnrollmentPeriodPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRoles={['admin', 'registrar']}>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/landing-page"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <LandingPageManagementPage />
              </ProtectedRoute>
            }
          />
          </Route>
          
          {/* Default Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App
