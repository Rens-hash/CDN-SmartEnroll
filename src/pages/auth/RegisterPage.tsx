import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Input } from '../../components/common/Input'
import { Select } from '../../components/common/Select'
import { Button } from '../../components/common/Button'
import AnimatedBackground from '../../components/common/AnimatedBackground'
import { useAuth } from '../../lib/AuthContext'
import { supabase } from '../../lib/supabase'
import { getUserFriendlyErrorMessage } from '../../utils/errorHandler'
import {
  registerStudent,
  signInWithGoogle,
  completeGoogleStudentRegistration,
  resendStudentRegistrationCode,
  StudentRegistrationData,
  StudentProfileRegistrationData,
  verifyStudentRegistration,
} from '../../services/authService'
import { StudentClassification } from '../../types'
import {
  UserPlus,
  ArrowLeft,
  User,
  Phone,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react'

const FIELD_CLASS =
  'rounded-xl border-white/15 bg-white/10 !text-white placeholder:text-white/45 transition-colors focus:border-secondary-300/70 focus:bg-white/15 focus:ring-secondary-300/40'

export default function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, role, loading: authLoading } = useAuth()
  const googleOAuthCallback = new URLSearchParams(location.search).get('oauth') === 'google'
  const [formData, setFormData] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    studentClassification: '' as StudentClassification | '',
    email: '',
    contactNumber: '',
    dateOfBirth: '',
    gender: '',
    civilStatus: '',
    nationality: 'Filipino',
    address: '',
    city: '',
    province: '',
    postalCode: '',
    password: '',
    confirmPassword: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [awaitingEmailCode, setAwaitingEmailCode] = useState(false)
  const [emailCode, setEmailCode] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isGoogleRegistration, setIsGoogleRegistration] = useState(false)
  const [checkingGoogleAccount, setCheckingGoogleAccount] = useState(false)

  const getStudentProfileData = (): StudentProfileRegistrationData => {
    if (!formData.studentClassification) {
      throw new Error('Choose your student classification to continue.')
    }

    return {
      email: formData.email,
      firstName: formData.firstName,
      middleName: formData.middleName,
      lastName: formData.lastName,
      studentClassification: formData.studentClassification,
      contactNumber: formData.contactNumber,
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender,
      civilStatus: formData.civilStatus,
      nationality: formData.nationality,
      address: formData.address,
      city: formData.city,
      province: formData.province,
      postalCode: formData.postalCode,
    }
  }

  const getRegistrationData = (): StudentRegistrationData => ({
    ...getStudentProfileData(),
    password: formData.password,
    role: 'student',
  })

  useEffect(() => {
    if (!googleOAuthCallback) return
    if (authLoading) {
      setCheckingGoogleAccount(true)
      return
    }

    if (!user) {
      setCheckingGoogleAccount(false)
      setError('Google sign-in did not finish. Please try again.')
      return
    }

    let active = true
    setCheckingGoogleAccount(true)

    const prepareGoogleRegistration = async () => {
      try {
        const isGoogleAccount =
          user.app_metadata.provider === 'google' ||
          user.identities?.some((identity) => identity.provider === 'google')
        if (!isGoogleAccount) {
          throw new Error('Please continue with the Google account you selected.')
        }
        if (role !== 'student') {
          throw new Error(
            role
              ? 'This Google account is not a student account. Please use the appropriate sign-in page.'
              : 'We could not set up your student account. Please apply the Google sign-in database migration and try again.'
          )
        }

        const { data: existingProfile, error: profileError } = await supabase
          .from('student_profiles')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle()

        if (profileError) throw profileError
        if (existingProfile) {
          navigate('/student/dashboard', { replace: true })
          return
        }

        const metadata = user.user_metadata || {}
        const fullName = String(metadata.full_name || metadata.name || '').trim()
        const nameParts = fullName ? fullName.split(/\s+/) : []

        if (active) {
          setFormData((previous) => ({
            ...previous,
            email: user.email || '',
            firstName: String(metadata.given_name || nameParts[0] || ''),
            lastName: String(metadata.family_name || nameParts.slice(1).join(' ') || ''),
          }))
          setIsGoogleRegistration(true)
        }
      } catch (err: any) {
        if (active) {
          setError(getUserFriendlyErrorMessage(err, 'Could not prepare your Google account. Please try again.'))
        }
      } finally {
        if (active) setCheckingGoogleAccount(false)
      }
    }

    void prepareGoogleRegistration()
    return () => {
      active = false
    }
  }, [authLoading, googleOAuthCallback, navigate, role, user])

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required'
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required'
    if (!formData.email.trim()) newErrors.email = 'Email is required'
    if (!formData.studentClassification) newErrors.studentClassification = 'Student classification is required'
    if (!formData.contactNumber.trim()) newErrors.contactNumber = 'Contact number is required'
    if (!formData.dateOfBirth) newErrors.dateOfBirth = 'Date of birth is required'
    if (!formData.gender) newErrors.gender = 'Gender is required'
    if (!formData.civilStatus) newErrors.civilStatus = 'Civil status is required'
    if (!formData.address.trim()) newErrors.address = 'Address is required'
    if (!formData.city.trim()) newErrors.city = 'City is required'
    if (!formData.province.trim()) newErrors.province = 'Province is required'
    if (!isGoogleRegistration) {
      if (!formData.password) newErrors.password = 'Password is required'
      if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters'
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
    // Clear error for this field
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: '',
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    if (!validateForm()) {
      return
    }

    setLoading(true)

    try {
      if (isGoogleRegistration) {
        await completeGoogleStudentRegistration(getStudentProfileData())
        navigate('/student/dashboard', { replace: true })
        return
      }

      const result = await registerStudent(getRegistrationData())

      if (result.requiresEmailConfirmation) {
        setAwaitingEmailCode(true)
        setSuccessMessage(`A verification code has been sent to ${formData.email}.`)
        return
      }

      navigate('/login', {
        state: {
          message: 'Account created successfully! Please sign in.',
        },
      })
    } catch (err: any) {
      setError(
        getUserFriendlyErrorMessage(
          err,
          'Could not create your account. Please try again or contact the registrar if the problem continues.'
        )
      )
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError('')
    setSuccessMessage('')
    setLoading(true)

    try {
      await signInWithGoogle(`${window.location.origin}/register?oauth=google`)
    } catch (err: any) {
      setError(getUserFriendlyErrorMessage(err, 'Could not start Google sign-in. Please try again.'))
      setLoading(false)
    }
  }

  const handleVerifyEmailCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    if (!/^\d{6}$/.test(emailCode)) {
      setError('Enter the six-digit code sent to your email.')
      return
    }

    setLoading(true)
    try {
      await verifyStudentRegistration(getRegistrationData(), emailCode)
      navigate('/login', {
        state: {
          message: 'Email verified and account created successfully. Please sign in.',
        },
      })
    } catch (err: any) {
      setError(getUserFriendlyErrorMessage(err, 'Could not verify your email. Check the code and try again.'))
    } finally {
      setLoading(false)
    }
  }

  const handleResendEmailCode = async () => {
    setError('')
    setSuccessMessage('')
    setLoading(true)

    try {
      await resendStudentRegistrationCode(formData.email)
      setSuccessMessage(`A new verification code has been sent to ${formData.email}.`)
    } catch (err: any) {
      setError(getUserFriendlyErrorMessage(err, 'Could not resend the verification code. Please try again.'))
    } finally {
      setLoading(false)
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

      <div className="reveal relative z-10 w-full max-w-3xl py-16">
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
          <p className="mt-2 text-sm text-primary-100">Student Account Registration</p>
        </div>

        {/* Registration Card */}
        <div className="auth-glass-card relative overflow-hidden rounded-3xl border border-white/20 bg-primary-950/55 p-6 shadow-2xl shadow-black/40 backdrop-blur-2xl sm:p-8">
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-secondary-300/80 to-transparent" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-primary-400/15 blur-3xl" />

          <div className="relative mb-6 flex items-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-secondary-300 shadow-lg shadow-black/20">
              <UserPlus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-white">
                {isGoogleRegistration ? 'Complete Your Student Profile' : 'Create Student Account'}
              </h2>
              <p className="text-sm text-primary-100">
                {isGoogleRegistration
                  ? 'Your Google email is verified. Complete the details below to finish registration.'
                  : 'Fill out the details below to get started'}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-300/30 bg-red-400/10 px-4 py-3 text-sm text-red-100">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 rounded-xl border border-emerald-300/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
              {successMessage}
            </div>
          )}

          {googleOAuthCallback && (authLoading || checkingGoogleAccount) ? (
            <div className="relative flex items-center justify-center gap-3 py-8 text-sm text-primary-100" role="status">
              <Loader2 className="h-5 w-5 animate-spin text-secondary-300" />
              <span>Connecting your Google account...</span>
            </div>
          ) : awaitingEmailCode ? (
            <div className="relative space-y-5">
              <p className="text-sm text-primary-100">
                Enter the six-digit code sent to <strong>{formData.email}</strong> to verify your email.
              </p>
              <form onSubmit={handleVerifyEmailCode} className="space-y-4">
                <Input
                  type="text"
                  name="emailCode"
                  label="Email verification code"
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  className={FIELD_CLASS}
                />
                <Button
                  type="submit"
                  variant="primary"
                  className="w-full rounded-xl bg-gradient-to-r from-secondary-300 via-secondary-400 to-secondary-500 py-3 !text-primary-950 shadow-lg shadow-secondary-500/20 hover:brightness-105"
                  loading={loading}
                  disabled={emailCode.length !== 6}
                  icon={Mail}
                >
                  Verify Email
                </Button>
              </form>
              <Button
                type="button"
                variant="outline"
                className="w-full rounded-xl border-white/25 py-3 !text-white hover:bg-white/10"
                loading={loading}
                onClick={handleResendEmailCode}
              >
                Resend verification code
              </Button>
            </div>
          ) : (
          <>
          {!isGoogleRegistration && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="relative mb-5 flex w-full items-center justify-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 font-semibold text-white transition-colors hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-secondary-300/70 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-sm font-bold text-primary-700">
                  G
                </span>
                Continue with Google
              </button>
              <div className="relative mb-5 flex items-center">
                <div className="h-px flex-1 bg-white/10" />
                <span className="px-3 text-xs uppercase tracking-wider text-primary-200/80">
                  or register with email
                </span>
                <div className="h-px flex-1 bg-white/10" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="relative space-y-6">
            {/* Personal Information */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-secondary-300">
                  <User className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-semibold text-white">Personal Information</h3>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Input
                  type="text"
                  name="firstName"
                  label="First Name"
                  value={formData.firstName}
                  onChange={handleChange}
                  error={errors.firstName}
                  required
                  className={FIELD_CLASS}
                />
                <Input
                  type="text"
                  name="middleName"
                  label="Middle Name"
                  value={formData.middleName}
                  onChange={handleChange}
                  className={FIELD_CLASS}
                />
                <Input
                  type="text"
                  name="lastName"
                  label="Last Name"
                  value={formData.lastName}
                  onChange={handleChange}
                  error={errors.lastName}
                  required
                  className={FIELD_CLASS}
                />
              </div>

              <div className="mt-4">
                <Select
                  name="studentClassification"
                  label="Student Classification"
                  value={formData.studentClassification}
                  onChange={handleChange}
                  error={errors.studentClassification}
                  required
                  className={FIELD_CLASS}
                  options={[
                    { value: 'new', label: 'New Student' },
                    { value: 'old', label: 'Continuing Student (Old Student)' },
                    { value: 'transferee', label: 'Transferee' },
                    { value: 'returning', label: 'Returning Student' },
                  ]}
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input
                  type="date"
                  name="dateOfBirth"
                  label="Date of Birth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  error={errors.dateOfBirth}
                  required
                  className={FIELD_CLASS}
                />
                <Select
                  name="gender"
                  label="Gender"
                  value={formData.gender}
                  onChange={handleChange}
                  error={errors.gender}
                  required
                  className={FIELD_CLASS}
                  options={[
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <Select
                  name="civilStatus"
                  label="Civil Status"
                  value={formData.civilStatus}
                  onChange={handleChange}
                  error={errors.civilStatus}
                  required
                  className={FIELD_CLASS}
                  options={[
                    { value: 'Single', label: 'Single' },
                    { value: 'Married', label: 'Married' },
                    { value: 'Widowed', label: 'Widowed' },
                    { value: 'Separated', label: 'Separated' },
                  ]}
                />
                <Input
                  type="text"
                  name="nationality"
                  label="Nationality"
                  value={formData.nationality}
                  onChange={handleChange}
                  required
                  className={FIELD_CLASS}
                />
              </div>
            </div>

            {/* Contact Information */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-secondary-300">
                  <Phone className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-semibold text-white">Contact Information</h3>
              </div>
              <Input
                type="email"
                name="email"
                label="Email Address"
                value={formData.email}
                onChange={handleChange}
                error={errors.email}
                required
                disabled={isGoogleRegistration}
                className={FIELD_CLASS}
              />

              <Input
                type="tel"
                name="contactNumber"
                label="Contact Number"
                value={formData.contactNumber}
                onChange={handleChange}
                error={errors.contactNumber}
                required
                placeholder="09XX XXX XXXX"
                className={`mt-4 ${FIELD_CLASS}`}
              />

              <Input
                type="text"
                name="address"
                label="Complete Address"
                value={formData.address}
                onChange={handleChange}
                error={errors.address}
                required
                placeholder="House No., Street, Barangay"
                className={`mt-4 ${FIELD_CLASS}`}
              />

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <Input
                  type="text"
                  name="city"
                  label="City/Municipality"
                  value={formData.city}
                  onChange={handleChange}
                  error={errors.city}
                  required
                  className={FIELD_CLASS}
                />
                <Input
                  type="text"
                  name="province"
                  label="Province"
                  value={formData.province}
                  onChange={handleChange}
                  error={errors.province}
                  required
                  className={FIELD_CLASS}
                />
                <Input
                  type="text"
                  name="postalCode"
                  label="Postal Code"
                  value={formData.postalCode}
                  onChange={handleChange}
                  className={FIELD_CLASS}
                />
              </div>
            </div>

            {/* Account Security */}
            {!isGoogleRegistration && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-secondary-300">
                  <Lock className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-semibold text-white">Account Security</h3>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    label="Password"
                    value={formData.password}
                    onChange={handleChange}
                    error={errors.password}
                    required
                    helperText="At least 6 characters"
                    className={`${FIELD_CLASS} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-3 top-8 rounded p-1 text-primary-100 hover:text-white focus:outline-none focus:ring-2 focus:ring-secondary-300/70"
                  >
                    {showPassword
                      ? <EyeOff className="h-5 w-5" aria-hidden="true" />
                      : <Eye className="h-5 w-5" aria-hidden="true" />}
                  </button>
                </div>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    label="Confirm Password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    error={errors.confirmPassword}
                    required
                    className={`${FIELD_CLASS} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    aria-pressed={showConfirmPassword}
                    className="absolute right-3 top-8 rounded p-1 text-primary-100 hover:text-white focus:outline-none focus:ring-2 focus:ring-secondary-300/70"
                  >
                    {showConfirmPassword
                      ? <EyeOff className="h-5 w-5" aria-hidden="true" />
                      : <Eye className="h-5 w-5" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="w-full rounded-xl bg-gradient-to-r from-secondary-300 via-secondary-400 to-secondary-500 py-3 !text-primary-950 shadow-lg shadow-secondary-500/20 transition-transform hover:-translate-y-0.5 hover:brightness-105"
              loading={loading}
              icon={UserPlus}
            >
              {isGoogleRegistration ? 'Complete Registration' : 'Create Account'}
            </Button>
          </form>
          </>
          )}

          <div className="relative mt-6 border-t border-white/10 pt-6 text-center">
            <p className="text-sm text-primary-100">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-secondary-300 transition-colors hover:text-secondary-200">
                Sign In
              </Link>
            </p>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-primary-200/80">
            <Lock className="h-4 w-4 text-secondary-300" />
            <span>Your account information is protected</span>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-primary-100">
            © {new Date().getFullYear()} Colegio de Naujan. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}
