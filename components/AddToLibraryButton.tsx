'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface AddToLibraryButtonProps {
  gameId: number
  gameTitle: string
  gameCover?: string
  platforms?: string[]
}

export default function AddToLibraryButton({
  gameId,
  gameTitle,
  gameCover,
  platforms,
}: AddToLibraryButtonProps) {
  const [showModal, setShowModal] = useState(false)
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
          title: gameTitle,
          coverUrl: gameCover,
          platforms: platforms || [],
          status,
        }),
      })

      if (response.ok) {
        setShowModal(false)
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

  return (
    <>
      <button
        onClick={() => {
          const token = localStorage.getItem('token')
          if (!token) {
            router.push('/auth/login')
            return
          }
          setShowModal(true)
        }}
        className="px-6 py-3 rounded-xl bg-primary text-white font-bold hover:bg-opacity-90 transition-colors"
      >
        Add to Library
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <div
            className="bg-card-light dark:bg-card-dark rounded-xl p-6 max-w-md w-full shadow-xl border border-border-light dark:border-border-dark"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold mb-4 text-text-light dark:text-text-dark">Add to Library</h3>
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-text-light dark:text-text-dark">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-4 py-2 rounded-lg bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary"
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
                  className="flex-1 px-4 py-2 rounded-lg bg-primary text-white font-medium hover:bg-opacity-90 disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Adding...' : 'Add'}
                </button>
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark font-medium hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

