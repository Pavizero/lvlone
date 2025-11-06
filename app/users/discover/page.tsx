'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import Image from 'next/image'
import Link from 'next/link'

interface User {
  _id: string
  username: string
  name?: string
  avatarUrl?: string
  bio?: string
  stats: {
    gamesPlayed: number
    reviewsCount: number
    followersCount: number
    followingCount: number
  }
}

export default function DiscoverUsersPage() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    setToken(storedToken)
    if (!storedToken) {
      router.push('/auth/login')
    } else {
      fetchPopularUsers()
    }
  }, [router])

  const fetchPopularUsers = async () => {
    setLoading(true)
    try {
      // Fetch all users (or popular users)
      // For now, we'll create an API endpoint to search users
      const response = await fetch('/api/users/search?limit=50')
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users || [])
        
        // Check follow status for each user
        if (token) {
          const followChecks = await Promise.all(
            (data.users || []).map(async (user: User) => {
              try {
                const followResponse = await fetch(`/api/users/${user.username}/follow`, {
                  headers: { Authorization: `Bearer ${token}` },
                })
                if (followResponse.ok) {
                  const followData = await followResponse.json()
                  return { username: user.username, following: followData.following }
                }
              } catch (err) {
                console.error(`Failed to check follow status for ${user.username}:`, err)
              }
              return { username: user.username, following: false }
            })
          )
          
          const followMap: Record<string, boolean> = {}
          followChecks.forEach((check) => {
            followMap[check.username] = check.following
          })
          setFollowingMap(followMap)
        }
      }
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) {
      fetchPopularUsers()
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}`)
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users || [])
        
        // Check follow status
        if (token) {
          const followChecks = await Promise.all(
            (data.users || []).map(async (user: User) => {
              try {
                const followResponse = await fetch(`/api/users/${user.username}/follow`, {
                  headers: { Authorization: `Bearer ${token}` },
                })
                if (followResponse.ok) {
                  const followData = await followResponse.json()
                  return { username: user.username, following: followData.following }
                }
              } catch (err) {
                console.error(`Failed to check follow status:`, err)
              }
              return { username: user.username, following: false }
            })
          )
          
          const followMap: Record<string, boolean> = {}
          followChecks.forEach((check) => {
            followMap[check.username] = check.following
          })
          setFollowingMap(followMap)
        }
      }
    } catch (error) {
      console.error('Failed to search users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFollow = async (username: string) => {
    if (!token) {
      router.push('/auth/login')
      return
    }

    try {
      const response = await fetch(`/api/users/${username}/follow`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setFollowingMap((prev) => ({
          ...prev,
          [username]: data.following,
        }))
        // Refresh user list to update follower counts
        if (searchQuery.trim()) {
          handleSearch({ preventDefault: () => {} } as React.FormEvent)
        } else {
          fetchPopularUsers()
        }
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Failed to follow user' }))
        alert(errorData.error || 'Failed to follow user')
      }
    } catch (error) {
      console.error('Failed to follow user:', error)
      alert('Failed to follow user')
    }
  }

  if (!token) {
    return null // Will redirect
  }

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8 px-4">
              <div>
                <h1 className="text-3xl font-bold mb-6 text-text-light dark:text-text-dark">
                  Discover Users
                </h1>

                {/* Search Bar */}
                <form onSubmit={handleSearch} className="mb-6">
                  <div className="flex gap-3">
                    <div className="flex flex-1 items-center rounded-lg border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                      <div className="text-text-muted-light dark:text-text-muted-dark flex items-center justify-center pl-4">
                        <span className="material-symbols-outlined text-xl">search</span>
                      </div>
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by username or name..."
                        className="flex-1 px-4 py-3 bg-transparent text-text-light dark:text-text-dark focus:outline-none placeholder:text-text-muted-light dark:placeholder:text-text-muted-dark"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-3 rounded-lg bg-primary text-white font-bold hover:bg-opacity-90 transition-colors disabled:opacity-50"
                    >
                      Search
                    </button>
                  </div>
                </form>

                {/* Users List */}
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : users.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-text-muted-light dark:text-text-muted-dark">
                      {searchQuery.trim() ? 'No users found.' : 'No users available.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {users.map((user) => (
                      <div
                        key={user._id}
                        className="bg-card-light dark:bg-card-dark rounded-xl p-6 border border-border-light dark:border-border-dark shadow-sm hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <Link
                            href={`/users/${user.username}`}
                            className="flex items-center gap-4 flex-1 hover:opacity-80 transition-opacity"
                          >
                            {user.avatarUrl ? (
                              <Image
                                src={user.avatarUrl}
                                alt={user.username}
                                width={64}
                                height={64}
                                className="rounded-full object-cover border-2 border-border-light dark:border-border-dark"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center border-2 border-border-light dark:border-border-dark">
                                <span className="text-2xl font-bold text-primary">
                                  {(user.name || user.username).charAt(0).toUpperCase()}
                                </span>
                              </div>
                            )}
                            <div className="flex-1">
                              <h3 className="text-lg font-bold text-text-light dark:text-text-dark mb-1">
                                {user.name || user.username}
                              </h3>
                              <p className="text-text-muted-light dark:text-text-muted-dark mb-2">
                                @{user.username}
                              </p>
                              {user.bio && (
                                <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark line-clamp-2">
                                  {user.bio}
                                </p>
                              )}
                              <div className="flex gap-4 mt-2 text-sm text-text-muted-light dark:text-text-muted-dark">
                                <span>{user.stats.gamesPlayed || 0} games</span>
                                <span>{user.stats.reviewsCount || 0} reviews</span>
                                <span>{user.stats.followersCount || 0} followers</span>
                              </div>
                            </div>
                          </Link>
                          <button
                            onClick={() => handleFollow(user.username)}
                            className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 ${
                              followingMap[user.username]
                                ? 'bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark hover:bg-primary/10 dark:hover:bg-primary/20'
                                : 'bg-primary text-white hover:bg-opacity-90'
                            }`}
                          >
                            {followingMap[user.username] ? 'Following' : 'Follow'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

