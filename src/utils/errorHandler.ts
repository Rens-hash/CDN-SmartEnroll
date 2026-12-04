/**
 * Error handling utilities
 */

export interface AppError {
  message: string
  code?: string
  details?: any
}

/**
 * Parse Supabase error into user-friendly message
 */
export const parseSupabaseError = (error: any): AppError => {
  // Handle Supabase specific errors
  if (error.code) {
    switch (error.code) {
      case '23505': // Unique constraint violation
        if (error.message.includes('email')) {
          return {
            message: 'This email address is already registered',
            code: 'EMAIL_EXISTS',
            details: error,
          }
        }
        if (error.message.includes('student_number')) {
          return {
            message: 'This student number is already in use',
            code: 'STUDENT_NUMBER_EXISTS',
            details: error,
          }
        }
        return {
          message: 'This record already exists',
          code: 'DUPLICATE_ENTRY',
          details: error,
        }

      case '23503': // Foreign key violation
        return {
          message: 'Cannot complete operation due to related records',
          code: 'FOREIGN_KEY_VIOLATION',
          details: error,
        }

      case '42501': // Insufficient privileges
        return {
          message: 'You do not have permission to perform this action',
          code: 'PERMISSION_DENIED',
          details: error,
        }

      case 'PGRST116': // No rows returned
        return {
          message: 'Record not found',
          code: 'NOT_FOUND',
          details: error,
        }

      default:
        break
    }
  }

  // Handle auth errors
  if (error.message) {
    const msg = error.message.toLowerCase()

    if (msg.includes('invalid login credentials')) {
      return {
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS',
        details: error,
      }
    }

    if (msg.includes('email not confirmed')) {
      return {
        message: 'Please verify your email address before logging in',
        code: 'EMAIL_NOT_CONFIRMED',
        details: error,
      }
    }

    if (msg.includes('user already registered')) {
      return {
        message: 'This email address is already registered',
        code: 'USER_EXISTS',
        details: error,
      }
    }

    if (msg.includes('password should be at least')) {
      return {
        message: 'Password must be at least 6 characters long',
        code: 'WEAK_PASSWORD',
        details: error,
      }
    }
  }

  // Default error
  return {
    message: error.message || 'An unexpected error occurred. Please try again.',
    code: 'UNKNOWN_ERROR',
    details: error,
  }
}

/**
 * Log error for debugging
 */
export const logError = (error: any, context?: string) => {
  if (process.env.NODE_ENV === 'development') {
    console.error(`[Error${context ? ` - ${context}` : ''}]:`, error)
  }
  // In production, you might want to send this to an error tracking service
}

/**
 * Handle async operation errors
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
 * Create error message for form validation
 */
export const createValidationError = (field: string, message: string): Record<string, string> => {
  return { [field]: message }
}

/**
 * Combine multiple validation errors
 */
export const combineValidationErrors = (
  ...errors: Record<string, string>[]
): Record<string, string> => {
  return Object.assign({}, ...errors)
}
