import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Bell, X, Check, Trash2 } from 'lucide-react'
import {
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  subscribeToNotifications,
  unsubscribeFromNotifications,
  getNotificationStyle,
} from '../../services/notificationService'
import { formatDate } from '../../utils/format'

interface NotificationBellProps {
  userId: string
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ userId }) => {
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    void loadNotifications()
    void loadUnreadCount()

    // Subscribe to real-time notifications
    const channel = subscribeToNotifications(userId, (newNotification) => {
      setNotifications((prev) => [
        newNotification,
        ...prev.filter((notification) => notification.id !== newNotification.id),
      ].slice(0, 20))
      void loadUnreadCount()
    }, (status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        setError('Live notifications are unavailable. Please refresh to try again.')
      } else if (status === 'SUBSCRIBED') {
        setError('')
      }
    })

    return () => {
      unsubscribeFromNotifications(channel)
    }
  }, [userId])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const loadNotifications = async () => {
    try {
      setLoading(true)
      const data = await getUserNotifications(userId, 20)
      setNotifications(data)
      setError('')
    } catch (error) {
      console.error('Failed to load notifications:', error)
      setError('Could not load notifications. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const loadUnreadCount = async () => {
    try {
      const count = await getUnreadCount(userId)
      setUnreadCount(count)
    } catch (error) {
      console.error('Failed to load unread count:', error)
      setError('Could not load notification count. Please try again.')
    }
  }

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markAsRead(notificationId)
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
      setError('')
    } catch (error) {
      console.error('Failed to mark as read:', error)
      setError('Could not mark the notification as read.')
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead(userId)
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
      setError('')
    } catch (error) {
      console.error('Failed to mark all as read:', error)
      setError('Could not mark notifications as read.')
    }
  }

  const handleDelete = async (notificationId: string) => {
    try {
      await deleteNotification(notificationId)
      const notification = notifications.find((n) => n.id === notificationId)
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId))
      if (notification && !notification.is_read) {
        setUnreadCount((prev) => Math.max(0, prev - 1))
      }
      setError('')
    } catch (error) {
      console.error('Failed to delete notification:', error)
      setError('Could not delete the notification.')
    }
  }

  const getTimeAgo = (date: string) => {
    const now = new Date()
    const notificationDate = new Date(date)
    const diffInSeconds = Math.floor((now.getTime() - notificationDate.getTime()) / 1000)

    if (diffInSeconds < 60) return 'Just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
    return formatDate(date)
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => {
          const opening = !isOpen
          setIsOpen(opening)
          if (opening) {
            void loadNotifications()
            void loadUnreadCount()
          }
        }}
        className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <Bell className="w-5 h-5" />
        <span className="sr-only">Notifications</span>
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 inline-flex items-center justify-center w-4 h-4 text-xs font-bold text-white bg-red-500 rounded-full">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-[calc(100vw-1.5rem)] max-w-96 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg sm:w-96">
          <div className="border-b border-gray-200 px-4 py-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">
              Notifications {unreadCount > 0 && `(${unreadCount})`}
            </h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="text-xs text-primary-600 hover:text-primary-700 font-medium"
              >
                Mark all as read
              </button>
            )}
          </div>

          {error && (
            <div role="alert" className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="max-h-[calc(100dvh-9rem)] overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-gray-500">
                <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full mx-auto"></div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Bell className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p className="text-sm">{error ? 'Notifications could not be loaded' : 'No notifications yet'}</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.map((notification) => {
                  const style = getNotificationStyle(notification.type)
                  return (
                    <div
                      key={notification.id}
                      className={`p-4 hover:bg-gray-50 transition-colors ${
                        !notification.is_read ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`flex-shrink-0 w-8 h-8 rounded-full ${style.bgColor} flex items-center justify-center text-lg`}>
                          {style.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          {typeof notification.link === 'string' &&
                          notification.link.startsWith('/') &&
                          !notification.link.startsWith('//') ? (
                            <Link
                              to={notification.link}
                              onClick={() => {
                                setIsOpen(false)
                                if (!notification.is_read) void handleMarkAsRead(notification.id)
                              }}
                              className={`block text-sm font-medium ${style.color} mb-1`}
                            >
                              {notification.title}
                            </Link>
                          ) : (
                            <p className={`text-sm font-medium ${style.color} mb-1`}>
                              {notification.title}
                            </p>
                          )}
                          <p className="text-sm text-gray-600 mb-2">{notification.message}</p>
                          <p className="text-xs text-gray-500">{getTimeAgo(notification.created_at)}</p>
                        </div>
                        <div className="flex-shrink-0 flex items-center gap-1">
                          {!notification.is_read && (
                            <button
                              onClick={() => handleMarkAsRead(notification.id)}
                              className="p-1 text-gray-400 hover:text-blue-600 rounded"
                              title="Mark as read"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(notification.id)}
                            className="p-1 text-gray-400 hover:text-red-600 rounded"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
