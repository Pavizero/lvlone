'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Header from '@/components/Header'
import Image from 'next/image'
import Link from 'next/link'
import GameCard from '@/components/GameCard'

interface List {
  _id: string
  title: string
  description?: string
  visibility: 'public' | 'private' | 'unlisted'
  items: Array<{
    rawgId: number
    note?: string
    position: number
  }>
  userId: {
    _id: string
    username: string
    name: string
    avatarUrl?: string
  }
  createdAt: string
  coverImageUrl?: string
}

interface Game {
  id: number
  name: string
  slug?: string
  background_image?: string
  rating?: number
  platforms?: string[]
  genres?: string[]
  description?: string
  released?: string
}

export default function ListDetailPage() {
  const params = useParams()
  const router = useRouter()
  const listId = params.id as string
  const [list, setList] = useState<List | null>(null)
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [isOwner, setIsOwner] = useState(false)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    setToken(storedToken)
    fetchList()
  }, [listId])

  const fetchList = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`/api/lists/${listId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })

      if (!response.ok) {
        if (response.status === 404) {
          setError('List not found')
        } else {
          const data = await response.json()
          setError(data.error || 'Failed to load list')
        }
        setLoading(false)
        return
      }

      const data = await response.json()
      setList(data.list)

      // Check if current user is the owner
      if (token) {
        try {
          const meResponse = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (meResponse.ok) {
            const meData = await meResponse.json()
            setIsOwner(meData._id === data.list.userId._id || meData.id === data.list.userId._id)
          }
        } catch (err) {
          console.error('Failed to check ownership:', err)
        }
      }

      // Fetch game details for each item
      if (data.list.items && data.list.items.length > 0) {
        const gamePromises = data.list.items.map(async (item: any) => {
          try {
            const gameResponse = await fetch(`/api/games/${item.rawgId}`)
            if (gameResponse.ok) {
              const gameData = await gameResponse.json()
              return {
                id: gameData.id,
                name: gameData.name,
                slug: gameData.slug,
                background_image: gameData.coverImage,
                rating: gameData.rating,
                platforms: gameData.platforms?.map((p: any) => p.name || p) || [],
                genres: gameData.genres?.map((g: any) => g.name || g) || [],
                description: gameData.description,
                released: gameData.released,
              }
            }
          } catch (err) {
            console.error(`Failed to fetch game ${item.rawgId}:`, err)
          }
          return null
        })

        const gameResults = await Promise.all(gamePromises)
        setGames(gameResults.filter((g): g is Game => g !== null))
      }
    } catch (error) {
      console.error('Failed to fetch list:', error)
      setError('Failed to load list')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
        <div className="layout-container flex h-full grow flex-col">
          <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
            <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
              <Header />
              <main className="flex flex-col gap-8 mt-8 px-4">
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              </main>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !list) {
    return (
      <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
        <div className="layout-container flex h-full grow flex-col">
          <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
            <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
              <Header />
              <main className="flex flex-col gap-8 mt-8 px-4">
                <div className="text-center py-12">
                  <div className="inline-block p-4 rounded-full bg-red-100 dark:bg-red-900/20 mb-4">
                    <span className="material-symbols-outlined text-4xl text-red-600 dark:text-red-400">error</span>
                  </div>
                  <p className="text-text-light dark:text-text-dark text-lg font-medium mb-2">
                    {error || 'List not found'}
                  </p>
                  <Link
                    href="/lists"
                    className="inline-block mt-4 px-6 py-3 rounded-lg bg-primary text-white font-bold hover:bg-opacity-90 transition-all duration-200"
                  >
                    Back to Lists
                  </Link>
                </div>
              </main>
            </div>
          </div>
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
              {/* List Header */}
              <div className="bg-card-light dark:bg-card-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h1 className="text-3xl font-bold mb-2 text-text-light dark:text-text-dark">{list.title}</h1>
                    {list.description && (
                      <p className="text-text-secondary-light dark:text-text-secondary-dark mb-4">{list.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-sm text-text-muted-light dark:text-text-muted-dark">
                      <Link
                        href={`/users/${list.userId.username}`}
                        className="flex items-center gap-2 hover:text-primary transition-colors"
                      >
                        {list.userId.avatarUrl ? (
                          <Image
                            src={list.userId.avatarUrl}
                            alt={list.userId.username}
                            width={24}
                            height={24}
                            className="rounded-full"
                          />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                            <span className="text-xs font-bold text-primary">
                              {(list.userId.name || list.userId.username).charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        <span>{list.userId.name || list.userId.username}</span>
                      </Link>
                      <span>•</span>
                      <span>{list.items.length} {list.items.length === 1 ? 'game' : 'games'}</span>
                      <span>•</span>
                      <span>{new Date(list.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  {isOwner && (
                    <Link
                      href={`/lists/${listId}/edit`}
                      className="px-4 py-2 rounded-lg bg-primary/10 dark:bg-primary/20 text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30 transition-colors"
                    >
                      Edit List
                    </Link>
                  )}
                </div>
              </div>

              {/* Games Grid */}
              {games.length > 0 ? (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-3 sm:gap-4">
                  {games.map((game) => (
                    <GameCard
                      key={game.id}
                      id={game.id}
                      name={game.name}
                      coverImage={game.background_image}
                      rating={game.rating}
                      platforms={game.platforms}
                      slug={game.slug}
                      description={game.description}
                      genres={game.genres}
                      released={game.released}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-card-light dark:bg-card-dark rounded-xl border border-border-light dark:border-border-dark">
                  <div className="inline-block p-4 rounded-full bg-primary/10 dark:bg-primary/20 mb-4">
                    <span className="material-symbols-outlined text-4xl text-primary">inbox</span>
                  </div>
                  <p className="text-text-muted-light dark:text-text-muted-dark">
                    This list is empty.
                  </p>
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

