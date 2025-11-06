'use client'

import { useState } from 'react'
import GameCard from './GameCard'

interface Game {
  id: number
  name: string
  background_image?: string
  rating?: number
  platforms?: Array<{ platform: { name: string } }> | string[]
  slug?: string
  description?: string
  genres?: Array<{ name: string }> | string[]
  released?: string
}

interface TrendingGamesClientProps {
  initialGames: Game[]
  initialError: string | null
}

export default function TrendingGamesClient({ initialGames, initialError }: TrendingGamesClientProps) {
  const [activeFilter, setActiveFilter] = useState('trending')
  const [games, setGames] = useState(initialGames)
  const [error, setError] = useState<string | null>(initialError)
  const [loading, setLoading] = useState(false)

  const filters = [
    { id: 'trending', label: 'This Week' },
    { id: 'popular', label: 'Most Played' },
    { id: 'upcoming', label: 'New Releases' },
    { id: 'top-rated', label: 'Highest Rated' },
  ]

  const handleFilterChange = async (filterId: string) => {
    if (filterId === activeFilter || loading) return
    
    setActiveFilter(filterId)
    setLoading(true)
    setError(null)

    try {
      let endpoint = '/api/games/trending'
      let filterParam = filterId === 'top-rated' ? 'popular' : filterId

      const response = await fetch(`${endpoint}?filter=${filterParam}`)
      const data = await response.json()

      if (response.ok) {
        setGames(data.results || [])
      } else {
        setError(data.error || 'Failed to load games')
      }
    } catch (err: any) {
      setError('Failed to load games. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 overflow-x-auto pb-2 px-4 scrollbar-hide">
        {filters.map((filter) => (
          <button
            key={filter.id}
            onClick={() => handleFilterChange(filter.id)}
            disabled={loading}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap rounded-full transition-all duration-200 border shadow-sm ${
              activeFilter === filter.id
                ? 'bg-primary text-white border-primary shadow-md'
                : 'bg-card-light dark:bg-card-dark text-text-muted-light dark:text-text-muted-dark hover:bg-primary/10 dark:hover:bg-primary/20 hover:text-primary border-border-light dark:border-border-dark hover:border-primary/50'
            } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {filter.label}
          </button>
        ))}
        <button className="flex items-center gap-1 px-4 py-2 text-sm font-medium whitespace-nowrap rounded-full bg-card-light dark:bg-card-dark text-text-muted-light dark:text-text-muted-dark hover:bg-primary/10 dark:hover:bg-primary/20 hover:text-primary transition-all duration-200 border border-border-light dark:border-border-dark shadow-sm hover:border-primary/50">
          <span>Genre</span>
          <span className="material-symbols-outlined text-base leading-none" aria-hidden="true">expand_more</span>
        </button>
      </div>
      {error ? (
        <div className="px-4">
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <p className="text-yellow-800 dark:text-yellow-200 font-medium">{error}</p>
          </div>
        </div>
      ) : loading ? (
        <div className="px-4">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-text-muted-light dark:text-text-muted-dark">Loading games...</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(158px,1fr))] gap-4 sm:gap-6 p-4">
          {games.length > 0 ? (
            games.map((game) => (
              <GameCard
                key={game.id}
                id={game.id}
                name={game.name}
                coverImage={game.background_image}
                rating={game.rating}
                platforms={Array.isArray(game.platforms) && game.platforms.length > 0
                  ? game.platforms.map((p: any) => 
                      typeof p === 'string' ? p : (p?.platform?.name || p?.name || 'Unknown')
                    ).filter(Boolean)
                  : undefined}
                slug={game.slug}
                description={typeof game.description === 'string' ? game.description : undefined}
                genres={Array.isArray(game.genres) 
                  ? game.genres.map((g: any) => typeof g === 'string' ? g : g.name)
                  : undefined}
                released={game.released}
              />
            ))
          ) : (
            <div className="col-span-full text-center py-8">
              <p className="text-text-muted-light dark:text-text-muted-dark">No games available at the moment.</p>
            </div>
          )}
        </div>
      )}
    </>
  )
}


