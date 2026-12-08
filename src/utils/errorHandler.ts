/**
 * Error handling utilities
 */

export interface AppError {
  message: string
  code?: string
  details?: unknown
}

interface ErrorWithDetails {
  code?: unknown
  message?: unknown
  details?: unknown
  hint?: unknown
}

const isErrorWithDetails = (error: unknown): error is ErrorWithDetails =>
  typeof error === 'object' && error !== null

const getErrorMessage = (error: unknown): string => {
  if (typeof error === 'string') return error
  if (error instanceof Error) return error.message
  if (isErrorWithDetails(error) && typeof error.message === 'string') return error.message
  return ''
}

const getErrorCode = (error: unknown): string | undefined =>
  isErrorWithDetails(error) && typeof error.code === 'string' ? error.code : undefined

const isTechnicalErrorMessage = (message: string): boolean =>
  /\b(?:SQLSTATE|PostgreSQL|PostgREST|PGRST\d+|foreign key|duplicate key|violates .*constraint|constraint .*violat|column .* does not exist|relation .* does not exist|schema .* does not exist|permission denied for table|row-level security policy|invalid input syntax for|null value in column|database error saving)\b/i.test(
    message
  )

/**
 * Return an error message that is safe and understandable to show in the UI.
 */
export const getUserFriendlyErrorMessage = (
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string => {
  const message = getErrorMessage(error).trim()
  const normalizedMessage = message.toLowerCase()
  const code = getErrorCode(error)

  if (code === '23503' || /\bforeign key\b|violates foreign key constraint/i.test(message)) {
    if (
      normalizedMessage.includes('academic_year') ||
      normalizedMessage.includes('academic year') ||
      fallback.toLowerCase().includes('academic year')
    ) {
      return 'This academic year is still used by class schedules or enrollment records. Remove or update those records before deleting it.'
    }

    return 'This item is still being used by other records. Remove or update those records before trying again.'
  }

  if (code === '23505' || /\bduplicate key\b|already exists/i.test(message)) {
    if (normalizedMessage.includes('reference_number')) {
      return 'We could not submit this application because its reference number conflicts with another submission. Please try again.'
    }
    if (normalizedMessage.includes('academic_years_single_active')) {
      return 'Only one academic year can be active at a time. Refresh and choose the active year again.'
    }
    if (normalizedMessage.includes('email')) {
      return 'This email address is already registered.'
    }
    if (normalizedMessage.includes('student_number')) {
      return 'This student number is already in use.'
    }
    if (normalizedMessage.includes('academic_year')) {
      return 'An academic year with these dates already exists.'
    }
    return 'This record already exists. Check the information and try again.'
  }

  if (code === '42501') {
    return 'You do not have permission to perform this action.'
  }
  if (code === 'PGRST116') {
    return 'We could not find the requested record. Refresh the page and try again.'
  }
  if (code === '23502' || code === '23514') {
    return 'Some required information is missing or invalid. Check the form and try again.'
  }

  if (
    normalizedMessage.includes('invalid login credentials') ||
    normalizedMessage.includes('invalid_credentials')
  ) {
    return 'Invalid email or password.'
  }
  if (normalizedMessage.includes('email not confirmed')) {
    return 'Please verify your email address before signing in.'
  }
  if (normalizedMessage.includes('user already registered')) {
    return 'This email address is already registered.'
  }
  if (normalizedMessage.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.'
  }

  if (!message || isTechnicalErrorMessage(message)) return fallback
  return message
}

/**
 * Parse Supabase errors into a safe, user-friendly message.
 */
export const parseSupabaseError = (error: unknown): AppError => ({
  message: getUserFriendlyErrorMessage(error),
  code: getErrorCode(error) || 'UNKNOWN_ERROR',
  details: isErrorWithDetails(error) ? error : undefined,
})

/**
 * Log error for debugging.
 */
export const logError = (error: unknown, context?: string) => {
  if (import.meta.env.DEV) {
    console.error(`[Error${context ? ` - ${context}` : ''}]:`, error)
  }
}

/**
 * Handle async operation errors.
 */
export const handleAsyncError = async <T>(
  operation: () => Promise<T>,
  context?: string
): Promise<[T | null, AppError | null]> => {
  try {
    const result = await operation()
    return [result, null]
  } catch (error) {
    logError(error, context)
    return [null, parseSupabaseError(error)]
  }
}

/**
 * Create error message for form validation.
 */
export const createValidationError = (field: string, message: string): Record<string, string> => ({
  [field]: message,
})

/**
 * Combine multiple validation errors.
 */
export const combineValidationErrors = (
  ...errors: Record<string, string>[]
): Record<string, string> => Object.assign({}, ...errors)
