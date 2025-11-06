'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import Header from '@/components/Header'
import GameCard from '@/components/GameCard'

interface Game {
  id: number
  name: string
  coverImage?: string
  rating?: number
  platforms?: string[]
  slug?: string
  description?: string
  genres?: string[]
  released?: string
}

export default function SearchPage() {
  const searchParams = useSearchParams()
  const query = searchParams.get('q') || ''
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!query) return

    const searchGames = async () => {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`/api/games/search?q=${encodeURIComponent(query)}`)
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to search games')
        }

        setGames(data.results || [])
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    searchGames()
  }, [query])

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8">
              <div className="px-4">
                <h1 className="text-2xl font-bold mb-4 text-gray-900">
                  {query ? `Search results for "${query}"` : 'Search Games'}
                </h1>
                {loading && <p className="text-gray-600">Loading...</p>}
                {error && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
                    <p className="text-red-700 dark:text-red-400 font-medium">{error}</p>
                    <p className="text-red-600 dark:text-red-500 text-sm mt-2">
                      {error.includes('connection') || error.includes('ENOTFOUND')
                        ? 'Please check your internet connection and ensure RAWG API is accessible.'
                        : 'Please try again later or contact support if the issue persists.'}
                    </p>
                  </div>
                )}
                {!loading && !error && games.length === 0 && query && (
                  <p className="text-gray-600">
                    No games found. Try a different search term.
                  </p>
                )}
              </div>

              {games.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(158px,1fr))] gap-4 p-4">
                  {games.map((game) => (
                    <GameCard
                      key={game.id}
                      id={game.id}
                      name={game.name}
                      coverImage={game.coverImage}
                      rating={game.rating}
                      platforms={game.platforms}
                      slug={game.slug}
                      description={game.description}
                      genres={game.genres}
                      released={game.released}
                    />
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

