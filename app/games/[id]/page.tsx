import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import ReviewCard from '@/components/ReviewCard'
import AddToLibraryButton from '@/components/AddToLibraryButton'
import AddToListButton from '@/components/AddToListButton'
import { rawgApi } from '@/lib/rawg'
import connectDB from '@/lib/mongodb'
import Review from '@/models/Review'
import Image from 'next/image'
import Link from 'next/link'

async function getGameDetails(idOrSlug: string) {
  try {
    // Try to parse as number first (RAWG ID)
    const rawgId = parseInt(idOrSlug)
    let game
    
    if (!isNaN(rawgId)) {
      // It's a numeric ID
      game = await rawgApi.getGameDetails(rawgId)
    } else {
      // It's a slug (e.g., "the-witcher-3-wild-hunt")
      game = await rawgApi.getGameBySlug(idOrSlug)
    }
    
    await connectDB()
    // Use game.id for reviews lookup
    const reviews = await Review.find({ rawgId: game.id })
      .populate('userId', 'username name avatarUrl')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean()

    const avgRating =
      reviews.length > 0
        ? reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length
        : 0

    return {
      game,
      reviews,
      avgRating,
      reviewCount: reviews.length,
    }
  } catch (error) {
    console.error('Error fetching game:', error)
    return null
  }
}

export default async function GameDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const data = await getGameDetails(params.id)

  if (!data) {
    notFound()
  }

  const { game, reviews, avgRating, reviewCount } = data

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8 px-4">
              {/* Game Header */}
              <section className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark p-6 rounded-xl shadow-sm">
                <div className="flex flex-col md:flex-row gap-6">
                  {game.background_image && (
                    <div className="relative w-full md:w-64 h-96 md:h-auto aspect-[3/4] rounded-xl overflow-hidden flex-shrink-0">
                      <Image
                        src={game.background_image}
                        alt={game.name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 256px"
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <h1 className="text-3xl font-bold mb-4 text-text-light dark:text-text-dark">{game.name}</h1>
                    {game.description && (
                      <p className="text-text-secondary-light dark:text-text-secondary-dark mb-4 line-clamp-5">
                        {game.description.replace(/<[^>]*>/g, '')}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-4">
                      {game.rating && (
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                            star
                          </span>
                          <span className="text-text-light dark:text-text-dark font-medium">{game.rating.toFixed(1)}</span>
                        </div>
                      )}
                      {reviewCount > 0 && (
                        <div>
                          <span className="text-text-muted-light dark:text-text-muted-dark">
                            {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                          </span>
                        </div>
                      )}
                      {game.released && (
                        <div>
                          <span className="text-text-muted-light dark:text-text-muted-dark">
                            Released: {new Date(game.released).getFullYear()}
                          </span>
                        </div>
                      )}
                    </div>
                    {game.platforms && game.platforms.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {game.platforms.map((platform: any) => (
                          <span
                            key={platform.platform.id}
                            className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm border border-primary/20"
                          >
                            {platform.platform.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-6 flex flex-wrap gap-3">
                      <AddToLibraryButton
                        gameId={game.id}
                        gameTitle={game.name}
                        gameCover={game.background_image}
                        platforms={game.platforms?.map((p: any) => p.platform.name)}
                      />
                      <AddToListButton
                        gameId={game.id}
                        gameTitle={game.name}
                        gameCover={game.background_image}
                      />
                      <Link
                        href={`/games/${game.id}/review`}
                        className="px-6 py-3 rounded-xl bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white font-bold hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors shadow-sm"
                      >
                        Write Review
                      </Link>
                    </div>
                  </div>
                </div>
              </section>

              {/* Reviews Section */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-text-light dark:text-text-dark">Reviews</h2>
                  {reviewCount > 10 && (
                    <Link
                      href={`/games/${game.id}/reviews`}
                      className="text-sm text-primary hover:underline font-medium"
                    >
                      View all {reviewCount} reviews
                    </Link>
                  )}
                </div>
                {reviews.length > 0 ? (
                  <div className="space-y-4">
                    {reviews.map((review: any) => (
                      <ReviewCard
                        key={review._id}
                        review={{
                          ...review,
                          gameTitle: game.name,
                          gameCoverImage: game.background_image,
                        }}
                        showActions={true}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl">
                    <p className="text-text-muted-light dark:text-text-muted-dark mb-4">
                      No reviews yet. Be the first to review!
                    </p>
                    <Link
                      href={`/games/${game.id}/review`}
                      className="inline-block px-6 py-3 rounded-xl bg-primary text-white font-bold hover:bg-opacity-90 transition-colors"
                    >
                      Write First Review
                    </Link>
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

