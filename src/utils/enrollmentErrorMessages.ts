import { EnrollmentStatus } from '../types'

type EnrollmentAction = 'add_subject' | 'remove_subject' | 'submit_application'

const editableStatuses: EnrollmentStatus[] = ['in_progress', 'for_revision']

export const getEnrollmentActionErrorMessage = (
  error: unknown,
  status: EnrollmentStatus,
  action: EnrollmentAction
): string => {
  if (!editableStatuses.includes(status)) {
    if (status === 'submitted') {
      return 'Your application has already been submitted, so you cannot change it now. Contact the registrar if it needs to be returned for revision.'
    }

    return `Your application is ${status.replace(/_/g, ' ')} and cannot be changed right now. Contact the registrar for help.`
  }

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? error.code
      : undefined

  if (code === '23505' && action === 'add_subject') {
    return 'You have already selected this class.'
  }

  if (code === '42501') {
    return 'Your application could not be updated right now. Refresh the page and try again. If the problem continues, contact the registrar.'
  }

  switch (action) {
    case 'add_subject':
      return 'We could not add this class. Refresh the page and try again.'
    case 'remove_subject':
      return 'We could not remove this class. Refresh the page and try again.'
    case 'submit_application':
      return 'We could not submit your application. Refresh the page and try again.'
  }
}
