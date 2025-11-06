'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface AddToListButtonProps {
  gameId: number
  gameTitle: string
  gameCover?: string
}

interface List {
  _id: string
  title: string
  description?: string
  visibility: 'public' | 'private' | 'unlisted'
}

export default function AddToListButton({
  gameId,
  gameTitle,
  gameCover,
}: AddToListButtonProps) {
  const [showModal, setShowModal] = useState(false)
  const [lists, setLists] = useState<List[]>([])
  const [loading, setLoading] = useState(false)
  const [fetchingLists, setFetchingLists] = useState(false)
  const [selectedListId, setSelectedListId] = useState<string>('')
  const router = useRouter()

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowModal(false)
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [])

  const fetchLists = async () => {
    const token = localStorage.getItem('token')
    if (!token) return

    setFetchingLists(true)
    try {
      const response = await fetch('/api/lists', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (response.ok) {
        const data = await response.json()
        setLists(data.lists || [])
      }
    } catch (error) {
      console.error('Failed to fetch lists:', error)
    } finally {
      setFetchingLists(false)
    }
  }

  const handleOpenModal = () => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/auth/login')
      return
    }
    setShowModal(true)
    fetchLists()
  }

  const handleAdd = async () => {
    if (!selectedListId) return

    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/auth/login')
      return
    }

    setLoading(true)
    try {
      // Get current list to add the game
      const listResponse = await fetch(`/api/lists/${selectedListId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!listResponse.ok) {
        throw new Error('Failed to fetch list')
      }

      const listData = await listResponse.json()
      const currentItems = listData.list.items || []

      // Check if game is already in the list
      const gameExists = currentItems.some((item: any) => item.rawgId === gameId)
      if (gameExists) {
        alert('This game is already in the selected list.')
        setShowModal(false)
        return
      }

      // Add game to list
      const response = await fetch(`/api/lists/${selectedListId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: [
            ...currentItems,
            {
              rawgId: gameId,
              position: currentItems.length,
            },
          ],
        }),
      })

      if (response.ok) {
        setShowModal(false)
        setSelectedListId('')
        router.refresh()
        // Show success message
        alert(`Added "${gameTitle}" to list!`)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to add game to list')
      }
    } catch (error) {
      console.error('Failed to add game to list:', error)
      alert('Failed to add game to list')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        onClick={handleOpenModal}
        className="px-6 py-3 rounded-xl bg-gray-200 dark:bg-gray-700 text-text-light dark:text-text-dark font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors shadow-sm"
      >
        Add to List
      </button>

      {showModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-card-light dark:bg-card-dark rounded-xl p-6 max-w-md w-full shadow-xl border border-border-light dark:border-border-dark"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold mb-4 text-text-light dark:text-text-dark">
              Add to List
            </h3>

            {fetchingLists ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : lists.length === 0 ? (
              <div className="flex flex-col gap-4 py-4">
                <p className="text-text-muted-light dark:text-text-muted-dark">
                  You don't have any lists yet. Create one to add games!
                </p>
                <button
                  onClick={() => {
                    setShowModal(false)
                    router.push('/lists/new')
                  }}
                  className="px-4 py-2 rounded-lg bg-primary text-white font-medium hover:bg-opacity-90 transition-colors"
                >
                  Create New List
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2 text-text-light dark:text-text-dark">
                    Select List
                  </label>
                  <select
                    value={selectedListId}
                    onChange={(e) => setSelectedListId(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Choose a list...</option>
                    {lists.map((list) => (
                      <option key={list._id} value={list._id}>
                        {list.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleAdd}
                    disabled={loading || !selectedListId}
                    className="flex-1 px-4 py-2 rounded-lg bg-primary text-white font-medium hover:bg-opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading ? 'Adding...' : 'Add'}
                  </button>
                  <button
                    onClick={() => {
                      setShowModal(false)
                      setSelectedListId('')
                    }}
                    className="px-4 py-2 rounded-lg bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark font-medium hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
                <button
                  onClick={() => {
                    setShowModal(false)
                    router.push('/lists/new')
                  }}
                  className="text-sm text-primary hover:underline text-center"
                >
                  Create New List
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}


