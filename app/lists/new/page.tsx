'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'

interface SelectedGame {
  rawgId: number
  title: string
  coverUrl?: string
}

export default function CreateListPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'private' | 'unlisted'>('public')
  const [selectedGames, setSelectedGames] = useState<SelectedGame[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    setToken(storedToken)
    if (!storedToken) {
      router.push('/auth/login')
    }
  }, [router])

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    const timeoutId = setTimeout(() => {
      performSearch(searchQuery)
    }, 500) // 500ms debounce

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  const performSearch = async (query: string) => {
    if (!query.trim()) return

    setSearching(true)
    try {
      const response = await fetch(`/api/games/search?q=${encodeURIComponent(query)}`)
      const data = await response.json()
      if (response.ok) {
        setSearchResults(data.results || [])
      } else {
        setSearchResults([])
      }
    } catch (error) {
      console.error('Search failed:', error)
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    performSearch(searchQuery)
  }

  const addGame = (game: any) => {
    if (!selectedGames.find((g) => g.rawgId === game.id)) {
      setSelectedGames([
        ...selectedGames,
        {
          rawgId: game.id,
          title: game.name,
          coverUrl: game.coverImage,
        },
      ])
    }
    setSearchQuery('')
    setSearchResults([])
  }

  const removeGame = (rawgId: number) => {
    setSelectedGames(selectedGames.filter((g) => g.rawgId !== rawgId))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !title.trim()) return

    setSubmitting(true)
    try {
      const response = await fetch('/api/lists', {
        method: 'POST',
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
        const data = await response.json()
        router.push(`/lists/${data.list._id}`)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create list')
      }
    } catch (error) {
      console.error('Failed to create list:', error)
      alert('Failed to create list')
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return null
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col group/design-root overflow-x-hidden">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-10 sm:px-10 md:px-20 lg:px-40">
          <div className="layout-content-container flex flex-col w-full max-w-3xl flex-1 gap-8">
            <Header />

            <main className="px-4">
              <h1 className="text-4xl sm:text-5xl font-black leading-tight tracking-[-0.033em] min-w-72 mb-8">
                Create a New List
              </h1>

              <form onSubmit={handleSubmit} className="flex flex-col gap-8 rounded-xl bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark p-6 sm:p-8">
                <div className="flex flex-col gap-6">
                  <label className="flex flex-col w-full">
                    <p className="text-text-light dark:text-text-dark text-base font-medium leading-normal pb-2">
                      List Title
                    </p>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="My Top 10 RPGs"
                      required
                      className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-text-light dark:text-text-dark focus:outline-0 border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark focus:border-primary focus:ring-2 focus:ring-primary/20 h-14 placeholder:text-text-muted-light dark:placeholder:text-text-muted-dark p-[15px] text-base font-normal leading-normal transition-all"
                    />
                  </label>

                  <label className="flex flex-col w-full">
                    <p className="text-text-light dark:text-text-dark text-base font-medium leading-normal pb-2">
                      Description (Optional)
                    </p>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe your list..."
                      rows={6}
                      className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-text-light dark:text-text-dark focus:outline-0 border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark focus:border-primary focus:ring-2 focus:ring-primary/20 min-h-36 placeholder:text-text-muted-light dark:placeholder:text-text-muted-dark p-[15px] text-base font-normal leading-normal transition-all"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-4">
                  <p className="text-text-light dark:text-text-dark text-base font-medium leading-normal">
                    Add Games to List
                  </p>
                  <div className="flex flex-col min-w-40 h-12 w-full">
                    <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                      <div className="text-text-muted-light dark:text-text-muted-dark flex bg-background-light dark:bg-background-dark items-center justify-center pl-4 rounded-l-lg border border-r-0 border-border-light dark:border-border-dark">
                        {searching ? (
                          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>
                            search
                          </span>
                        )}
                      </div>
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleSearch(e)
                          }
                        }}
                        placeholder="Search for games to add..."
                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-r-lg text-text-light dark:text-text-dark focus:outline-0 border border-l-0 border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark focus:border-primary focus:ring-2 focus:ring-primary/20 h-full placeholder:text-text-muted-light dark:placeholder:text-text-muted-dark px-4 pl-2 text-base font-normal leading-normal transition-all"
                      />
                    </div>
                  </div>

                  {searching && searchQuery.trim() && (
                    <div className="text-center py-4 text-text-muted-light dark:text-text-muted-dark text-sm">
                      Searching...
                    </div>
                  )}

                  {!searching && searchQuery.trim() && searchResults.length === 0 && (
                    <div className="text-center py-4 text-text-muted-light dark:text-text-muted-dark text-sm">
                      No games found. Try a different search term.
                    </div>
                  )}

                  {searchResults.length > 0 && (
                    <div className="max-h-60 overflow-y-auto border border-border-light dark:border-border-dark rounded-lg bg-background-light dark:bg-background-dark p-2">
                      {searchResults.map((game) => (
                        <button
                          key={game.id}
                          type="button"
                          onClick={() => addGame(game)}
                          className="w-full flex items-center gap-4 p-2 hover:bg-card-light dark:hover:bg-card-dark rounded-lg transition-colors text-left"
                        >
                          {game.coverImage && (
                            <img
                              src={game.coverImage}
                              alt={game.name}
                              className="w-10 h-14 rounded-md object-cover flex-shrink-0"
                            />
                          )}
                          <span className="text-base font-medium text-text-light dark:text-text-dark">
                            {game.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {selectedGames.length > 0 && (
                    <div className="flex flex-col gap-2 pt-2">
                      {selectedGames.map((game, index) => (
                        <div
                          key={game.rawgId}
                          className="group/item flex items-center gap-4 bg-background-light dark:bg-background-dark rounded-lg p-2 border border-border-light dark:border-border-dark hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center gap-4 flex-1">
                            {game.coverUrl ? (
                              <img
                                src={game.coverUrl}
                                alt={game.title}
                                className="w-10 h-14 rounded-md bg-cover bg-center flex-shrink-0 object-cover"
                              />
                            ) : (
                              <div className="w-10 h-14 rounded-md bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
                            )}
                            <span className="text-base font-medium text-text-light dark:text-text-dark">
                              {game.title}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeGame(game.rawgId)}
                            className="text-text-muted-light dark:text-text-muted-dark hover:text-text-light dark:hover:text-text-dark transition-colors"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                              close
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-border-light dark:border-border-dark pt-6">
                  <div className="flex items-center justify-between">
                    <label className="text-text-light dark:text-text-dark text-base font-medium leading-normal">
                      Make this list public
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setVisibility(visibility === 'public' ? 'private' : 'public')
                      }
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
                        visibility === 'public' ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          visibility === 'public' ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="flex min-w-[84px] w-full sm:w-auto cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 px-6 bg-transparent text-text-light dark:text-text-dark text-base font-bold leading-normal tracking-[0.015em] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !title.trim()}
                    className="flex min-w-[84px] w-full sm:w-auto cursor-pointer items-center justify-center overflow-hidden rounded-lg h-12 px-6 bg-primary text-white text-base font-bold leading-normal tracking-[0.015em] hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {submitting ? 'Creating...' : 'Create List'}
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

