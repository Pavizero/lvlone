'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/Header'
import GameCard from '@/components/GameCard'

type GameStatus = 'playing' | 'played' | 'wishlist' | 'dropped' | 'favorite'

interface GameEntry {
  _id: string
  rawgId: number
  title: string
  coverUrl?: string
  status: GameStatus
  rating?: number
  platforms?: string[]
  progress?: number
  hours?: number
}

export default function LibraryPage() {
  const [activeTab, setActiveTab] = useState<GameStatus>('playing')
  const [games, setGames] = useState<GameEntry[]>([])
  const [counts, setCounts] = useState({
    playing: 0,
    played: 0,
    wishlist: 0,
    dropped: 0,
    favorite: 0,
  })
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

    fetchLibrary()
    fetchStats()
  }, [token, activeTab])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/library/stats', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setCounts(data.counts)
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }

  const fetchLibrary = async () => {
    try {
      const response = await fetch(`/api/library?status=${activeTab}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setGames(data.entries || [])
      } else {
        console.error('Failed to fetch library:', response.status, response.statusText)
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
        console.error('Error details:', errorData)
      }
    } catch (error) {
      console.error('Failed to fetch library:', error)
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { id: 'playing' as GameStatus, label: 'Playing', count: counts.playing },
    { id: 'played' as GameStatus, label: 'Completed', count: counts.played },
    { id: 'wishlist' as GameStatus, label: 'Wishlist', count: counts.wishlist },
    { id: 'dropped' as GameStatus, label: 'Dropped', count: counts.dropped },
    { id: 'favorite' as GameStatus, label: 'Favorites', count: counts.favorite },
  ]

  if (!token) {
    return (
      <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />
            <main className="flex flex-col gap-8 mt-8 px-4">
              <div className="text-center py-12">
                <div className="inline-block p-4 rounded-full bg-primary/10 dark:bg-primary/20 mb-4">
                  <span className="material-symbols-outlined text-4xl text-primary">lock</span>
                </div>
                <p className="text-text-light dark:text-text-dark text-lg font-medium mb-2">
                  Sign in to view your library
                </p>
                <p className="text-text-muted-light dark:text-text-muted-dark mb-6">
                  Please <a href="/auth/login" className="text-primary hover:underline font-medium">sign in</a> to view your library.
                </p>
                <a
                  href="/auth/login"
                  className="inline-block px-6 py-3 rounded-lg bg-primary text-white font-bold hover:bg-opacity-90 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  Sign In
                </a>
              </div>
            </main>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-10 md:px-20 lg:px-40">
          <div className="layout-content-container flex flex-col w-full max-w-[1100px] flex-1">
            <Header />
            <main className="flex flex-col gap-6 mt-8 px-4 sm:px-6">
              <div className="flex flex-wrap justify-between gap-4 items-center">
                <p className="text-4xl font-black leading-tight tracking-[-0.033em] min-w-72 text-text-light dark:text-text-dark">
                  My Library
                </p>
              </div>

              {/* Tabs */}
              <div className="pb-3">
                <div className="flex border-b border-border-light dark:border-border-dark gap-4 sm:gap-8 overflow-x-auto scrollbar-hide">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex shrink-0 flex-col items-center justify-center border-b-[3px] pb-[13px] pt-4 group transition-all duration-200 ${
                        activeTab === tab.id
                          ? 'border-b-primary'
                          : 'border-b-transparent hover:border-b-primary/50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <p
                          className={`text-sm font-bold leading-normal tracking-[0.015em] transition-colors duration-200 ${
                            activeTab === tab.id
                              ? 'text-text-light dark:text-text-dark'
                              : 'text-text-muted-light dark:text-text-muted-dark group-hover:text-text-light dark:group-hover:text-text-dark'
                          }`}
                        >
                          {tab.label}
                        </p>
                        <span className={`text-xs font-semibold rounded-full px-2 py-0.5 transition-colors duration-200 ${
                          activeTab === tab.id
                            ? 'bg-primary/20 dark:bg-primary/30 text-primary'
                            : 'bg-background-light dark:bg-background-dark text-text-muted-light dark:text-text-muted-dark'
                        }`}>
                          {tab.count}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Filter and Sort */}
              <div className="flex gap-3 py-3">
                <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark px-3 hover:bg-primary/10 dark:hover:bg-primary/20 transition-all duration-200 shadow-sm hover:shadow-md text-text-muted-light dark:text-text-muted-dark hover:text-primary">
                  <span className="material-symbols-outlined text-lg">tune</span>
                  <p className="text-sm font-medium leading-normal">Filter</p>
                  <span className="material-symbols-outlined text-lg">expand_more</span>
                </button>
                <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark px-3 hover:bg-primary/10 dark:hover:bg-primary/20 transition-all duration-200 shadow-sm hover:shadow-md text-text-muted-light dark:text-text-muted-dark hover:text-primary">
                  <span className="material-symbols-outlined text-lg">swap_vert</span>
                  <p className="text-sm font-medium leading-normal">Sort by: Date Added</p>
                  <span className="material-symbols-outlined text-lg">expand_more</span>
                </button>
              </div>

              {/* Games Grid */}
              {loading ? (
                <div className="text-center py-12 text-text-muted-light dark:text-text-muted-dark">
                  <div className="inline-block w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <p className="mt-4">Loading your library...</p>
                </div>
              ) : games.length === 0 ? (
                <div className="text-center py-12">
                  <div className="inline-block p-4 rounded-full bg-primary/10 dark:bg-primary/20 mb-4">
                    <span className="material-symbols-outlined text-4xl text-primary">inbox</span>
                  </div>
                  <p className="text-text-muted-light dark:text-text-muted-dark text-lg font-medium">
                    No games in {tabs.find((t) => t.id === activeTab)?.label.toLowerCase()}.
                  </p>
                  <p className="text-text-muted-light dark:text-text-muted-dark mt-2">
                    Add some games to get started!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-4 sm:gap-6">
                  {games.map((game) => (
                    <div key={game._id} className="flex flex-col group">
                      <div className="relative w-full bg-center bg-no-repeat aspect-[3/4] bg-cover rounded-xl shadow-md overflow-hidden transition-all duration-300 group-hover:scale-105 group-hover:shadow-xl border border-border-light dark:border-border-dark">
                        {game.coverUrl && !game.coverUrl.includes('api/games') ? (
                          <img
                            src={game.coverUrl}
                            alt={game.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none'
                              const parent = (e.target as HTMLImageElement).parentElement
                              if (parent && !parent.querySelector('.placeholder')) {
                                const placeholder = document.createElement('div')
                                placeholder.className = 'placeholder w-full h-full bg-gradient-to-br from-gray-100 dark:from-gray-800 to-gray-200 dark:to-gray-700 flex items-center justify-center'
                                placeholder.innerHTML = '<span class="material-symbols-outlined text-4xl text-gray-400 dark:text-gray-500">videogame_asset</span>'
                                parent.appendChild(placeholder)
                              }
                            }}
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-gray-100 dark:from-gray-800 to-gray-200 dark:to-gray-700 flex items-center justify-center">
                            <span className="material-symbols-outlined text-4xl text-gray-400 dark:text-gray-500">videogame_asset</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3 text-white">
                          <h3 className="font-bold text-sm">{game.title}</h3>
                          {game.rating && (
                            <div className="flex items-center text-primary text-base mt-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <span
                                  key={star}
                                  className={`material-symbols-outlined !text-lg ${
                                    star <= game.rating! ? 'text-primary' : 'text-gray-500'
                                  }`}
                                  style={
                                    star <= game.rating!
                                      ? { fontVariationSettings: "'FILL' 1" }
                                      : undefined
                                  }
                                >
                                  star
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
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

