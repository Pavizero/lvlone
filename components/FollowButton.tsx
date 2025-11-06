'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface FollowButtonProps {
  username: string
  initialFollowing?: boolean
  onFollowChange?: (following: boolean) => void
}

export default function FollowButton({
  username,
  initialFollowing = false,
  onFollowChange,
}: FollowButtonProps) {
  const [following, setFollowing] = useState(initialFollowing)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setFollowing(initialFollowing)
  }, [initialFollowing])

  const handleFollow = async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/auth/login')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/users/${username}/follow`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setFollowing(data.following)
        if (onFollowChange) {
          onFollowChange(data.following)
        }
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to follow user')
      }
    } catch (error) {
      console.error('Failed to follow user:', error)
      alert('Failed to follow user')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleFollow}
      disabled={loading}
      className={`px-6 py-2 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 ${
        following
          ? 'bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark hover:bg-primary/10 dark:hover:bg-primary/20'
          : 'bg-primary text-white hover:bg-opacity-90'
      }`}
    >
      {loading ? '...' : following ? 'Following' : 'Follow'}
    </button>
  )
}


