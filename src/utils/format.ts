/**
 * Format utility functions for displaying data
 */

/**
 * Format full name
 */
export const formatFullName = (
  firstName: string,
  lastName: string,
  middleName?: string,
  suffix?: string
): string => {
  const parts = [firstName, middleName, lastName, suffix].filter(Boolean)
  return parts.join(' ')
}

/**
 * Format name in Last, First Middle format
 */
export const formatNameReverse = (
  firstName: string,
  lastName: string,
  middleName?: string
): string => {
  const middle = middleName ? ` ${middleName}` : ''
  return `${lastName}, ${firstName}${middle}`
}

/**
 * Format date to readable string
 */
export const formatDate = (date: string | Date): string => {
  const d = new Date(date)
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Format date to short format
 */
export const formatDateShort = (date: string | Date): string => {
  const d = new Date(date)
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Format time
 */
export const formatTime = (time: string): string => {
  const [hours, minutes] = time.split(':')
  const hour = parseInt(hours)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  return `${displayHour}:${minutes} ${ampm}`
}

/**
 * Format date and time
 */
export const formatDateTime = (dateTime: string | Date): string => {
  const d = new Date(dateTime)
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

/**
 * Format academic year
 */
export const formatAcademicYear = (yearStart: number, yearEnd: number): string => {
  return `${yearStart}-${yearEnd}`
}

/**
 * Format phone number
 */
export const formatPhoneNumber = (phone: string): string => {
  // Remove all non-numeric characters
  const cleaned = phone.replace(/\D/g, '')
  
  // Format as 09XX-XXX-XXXX
  if (cleaned.startsWith('09') && cleaned.length === 11) {
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 7)}-${cleaned.slice(7)}`
  }
  
  // Format as +63 9XX-XXX-XXXX
  if (cleaned.startsWith('639') && cleaned.length === 12) {
    return `+63 ${cleaned.slice(2, 5)}-${cleaned.slice(5, 8)}-${cleaned.slice(8)}`
  }
  
  return phone
}

/**
 * Format address
 */
export const formatAddress = (
  address?: string,
  barangay?: string,
  city?: string,
  province?: string,
  postalCode?: string
): string => {
  const parts = [address, barangay, city, province, postalCode].filter(
    (part): part is string => Boolean(part?.trim())
  )
  return parts.join(', ')
}

/**
 * Format enrollment status to display text
 */
export const formatEnrollmentStatus = (status: string): string => {
  const statusMap: Record<string, string> = {
    not_started: 'Not Started',
    in_progress: 'In Progress',
    submitted: 'Submitted',
    under_review: 'Under Review',
    requirements_incomplete: 'Requirements Incomplete',
    for_revision: 'For Revision',
    approved: 'Approved',
    officially_enrolled: 'Officially Enrolled',
    rejected: 'Rejected',
  }
  return statusMap[status] || status
}

/**
 * Format requirement status to display text
 */
export const formatRequirementStatus = (status: string): string => {
  const statusMap: Record<string, string> = {
    not_submitted: 'Not Submitted',
    submitted: 'Submitted',
    pending_verification: 'Pending Verification',
    verified: 'Verified',
    rejected: 'Rejected',
    needs_resubmission: 'Needs Resubmission',
  }
  return statusMap[status] || status
}

/**
 * Format student classification
 */
export const formatStudentClassification = (classification: string): string => {
  const classificationMap: Record<string, string> = {
    new: 'New Student',
    old: 'Continuing Student',
    transferee: 'Transferee',
    returning: 'Returning Student',
  }
  return classificationMap[classification] || classification
}

/**
 * Format units (handle decimal)
 */
export const formatUnits = (units: number): string => {
  return units % 1 === 0 ? units.toString() : units.toFixed(1)
}

/**
 * Format currency (PHP)
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(amount)
}

/**
 * Calculate age from birth date
 */
export const calculateAge = (birthDate: string): number => {
  const birth = new Date(birthDate)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--
  }
  
  return age
}

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

/**
 * Format relative time (e.g., "2 hours ago")
 */
export const formatRelativeTime = (date: string | Date): string => {
  const now = new Date()
  const past = new Date(date)
  const diffMs = now.getTime() - past.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) return 'just now'
  if (diffMin < 60) return `${diffMin} minute${diffMin > 1 ? 's' : ''} ago`
  if (diffHour < 24) return `${diffHour} hour${diffHour > 1 ? 's' : ''} ago`
  if (diffDay < 7) return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`
  
  return formatDateShort(date)
}

/**
 * Capitalize first letter
 */
export const capitalizeFirst = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

/**
 * Convert to title case
 */
export const toTitleCase = (str: string): string => {
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/**
 * Format file size in human-readable format
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

/**
 * Format enrollment status (generic)
 */
export const formatStatus = (status: string): string => {
  return status
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/**
 * Format time range
 */
export const formatTimeRange = (startTime: string, endTime: string): string => {
  return `${formatTime(startTime)} - ${formatTime(endTime)}`
}
