'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface AddToLibraryModalProps {
  gameId: number
  gameName: string
  gameCover?: string
  platforms?: string[]
  onClose: () => void
}

export default function AddToLibraryModal({
  gameId,
  gameName,
  gameCover,
  platforms,
  onClose,
}: AddToLibraryModalProps) {
  const [status, setStatus] = useState<'playing' | 'played' | 'wishlist' | 'dropped' | 'favorite'>('wishlist')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleAdd = async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/auth/login')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/library', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rawgId: gameId,
          title: gameName,
          coverUrl: gameCover,
          platforms: platforms || [],
          status,
        }),
      })

      if (response.ok) {
        onClose()
        router.refresh()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to add game')
      }
    } catch (error) {
      console.error('Failed to add game:', error)
      alert('Failed to add game')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [onClose])

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-xl font-bold mb-4 text-gray-900">Add to Library</h3>
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-700">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="wishlist">Wishlist</option>
              <option value="playing">Playing</option>
              <option value="played">Completed</option>
              <option value="dropped">Dropped</option>
              <option value="favorite">Favorite</option>
            </select>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleAdd}
              disabled={loading}
              className="flex-1 px-4 py-2 rounded-lg bg-primary text-white font-medium hover:bg-opacity-90 disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add'}
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}


