import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import UserProfileActions from '@/components/UserProfileActions'
import connectDB from '@/lib/mongodb'
import User from '@/models/User'
import GameEntry from '@/models/GameEntry'
import Review from '@/models/Review'
import List from '@/models/List'
import Image from 'next/image'
import Link from 'next/link'

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getUserProfile(username: string) {
  try {
    await connectDB()

    const user = await User.findOne({ username })
      .select('-passwordHash')
      .lean() as any

    if (!user) {
      return null
    }

    // Debug: Log coverImageUrl to verify it's being fetched (server-side only)
    if (process.env.NODE_ENV === 'development') {
      console.log('User profile fetched:', {
        username: user.username,
        hasCoverImage: !!user.coverImageUrl,
        coverImageLength: user.coverImageUrl?.length || 0,
        coverImagePreview: user.coverImageUrl?.substring(0, 60) || 'none',
        hasAvatar: !!user.avatarUrl,
        avatarLength: user.avatarUrl?.length || 0
      })
    }

    // Get stats
    const [gamesCount, reviewsCount, listsCount, recentGames] = await Promise.all([
      GameEntry.countDocuments({ userId: user._id }),
      Review.countDocuments({ userId: user._id }),
      List.countDocuments({ userId: user._id, visibility: 'public' }),
      GameEntry.find({ userId: user._id })
        .sort({ updatedAt: -1 })
        .limit(6)
        .lean(),
    ])

    return {
      user,
      stats: {
        gamesCount,
        reviewsCount,
        listsCount,
      },
      recentGames,
    }
  } catch (error) {
    console.error('Error fetching user:', error)
    return null
  }
}

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const data = await getUserProfile(username)

  if (!data) {
    notFound()
  }

  const { user, stats, recentGames } = data

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col w-full max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8 px-4">
              <div className="w-full bg-card-light dark:bg-card-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark relative">
                {/* Banner */}
                {user.coverImageUrl && user.coverImageUrl.trim() ? (
                  <div className="relative h-48 md:h-64 rounded-t-xl overflow-hidden pointer-events-none">
                    {user.coverImageUrl.startsWith('data:') ? (
                      // Use regular img tag for base64 data URLs in server component
                      <img
                        src={user.coverImageUrl}
                        alt="Cover"
                        className="w-full h-full object-cover"
                        style={{ width: '100%', height: '100%' }}
                      />
                    ) : (
                      // Use Next.js Image for regular URLs
                      <Image
                        src={user.coverImageUrl}
                        alt="Cover"
                        fill
                        className="object-cover"
                        priority
                        unoptimized
                      />
                    )}
                  </div>
                ) : (
                  <div className="relative h-48 md:h-64 rounded-t-xl bg-gradient-to-br from-primary/20 to-primary/40 pointer-events-none" />
                )}

                {/* Profile Info */}
                <div className="px-6 sm:px-8 pb-8 -mt-16 relative z-10">
                  <div className="flex flex-col md:flex-row gap-6 items-start md:items-end">
                    <div className="relative">
                      <div className="w-32 h-32 rounded-full bg-gray-300 dark:bg-gray-700 border-4 border-card-light dark:border-card-dark overflow-hidden">
                        {user.avatarUrl ? (
                          <Image
                            src={user.avatarUrl}
                            alt={user.username}
                            width={128}
                            height={128}
                            className="object-cover w-full h-full"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center">
                            <span className="text-4xl font-bold text-primary">
                              {(user.name || user.username).charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="flex-1">
                          <h1 className="text-3xl font-bold mb-2 text-text-light dark:text-text-dark drop-shadow-lg">{user.name || user.username}</h1>
                          <p className="text-text-muted-light dark:text-text-muted-dark mb-4 relative inline-block px-2 py-1 rounded-md bg-black/60 dark:bg-black/80 backdrop-blur-sm text-white font-medium drop-shadow-lg">
                            @{user.username}
                          </p>
                        </div>
                        <div className="relative z-20">
                          <UserProfileActions username={user.username} userId={String(user._id)} />
                        </div>
                      </div>
                      {user.bio && (
                        <p className="text-text-secondary-light dark:text-text-secondary-dark mb-4">{user.bio}</p>
                      )}
                      <div className="flex gap-6">
                        <div>
                          <div className="text-2xl font-bold text-text-light dark:text-text-dark">{stats.gamesCount}</div>
                          <div className="text-sm text-text-muted-light dark:text-text-muted-dark">
                            Games
                          </div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-text-light dark:text-text-dark">{stats.reviewsCount}</div>
                          <div className="text-sm text-text-muted-light dark:text-text-muted-dark">
                            Reviews
                          </div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-text-light dark:text-text-dark">{stats.listsCount}</div>
                          <div className="text-sm text-text-muted-light dark:text-text-muted-dark">
                            Lists
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Badges */}
              {user.badges && user.badges.length > 0 && (
                <section className="mt-8">
                  <h2 className="text-2xl font-bold mb-4 text-text-light dark:text-text-dark">Badges</h2>
                  <div className="flex flex-wrap gap-2">
                    {user.badges.map((badge: string) => (
                      <span
                        key={badge}
                        className="px-4 py-2 rounded-full bg-primary/10 dark:bg-primary/20 text-primary font-medium"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Recent Games */}
              {recentGames.length > 0 && (
                <section className="mt-8">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-text-light dark:text-text-dark">Recent Games</h2>
                    <Link
                      href={`/users/${user.username}/library`}
                      className="text-sm text-primary hover:underline font-medium"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-4">
                    {recentGames.map((game: any) => (
                      <Link
                        key={game._id}
                        href={`/games/${game.rawgId}`}
                        className="group"
                      >
                        <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden border border-border-light dark:border-border-dark">
                          {game.coverUrl ? (
                            <Image
                              src={game.coverUrl}
                              alt={game.title}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-200 dark:bg-gray-700" />
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

