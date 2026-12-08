import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/AuthContext'
import { getUserProfile, signInWithGoogle } from '../../services/authService'
import { isStudentProfileComplete } from '../../utils/studentProfile'
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler'
import { Input } from '../../components/common/Input'
import { Button } from '../../components/common/Button'
import AnimatedBackground from '../../components/common/AnimatedBackground'
import { LogIn, ArrowLeft, GraduationCap, Mail, Lock, Eye, EyeOff, ShieldCheck, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, user, role } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Get success message from navigation state
  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message)
      // Clear the message from location state
      window.history.replaceState({}, document.title)
    }
  }, [location])

  useEffect(() => {
    if (!user || !role) return

    let active = true
    const redirectByRole = async () => {
      if (role === 'student') {
        try {
          const profile = await getUserProfile(user.id, role)
          const studentProfile =
            profile && 'student_number' in profile ? profile : null
          if (!active) return

          navigate(
            isStudentProfileComplete(studentProfile)
              ? '/student/dashboard'
              : '/student/profile',
            { replace: true }
          )
        } catch (profileError) {
          console.error('Failed to check student profile before redirect:', profileError)
          if (active) {
            setError('Could not load your profile. Please try again.')
          }
        }
      } else {
        navigate('/admin/dashboard', { replace: true })
      }
    }

    void redirectByRole()
    return () => {
      active = false
    }
  }, [user, role, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading || googleLoading) return

    setError('')
    setSuccessMessage('')
    setLoading(true)

    try {
      await signIn(email, password)
      // Navigation will be handled by the useEffect above
    } catch (err: any) {
      setError(getUserFriendlyErrorMessage(err, 'Could not sign in. Please check your details and try again.'))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    if (loading || googleLoading) return

    setError('')
    setSuccessMessage('')
    setGoogleLoading(true)

    try {
      await signInWithGoogle(`${window.location.origin}/login`)
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err, 'Could not start Google sign-in. Please try again.'))
      setGoogleLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4 text-white">
      <AnimatedBackground />

      {/* Back to home */}
      <Link
        to="/"
        className="glass-card absolute left-4 top-4 z-20 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-primary-100 transition-colors hover:text-white sm:left-6 sm:top-6"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </Link>

      <div className="reveal relative z-10 w-full max-w-md py-12">
        {/* Logo and Title */}
        <div className="mb-8 text-center">
          <div className="mb-5 inline-flex items-center justify-center">
            <div className="rounded-full border border-white/20 bg-white/10 p-1.5 shadow-2xl shadow-black/30 backdrop-blur-sm">
              <img
                src="/logo.jpg"
                alt="Colegio de Naujan"
                className="h-24 w-24 rounded-full border-4 border-secondary-400 object-cover shadow-lg shadow-secondary-500/20"
              />
            </div>
          </div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.3em] text-secondary-300">
            Colegio de Naujan
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">SMART ENROLL</h1>
          <p className="mt-2 text-sm text-primary-100">Enrollment Portal</p>
        </div>

        {/* Login Card */}
        <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-primary-950/55 p-6 shadow-2xl shadow-black/40 backdrop-blur-2xl sm:p-8">
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-secondary-300/80 to-transparent" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-primary-400/15 blur-3xl" />

          <div className="relative mb-7 flex items-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-secondary-300 shadow-lg shadow-black/20">
              <LogIn className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-white">Welcome back</h2>
              <p className="text-sm text-primary-100">Sign in to continue to your account</p>
            </div>
          </div>

          {successMessage && (
            <div className="mb-4 rounded-xl border border-emerald-300/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
              {successMessage}
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-red-300/30 bg-red-400/10 px-4 py-3 text-sm text-red-100">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="relative space-y-5">
            <div className="relative">
              <label htmlFor="login-email" className="mb-2 block text-sm font-medium text-primary-50">
                Email Address
              </label>
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                autoComplete="email"
                className="rounded-xl border-white/15 bg-white/10 pl-11 !text-white placeholder:text-white/45 transition-colors focus:border-secondary-300/70 focus:bg-white/15 focus:ring-secondary-300/40"
              />
              <Mail className="pointer-events-none absolute left-3.5 top-[2.8rem] h-5 w-5 text-primary-200" />
            </div>

            <div className="relative">
              <label htmlFor="login-password" className="mb-2 block text-sm font-medium text-primary-50">
                Password
              </label>
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                autoComplete="current-password"
                className="rounded-xl border-white/15 bg-white/10 py-3 pl-11 pr-12 !text-white placeholder:text-white/45 transition-colors focus:border-secondary-300/70 focus:bg-white/15 focus:ring-secondary-300/40"
              />
              <Lock className="pointer-events-none absolute left-3.5 top-[2.8rem] h-5 w-5 text-primary-200" />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-3 top-[2.65rem] rounded-lg p-1.5 text-primary-100 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-secondary-300/70"
              >
                {showPassword
                  ? <EyeOff className="h-5 w-5" aria-hidden="true" />
                  : <Eye className="h-5 w-5" aria-hidden="true" />}
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="mt-1 w-full rounded-xl bg-gradient-to-r from-secondary-300 via-secondary-400 to-secondary-500 py-3 !text-primary-950 shadow-lg shadow-secondary-500/20 transition-transform hover:-translate-y-0.5 hover:brightness-105"
              loading={loading || googleLoading}
              icon={LogIn}
            >
              Sign In
            </Button>
          </form>

          <div className="relative my-5 flex items-center">
            <div className="h-px flex-1 bg-white/10" />
            <span className="px-3 text-xs uppercase tracking-wider text-primary-200/80">
              or continue with
            </span>
            <div className="h-px flex-1 bg-white/10" />
          </div>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading || googleLoading}
            className="relative flex w-full items-center justify-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 font-semibold text-white transition-colors hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-secondary-300/70 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {googleLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-sm font-bold text-primary-700">
                G
              </span>
            )}
            Continue with Google
          </button>

          <div className="relative mt-7 border-t border-white/10 pt-6 text-center">
            <p className="text-sm text-primary-100">
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold text-secondary-300 transition-colors hover:text-secondary-200">
                Register as Student
              </Link>
            </p>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-primary-200/80">
            <ShieldCheck className="h-4 w-4 text-secondary-300" />
            <span>Your account information is protected</span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-center">
          <GraduationCap className="h-4 w-4 text-primary-200" />
          <p className="text-sm text-primary-100">
            © {new Date().getFullYear()} Colegio de Naujan. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}
