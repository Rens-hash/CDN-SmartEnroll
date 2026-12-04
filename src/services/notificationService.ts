import { supabase } from '../lib/supabase'
import type { Notification } from '../types'

type NotificationType = Notification['type']

/**
 * Get notifications for current user
 */
export const getUserNotifications = async (userId: string, limit: number = 10) => {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data
}

/**
 * Get unread notification count
 */
export const getUnreadCount = async (userId: string) => {
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (error) throw error
  return count || 0
}

/**
 * Mark notification as read
 */
export const markAsRead = async (notificationId: string) => {
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Mark all notifications as read for user
 */
export const markAllAsRead = async (userId: string) => {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (error) throw error
}

/**
 * Delete notification
 */
export const deleteNotification = async (notificationId: string) => {
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', notificationId)

  if (error) throw error
}

/**
 * Create notification
 */
export const createNotification = async (notification: {
  user_id: string
  type: NotificationType
  title: string
  message: string
  link?: string
}) => {
  const { data, error } = await supabase
    .from('notifications')
    .insert(notification)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Create notification for enrollment status change
 */
export const notifyEnrollmentStatusChange = async (
  userId: string,
  enrollmentId: string,
  status: string,
  remarks?: string
) => {
  const statusMessages: Record<string, string> = {
    submitted: 'Your enrollment application has been submitted successfully',
    under_review: 'Your enrollment application is now under review',
    requirements_incomplete: 'Additional requirements needed for your enrollment',
    for_revision: 'Your enrollment application needs revision',
    approved: 'Congratulations! Your enrollment has been approved',
    officially_enrolled: 'You are now officially enrolled',
    rejected: 'Your enrollment application has been rejected',
  }

  const title = `Enrollment Status Updated: ${status.replace(/_/g, ' ').toUpperCase()}`
  const message = remarks || statusMessages[status] || 'Your enrollment status has been updated'
  const type: NotificationType =
    status === 'approved' || status === 'officially_enrolled'
      ? 'success'
      : status === 'rejected'
        ? 'error'
        : status === 'requirements_incomplete' || status === 'for_revision'
          ? 'warning'
          : 'info'

  return createNotification({
    user_id: userId,
    type,
    title,
    message,
    link: status === 'requirements_incomplete' || status === 'for_revision'
      ? `/student/requirements?application=${encodeURIComponent(enrollmentId)}`
      : `/student/review?application=${encodeURIComponent(enrollmentId)}`,
  })
}

/**
 * Create notification for document verification
 */
export const notifyDocumentVerification = async (
  userId: string,
  documentId: string,
  status: string,
  remarks?: string
) => {
  const statusMessages: Record<string, string> = {
    verified: 'Your document has been verified',
    rejected: 'Your document was rejected and needs to be resubmitted',
    needs_resubmission: 'Your document needs to be resubmitted',
  }

  const title = `Document ${status === 'verified' ? 'Verified' : 'Requires Attention'}`
  const message = remarks || statusMessages[status] || 'Document status updated'
  const type: NotificationType =
    status === 'verified' ? 'success' : status === 'rejected' ? 'error' : 'warning'

  return createNotification({
    user_id: userId,
    type,
    title,
    message,
    link: `/student/requirements?document=${encodeURIComponent(documentId)}`,
  })
}

/**
 * Create system announcement for all users
 */
export const createSystemAnnouncement = async (
  title: string,
  message: string,
  userRole?: string
) => {
  // Get all users with the specified role (or all users if no role specified)
  let query = supabase.from('users').select('id')
  
  if (userRole) {
    query = query.eq('role', userRole)
  }

  const { data: users, error: usersError } = await query

  if (usersError) throw usersError
  if (!users?.length) return

  // Create notification for each user
  const notifications = users.map((user) => ({
    user_id: user.id,
    type: 'info',
    title,
    message,
  }))

  const { error } = await supabase.from('notifications').insert(notifications)

  if (error) throw error
}

/**
 * Subscribe to real-time notifications
 */
export const subscribeToNotifications = (
  userId: string,
  callback: (notification: Notification) => void,
  onStatusChange?: (status: string) => void
) => {
  const channel = supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        callback(payload.new as Notification)
      }
    )
    .subscribe((status) => onStatusChange?.(status))

  return channel
}

/**
 * Unsubscribe from notifications
 */
export const unsubscribeFromNotifications = (channel: any) => {
  supabase.removeChannel(channel)
}

/**
 * Get notification type icon and color
 */
export const getNotificationStyle = (type: string) => {
  const styles: Record<string, { icon: string; color: string; bgColor: string }> = {
    info: {
      icon: '🔔',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    success: {
      icon: '📢',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    warning: {
      icon: '⏰',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
    error: {
      icon: '⚠️',
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
    default: {
      icon: '🔔',
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
    },
  }

  return styles[type] || styles.default
}
