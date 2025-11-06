import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import connectDB from '@/lib/mongodb'
import User from '@/models/User'
import GameEntry from '@/models/GameEntry'
import Image from 'next/image'
import Link from 'next/link'

async function getUserLibrary(username: string) {
  try {
    await connectDB()

    const user = await User.findOne({ username })
      .select('username name avatarUrl')
      .lean()

    if (!user) {
      return null
    }

    // Get all game entries
    const gameEntries = await GameEntry.find({ userId: user._id })
      .sort({ updatedAt: -1 })
      .lean()

    // Count by status
    const statusCounts = {
      playing: 0,
      played: 0,
      wishlist: 0,
      dropped: 0,
      favorite: 0,
    }

    gameEntries.forEach((entry: any) => {
      if (entry.status && statusCounts[entry.status as keyof typeof statusCounts] !== undefined) {
        statusCounts[entry.status as keyof typeof statusCounts]++
      }
    })

    return {
      user,
      games: gameEntries,
      counts: statusCounts,
    }
  } catch (error) {
    console.error('Error fetching user library:', error)
    return null
  }
}

export default async function UserLibraryPage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const data = await getUserLibrary(username)

  if (!data) {
    notFound()
  }

  const { user, games, counts } = data

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8 px-4">
              <div className="flex items-center gap-4 mb-6">
                <Link
                  href={`/users/${username}`}
                  className="text-sm text-gray-600 hover:text-primary"
                >
                  ← Back to Profile
                </Link>
              </div>

              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {user.name || user.username}'s Library
                </h1>
                <p className="text-gray-600">@{user.username}</p>
              </div>

              {/* Status Counts */}
              <div className="flex gap-6 flex-wrap">
                <div className="px-4 py-2 bg-gray-100 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">{counts.playing}</div>
                  <div className="text-sm text-gray-600">Playing</div>
                </div>
                <div className="px-4 py-2 bg-gray-100 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">{counts.played}</div>
                  <div className="text-sm text-gray-600">Completed</div>
                </div>
                <div className="px-4 py-2 bg-gray-100 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">{counts.wishlist}</div>
                  <div className="text-sm text-gray-600">Wishlist</div>
                </div>
                <div className="px-4 py-2 bg-gray-100 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">{counts.favorite}</div>
                  <div className="text-sm text-gray-600">Favorites</div>
                </div>
              </div>

              {/* Games Grid */}
              {games.length === 0 ? (
                <div className="text-center py-12 text-gray-600">
                  <p>No games in library yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-4">
                  {games.map((game: any) => (
                    <Link
                      key={game._id}
                      href={`/games/${game.rawgId}`}
                      className="group relative flex flex-col items-stretch justify-end overflow-hidden rounded-xl shadow-lg transition-all duration-300 ease-in-out hover:shadow-2xl"
                      style={{ aspectRatio: '3/4' }}
                    >
                      <div className="absolute inset-0">
                        {game.coverUrl && !game.coverUrl.includes('api/games') ? (
                          <Image
                            src={game.coverUrl}
                            alt={game.title}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-110"
                            sizes="(max-width: 768px) 158px, 158px"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center">
                            <span className="material-symbols-outlined text-4xl text-gray-500">
                              videogame_asset
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>

                      <div className="relative z-10 flex w-full flex-col justify-end gap-1 p-4">
                        <h2 className="text-white tracking-light text-xl font-bold leading-tight">
                          {game.title}
                        </h2>
                        <p className="text-white/80 text-sm font-medium leading-normal">
                          {game.status}
                        </p>
                      </div>
                    </Link>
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

