'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/Header'
import Link from 'next/link'
import Image from 'next/image'

interface Notification {
  _id: string
  type: 'review_like' | 'review_comment' | 'follow' | 'comment_reply' | 'list_like' | 'new_follower'
  payload: {
    actorId?: {
      _id: string
      username: string
      name: string
      avatarUrl?: string
    }
    reviewId?: string
    gameId?: number
    gameTitle?: string
    message?: string
  }
  read: boolean
  createdAt: string
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    setToken(storedToken)
    if (storedToken) {
      fetchNotifications()
    } else {
      setLoading(false)
    }
  }, [])

  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/notifications', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setNotifications(data.notifications || [])
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      fetchNotifications()
    } catch (error) {
      console.error('Failed to mark as read:', error)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return 'just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
    return date.toLocaleDateString()
  }

  const getNotificationMessage = (notification: Notification) => {
    const actor = notification.payload.actorId?.name || notification.payload.actorId?.username
    switch (notification.type) {
      case 'review_like':
        return `${actor} liked your review`
      case 'review_comment':
        return `${actor} commented on your review`
      case 'follow':
        return `${actor} started following you`
      case 'comment_reply':
        return `${actor} replied to your comment`
      case 'list_like':
        return `${actor} liked your list`
      case 'new_follower':
        return `${actor} followed you`
      default:
        return 'New notification'
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <Header />
        <div className="flex items-center justify-center py-20">
          <p className="text-text-muted-light dark:text-text-muted-dark">
            Please <a href="/auth/login" className="text-primary hover:underline">sign in</a> to view notifications.
          </p>
        </div>
      </div>
    )
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden">
      <Header />
      <main className="flex w-full flex-1 flex-col items-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-2xl">
          <div className="mb-8 flex items-center justify-between">
            <h1 className="text-3xl font-bold tracking-tight text-text-light dark:text-text-dark">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-sm font-medium text-primary hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>

          {loading ? (
            <div className="text-center py-12 text-text-muted-light dark:text-text-muted-dark">
              Loading...
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-12 bg-card-light dark:bg-card-dark rounded-xl">
              <p className="text-text-muted-light dark:text-text-muted-dark">
                No notifications yet.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifications.map((notification) => (
                <Link
                  key={notification._id}
                  href={
                    notification.payload.reviewId
                      ? `/games/${notification.payload.gameId}#review-${notification.payload.reviewId}`
                      : notification.payload.actorId
                        ? `/users/${notification.payload.actorId.username}`
                        : '#'
                  }
                  className={`flex items-start gap-4 p-4 rounded-xl bg-card-light dark:bg-card-dark transition-colors ${
                    !notification.read
                      ? 'bg-primary/5 dark:bg-primary/10 border-l-4 border-primary'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-gray-700 overflow-hidden flex-shrink-0">
                    {notification.payload.actorId?.avatarUrl ? (
                      <Image
                        src={notification.payload.actorId.avatarUrl}
                        alt={notification.payload.actorId.username}
                        width={40}
                        height={40}
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/40" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-light dark:text-text-dark">
                      {getNotificationMessage(notification)}
                    </p>
                    {notification.payload.gameTitle && (
                      <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-1">
                        {notification.payload.gameTitle}
                      </p>
                    )}
                    <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-1">
                      {formatDate(notification.createdAt)}
                    </p>
                  </div>
                  {!notification.read && (
                    <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

