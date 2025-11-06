import Header from '@/components/Header'
import GameCard from '@/components/GameCard'
import { rawgApi } from '@/lib/rawg'
import Link from 'next/link'
import TrendingGamesClient from '@/components/TrendingGamesClient'
import PopularListsClient from '@/components/PopularListsClient'
import PopularReviewsClient from '@/components/PopularReviewsClient'

async function getTrendingGames(filter: string = 'trending') {
  try {
    let results
    switch (filter) {
      case 'popular':
        results = await rawgApi.getPopularGames(1, 5)
        break
      case 'upcoming':
        results = await rawgApi.getUpcomingGames(1, 5)
        break
      default:
        results = await rawgApi.getTrendingGames(1, 5)
    }
    // Normalize games to match API format
    const normalizedGames = results.results.map((game) => ({
      id: game.id,
      name: game.name,
      slug: game.slug,
      background_image: game.background_image,
      released: game.released,
      rating: game.rating,
      platforms: game.platforms?.map((p) => p.platform.name) || [],
      genres: game.genres?.map((g) => g.name) || [],
      description: game.description || game.description_raw || '',
    }))
    return { games: normalizedGames, error: null }
  } catch (error: any) {
    console.error('Failed to fetch trending games:', error)
    return { 
      games: [], 
      error: error.message?.includes('connection') || error.message?.includes('ENOTFOUND')
        ? 'Unable to connect to game database. Please check your connection.'
        : 'Unable to load trending games. Please try again later.'
    }
  }
}

export default async function HomePage() {
  const { games: trendingGames, error: trendingError } = await getTrendingGames()

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />
            <main className="flex flex-col gap-12 mt-8 px-4">
              <section className="flex flex-col gap-4">
                <div className="flex justify-between items-center flex-wrap gap-y-3">
                  <h2 className="text-text-light dark:text-text-dark text-[22px] font-bold leading-tight tracking-[-0.015em] py-3">
                    Trending Games
                  </h2>
                </div>
                <TrendingGamesClient initialGames={trendingGames} initialError={trendingError} />
              </section>

              <section className="flex flex-col gap-4">
                <div className="flex justify-between items-center flex-wrap gap-y-3">
                  <h2 className="text-text-light dark:text-text-dark text-[22px] font-bold leading-tight tracking-[-0.015em] py-3">
                    Popular Lists
                  </h2>
                  <div className="flex items-center gap-4">
                    <Link
                      href="/lists/new"
                      className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full bg-primary/10 dark:bg-primary/20 text-primary hover:bg-primary/20 dark:hover:bg-primary/30 transition-all duration-200 border border-primary/20 dark:border-primary/30 shadow-sm hover:shadow-md"
                    >
                      <span className="material-symbols-outlined text-base">add</span>
                      <span>Create New List</span>
                    </Link>
                    <Link href="/lists" className="text-sm font-bold text-primary hover:underline whitespace-nowrap px-2 py-1 hover:bg-primary/10 dark:hover:bg-primary/20 rounded transition-all duration-200">
                      See More
                    </Link>
                  </div>
                </div>
                <PopularListsClient />
              </section>

              <section className="flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-text-light dark:text-text-dark text-[22px] font-bold leading-tight tracking-[-0.015em] py-3">
                    Popular Reviews
                  </h2>
                  <Link href="/reviews" className="text-sm font-bold text-primary hover:underline px-2 py-1 hover:bg-primary/10 dark:hover:bg-primary/20 rounded transition-all duration-200">
                    See More
                  </Link>
                </div>
                <PopularReviewsClient />
              </section>
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

