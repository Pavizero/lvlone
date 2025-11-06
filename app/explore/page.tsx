import Header from '@/components/Header'
import GameCard from '@/components/GameCard'
import { rawgApi } from '@/lib/rawg'

async function getTrendingGames() {
  try {
    const results = await rawgApi.getTrendingGames(1, 20)
    // Normalize games to have consistent format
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
        : 'Unable to load games. Please try again later.'
    }
  }
}

export default async function ExplorePage() {
  const { games, error } = await getTrendingGames()

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8 px-4">
              <section>
                <div className="flex justify-between items-center flex-wrap gap-y-3">
                  <h2 className="text-text-light dark:text-text-dark text-[22px] font-bold leading-tight tracking-[-0.015em] py-3">
                    Explore Games
                  </h2>
                </div>
                {error ? (
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                    <p className="text-yellow-800 dark:text-yellow-200 font-medium">{error}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(158px,1fr))] gap-4 sm:gap-6">
                    {games.length > 0 ? (
                      games.map((game) => (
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
                      ))
                    ) : (
                      <div className="col-span-full text-center py-12">
                        <p className="text-text-muted-light dark:text-text-muted-dark">No games available at the moment.</p>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

