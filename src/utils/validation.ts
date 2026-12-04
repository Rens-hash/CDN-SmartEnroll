/**
 * Validation utility functions
 */

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate Philippine mobile number
 */
export const isValidPhoneNumber = (phone: string): boolean => {
  // Accepts formats: 09XXXXXXXXX or +639XXXXXXXXX
  const phoneRegex = /^(09|\+639)\d{9}$/
  return phoneRegex.test(phone.replace(/\s/g, ''))
}

/**
 * Validate password strength
 */
export const isStrongPassword = (password: string): {
  isValid: boolean
  errors: string[]
} => {
  const errors: string[] = []

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long')
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter')
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter')
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Validate date is not in the future
 */
export const isValidBirthDate = (date: string): boolean => {
  const birthDate = new Date(date)
  const today = new Date()
  return birthDate <= today
}

/**
 * Validate age is within range
 */
export const isValidAge = (birthDate: string, minAge: number, maxAge: number): boolean => {
  const birth = new Date(birthDate)
  const today = new Date()
  const age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  
  const actualAge = monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())
    ? age - 1
    : age

  return actualAge >= minAge && actualAge <= maxAge
}

/**
 * Validate student number format
 */
export const isValidStudentNumber = (studentNumber: string): boolean => {
  // Format: YYYY-NNNN (year-sequence number)
  const studentNumberRegex = /^\d{4}-\d{4}$/
  return studentNumberRegex.test(studentNumber)
}

/**
 * Sanitize input to prevent XSS
 */
export const sanitizeInput = (input: string): string => {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
}

/**
 * Validate file type
 */
export const isValidFileType = (fileName: string, allowedTypes: string[]): boolean => {
  const extension = fileName.split('.').pop()?.toLowerCase()
  return extension ? allowedTypes.includes(extension) : false
}

/**
 * Validate file size (in MB)
 */
export const isValidFileSize = (fileSize: number, maxSizeMB: number): boolean => {
  const fileSizeMB = fileSize / (1024 * 1024)
  return fileSizeMB <= maxSizeMB
}

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

/**
 * Validate reference number format
 */
export const isValidReferenceNumber = (refNumber: string): boolean => {
  // Format: EN-YY-XXXXXX
  const refNumberRegex = /^EN-\d{2}-\d{6}$/
  return refNumberRegex.test(refNumber)
}

/**
 * Check if string contains only letters and spaces
 */
export const isAlphaWithSpaces = (str: string): boolean => {
  return /^[a-zA-Z\s]+$/.test(str)
}

/**
 * Check if string contains only numbers
 */
export const isNumeric = (str: string): boolean => {
  return /^\d+$/.test(str)
}

/**
 * Validate URL format
 */
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}
