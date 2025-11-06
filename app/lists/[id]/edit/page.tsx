'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Header from '@/components/Header'

interface SelectedGame {
  rawgId: number
  name: string
  coverImage?: string
  position: number
}

export default function EditListPage() {
  const params = useParams()
  const router = useRouter()
  const listId = params.id as string
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'private' | 'unlisted'>('public')
  const [selectedGames, setSelectedGames] = useState<SelectedGame[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    if (!storedToken) {
      router.push('/auth/login')
      return
    }
    setToken(storedToken)
    fetchList()
  }, [listId, router])

  const fetchList = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/lists/${listId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        router.push('/lists')
        return
      }

      const data = await response.json()
      setTitle(data.list.title)
      setDescription(data.list.description || '')
      setVisibility(data.list.visibility || 'public')
      
      // Fetch game details for items
      if (data.list.items && data.list.items.length > 0) {
        const gamePromises = data.list.items.map(async (item: any) => {
          try {
            const gameResponse = await fetch(`/api/games/${item.rawgId}`)
            if (gameResponse.ok) {
              const gameData = await gameResponse.json()
              return {
                rawgId: item.rawgId,
                name: gameData.name,
                coverImage: gameData.coverImage,
                position: item.position || 0,
              }
            }
          } catch (err) {
            console.error(`Failed to fetch game ${item.rawgId}:`, err)
          }
          return null
        })

        const gameResults = await Promise.all(gamePromises)
        setSelectedGames(gameResults.filter((g): g is SelectedGame => g !== null).sort((a, b) => a.position - b.position))
      }
    } catch (error) {
      console.error('Failed to fetch list:', error)
      router.push('/lists')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    const timeoutId = setTimeout(() => {
      performSearch()
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  const performSearch = async () => {
    if (!searchQuery.trim()) return

    setSearching(true)
    try {
      const response = await fetch(`/api/games/search?q=${encodeURIComponent(searchQuery)}&pageSize=10`)
      if (response.ok) {
        const data = await response.json()
        setSearchResults(data.results || [])
      }
    } catch (error) {
      console.error('Failed to search games:', error)
    } finally {
      setSearching(false)
    }
  }

  const handleAddGame = (game: any) => {
    if (selectedGames.some((g) => g.rawgId === game.id)) {
      return
    }
    setSelectedGames([
      ...selectedGames,
      {
        rawgId: game.id,
        name: game.name,
        coverImage: game.coverImage,
        position: selectedGames.length,
      },
    ])
    setSearchQuery('')
    setSearchResults([])
  }

  const handleRemoveGame = (rawgId: number) => {
    setSelectedGames(selectedGames.filter((g) => g.rawgId !== rawgId).map((g, index) => ({ ...g, position: index })))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !title.trim()) return

    setSubmitting(true)
    try {
      const response = await fetch(`/api/lists/${listId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          visibility,
          items: selectedGames.map((game, index) => ({
            rawgId: game.rawgId,
            position: index,
          })),
        }),
      })

      if (response.ok) {
        router.push(`/lists/${listId}`)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update list')
      }
    } catch (error) {
      console.error('Failed to update list:', error)
      alert('Failed to update list')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || !token) {
    return (
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8 px-4">
              <h1 className="text-3xl font-bold text-text-light dark:text-text-dark">Edit List</h1>

              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div>
                  <label htmlFor="title" className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                    Title *
                  </label>
                  <input
                    type="text"
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    maxLength={100}
                    className="w-full px-4 py-3 rounded-lg border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label htmlFor="description" className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                    Description
                  </label>
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={500}
                    rows={4}
                    className="w-full px-4 py-3 rounded-lg border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                <div>
                  <label htmlFor="visibility" className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                    Visibility
                  </label>
                  <select
                    id="visibility"
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as 'public' | 'private' | 'unlisted')}
                    className="w-full px-4 py-3 rounded-lg border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                    <option value="unlisted">Unlisted</option>
                  </select>
                </div>

                {/* Search Games */}
                <div>
                  <label htmlFor="search" className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                    Add Games
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      id="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          performSearch()
                        }
                      }}
                      placeholder="Search for games..."
                      className="w-full px-4 py-3 rounded-lg border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    {searching && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    )}
                  </div>

                  {searchResults.length > 0 && (
                    <div className="mt-2 max-h-60 overflow-y-auto border border-border-light dark:border-border-dark rounded-lg bg-card-light dark:bg-card-dark">
                      {searchResults.map((game) => (
                        <button
                          key={game.id}
                          type="button"
                          onClick={() => handleAddGame(game)}
                          disabled={selectedGames.some((g) => g.rawgId === game.id)}
                          className="w-full flex items-center gap-3 p-3 hover:bg-primary/10 dark:hover:bg-primary/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-left"
                        >
                          {game.coverImage && (
                            <img
                              src={game.coverImage}
                              alt={game.name}
                              className="w-12 h-16 object-cover rounded"
                            />
                          )}
                          <span className="flex-1 text-text-light dark:text-text-dark">{game.name}</span>
                          {selectedGames.some((g) => g.rawgId === game.id) && (
                            <span className="text-sm text-primary">Added</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {searchQuery && !searching && searchResults.length === 0 && (
                    <p className="mt-2 text-sm text-text-muted-light dark:text-text-muted-dark">No games found</p>
                  )}
                </div>

                {/* Selected Games */}
                {selectedGames.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Selected Games ({selectedGames.length})
                    </label>
                    <div className="space-y-2 max-h-60 overflow-y-auto border border-border-light dark:border-border-dark rounded-lg p-3 bg-card-light dark:bg-card-dark">
                      {selectedGames.map((game) => (
                        <div
                          key={game.rawgId}
                          className="flex items-center gap-3 p-2 hover:bg-primary/5 dark:hover:bg-primary/10 rounded"
                        >
                          {game.coverImage && (
                            <img
                              src={game.coverImage}
                              alt={game.name}
                              className="w-10 h-14 object-cover rounded"
                            />
                          )}
                          <span className="flex-1 text-sm text-text-light dark:text-text-dark">{game.name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveGame(game.rawgId)}
                            className="text-red-500 hover:text-red-700 dark:hover:text-red-400 transition-colors"
                          >
                            <span className="material-symbols-outlined text-xl">close</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={submitting || !title.trim()}
                    className="px-6 py-3 rounded-lg bg-primary text-white font-bold hover:bg-opacity-90 transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Updating...' : 'Update List'}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push(`/lists/${listId}`)}
                    className="px-6 py-3 rounded-lg border border-border-light dark:border-border-dark text-text-light dark:text-text-dark hover:bg-primary/10 dark:hover:bg-primary/20 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}


