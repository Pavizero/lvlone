'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/Header'
import Link from 'next/link'
import Image from 'next/image'

interface Friend {
  _id: string
  username: string
  name: string
  avatarUrl?: string
  stats?: {
    gamesCount: number
    reviewsCount: number
    followersCount: number
    followingCount: number
  }
}

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setError('Please sign in to view your friends')
      setLoading(false)
      return
    }

    // Fetch following list from friends API
    fetch('/api/friends', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error('Failed to fetch friends')
        }
        return res.json()
      })
      .then((data) => {
        setFriends(data.friends || [])
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load friends:', err)
        setError('Failed to load friends')
        setLoading(false)
      })
  }, [])

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8 px-4">
              <div className="flex justify-between items-center">
                <h1 className="text-[32px] font-bold leading-tight tracking-[-0.015em] text-text-light dark:text-text-dark">
                  Friends
                </h1>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : error ? (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                  <p className="text-yellow-800 dark:text-yellow-200 font-medium">{error}</p>
                </div>
              ) : friends.length === 0 ? (
                <div className="text-center py-12 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl">
                  <div className="inline-block p-4 rounded-full bg-primary/10 dark:bg-primary/20 mb-4">
                    <span className="material-symbols-outlined text-4xl text-primary">people</span>
                  </div>
                  <p className="text-text-muted-light dark:text-text-muted-dark mb-4">No friends yet.</p>
                  <Link
                    href="/users/discover"
                    className="inline-block px-6 py-3 rounded-xl bg-primary text-white font-bold hover:bg-opacity-90 transition-colors"
                  >
                    Discover Users
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {friends.map((friend) => (
                    <Link
                      key={friend._id}
                      href={`/users/${friend.username}`}
                      className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-6 hover:shadow-md transition-shadow card-hover"
                    >
                      <div className="flex items-center gap-4">
                        <div className="relative w-16 h-16 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 flex-shrink-0 border-2 border-border-light dark:border-border-dark">
                          {friend.avatarUrl ? (
                            <Image
                              src={friend.avatarUrl}
                              alt={friend.name || friend.username}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-2xl text-primary font-bold">
                              {(friend.name || friend.username).charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-text-light dark:text-text-dark truncate">
                            {friend.name || friend.username}
                          </h3>
                          <p className="text-sm text-text-muted-light dark:text-text-muted-dark truncate">@{friend.username}</p>
                          {friend.stats && (
                            <div className="flex gap-4 mt-2 text-xs text-text-muted-light dark:text-text-muted-dark">
                              <span>{friend.stats.gamesCount || 0} games</span>
                              <span>{friend.stats.reviewsCount || 0} reviews</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}


