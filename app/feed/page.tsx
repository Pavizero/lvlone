'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/Header'
import ReviewCard from '@/components/ReviewCard'
import Link from 'next/link'
import Image from 'next/image'

interface Activity {
  _id: string
  userId: {
    _id: string
    username: string
    name: string
    avatarUrl?: string
  }
  type: 'review' | 'status' | 'list' | 'follow'
  payload: any
  createdAt: string
}

export default function FeedPage() {
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    setToken(storedToken)
  }, [])

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    fetchFeed()
  }, [token])

  const fetchFeed = async () => {
    try {
      const response = await fetch('/api/feed', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setActivities(data.activities || [])
      }
    } catch (error) {
      console.error('Failed to fetch feed:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <Header />
        <div className="flex items-center justify-center py-20">
          <p className="text-text-muted-light dark:text-text-muted-dark">
            Please <a href="/auth/login" className="text-primary hover:underline">sign in</a> to view your feed.
          </p>
        </div>
      </div>
    )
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

  return (
    <div className="relative flex min-h-screen w-full flex-col">
      <Header />
      <main className="flex w-full flex-1 justify-center py-8">
        <div className="flex w-full max-w-xl flex-col gap-6 px-4">
          <h1 className="text-2xl font-bold text-text-light dark:text-text-dark">Activity Feed</h1>

          {loading ? (
            <div className="text-center py-12 text-text-muted-light dark:text-text-muted-dark">
              Loading...
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-12 text-text-muted-light dark:text-text-muted-dark">
              No activity yet. Follow users to see their activity in your feed!
            </div>
          ) : (
            activities.map((activity) => (
              <div
                key={activity._id}
                className="flex flex-col rounded-xl bg-card-light dark:bg-card-dark shadow-lg p-4"
              >
                <div className="flex items-start gap-4">
                  <div className="mt-1 h-10 w-10 flex-shrink-0 rounded-full bg-gray-300 dark:bg-gray-700 overflow-hidden">
                    {activity.userId.avatarUrl ? (
                      <Image
                        src={activity.userId.avatarUrl}
                        alt={activity.userId.username}
                        width={40}
                        height={40}
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/40" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex items-baseline gap-2">
                      <Link
                        href={`/users/${activity.userId.username}`}
                        className="font-semibold text-text-light dark:text-text-dark hover:text-primary"
                      >
                        {activity.userId.name || activity.userId.username}
                      </Link>
                      <span className="text-sm text-text-muted-light dark:text-text-muted-dark">
                        {activity.type === 'review' && 'reviewed'}
                        {activity.type === 'status' && 'updated status for'}
                        {activity.type === 'list' && 'created a list'}
                        {activity.type === 'follow' && 'followed'}
                      </span>
                      {activity.payload.title && (
                        <Link
                          href={`/games/${activity.payload.gameId}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          {activity.payload.title}
                        </Link>
                      )}
                    </div>
                    <p className="text-xs text-text-muted-light dark:text-text-muted-dark">
                      {formatDate(activity.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  )
}

