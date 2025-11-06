'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import FollowButton from './FollowButton'
import { useAuth } from '@/hooks/useAuth'

interface UserProfileActionsProps {
  username: string
  userId: string
}

export default function UserProfileActions({ username, userId }: UserProfileActionsProps) {
  const [isOwnProfile, setIsOwnProfile] = useState(false)
  const [following, setFollowing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const router = useRouter()
  const { logout } = useAuth()

  const handleLogout = () => {
    logout()
    router.push('/')
    router.refresh()
  }

  useEffect(() => {
    const checkOwnership = async () => {
      const token = localStorage.getItem('token')
      if (!token) {
        setLoading(false)
        return
      }

      try {
        const response = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (response.ok) {
          const data = await response.json()
          // Normalize IDs to strings for comparison
          const currentUserId = String(data.id || data._id || '').trim()
          const profileUserId = String(userId || '').trim()
          
          const isOwn = currentUserId === profileUserId && currentUserId !== ''
          setIsOwnProfile(isOwn)

          // Check follow status if not own profile
          if (!isOwn) {
            const followResponse = await fetch(`/api/users/${username}/follow`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            if (followResponse.ok) {
              const followData = await followResponse.json()
              setFollowing(followData.following)
            }
          }
        } else {
          // If auth fails, user is not logged in
          setIsOwnProfile(false)
        }
      } catch (error) {
        console.error('Failed to check profile ownership:', error)
        setIsOwnProfile(false)
      } finally {
        setLoading(false)
      }
    }

    checkOwnership()
  }, [username, userId])

  const handleDelete = async () => {
    if (!showDeleteConfirm) {
      setShowDeleteConfirm(true)
      return
    }

    const token = localStorage.getItem('token')
    if (!token) {
      alert('Please sign in to delete your account')
      return
    }

    setDeleting(true)
    try {
      const response = await fetch(`/api/users/${username}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        localStorage.removeItem('token')
        window.dispatchEvent(new Event('auth-change'))
        router.push('/')
        router.refresh()
      } else {
        const errorData = await response.json()
        const errorMessage = typeof errorData.error === 'string'
          ? errorData.error
          : 'Failed to delete account'
        alert(errorMessage)
        setShowDeleteConfirm(false)
      }
    } catch (error) {
      console.error('Failed to delete account:', error)
      alert('Failed to delete account')
      setShowDeleteConfirm(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return null
  }

  if (isOwnProfile) {
    return (
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => router.push(`/users/${username}/edit`)}
          className="px-4 py-2 rounded-lg bg-primary/10 dark:bg-primary/20 text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30 transition-colors"
        >
          Edit Profile
        </button>
        <button
          onClick={handleLogout}
          className="px-4 py-2 rounded-lg bg-gray-500/10 dark:bg-gray-500/20 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-500/20 dark:hover:bg-gray-500/30 transition-colors"
        >
          Log Out
        </button>
        {!showDeleteConfirm ? (
          <button
            onClick={handleDelete}
            className="px-4 py-2 rounded-lg bg-red-500/10 dark:bg-red-500/20 text-red-600 dark:text-red-400 font-medium hover:bg-red-500/20 dark:hover:bg-red-500/30 transition-colors"
          >
            Delete Account
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </button>
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <FollowButton
      username={username}
      initialFollowing={following}
      onFollowChange={(following) => setFollowing(following)}
    />
  )
}

