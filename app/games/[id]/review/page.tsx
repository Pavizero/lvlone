'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Header from '@/components/Header'
import Image from 'next/image'

export default function WriteReviewPage() {
  const params = useParams()
  const router = useRouter()
  const gameId = params.id as string

  const [game, setGame] = useState<any>(null)
  const [rating, setRating] = useState(0)
  const [body, setBody] = useState('')
  const [spoiler, setSpoiler] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const [existingReview, setExistingReview] = useState<any>(null)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    setToken(storedToken)
    if (!storedToken) {
      router.push('/auth/login')
      return
    }
    fetchGame()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, router])

  const fetchGame = async () => {
    const storedToken = localStorage.getItem('token')
    try {
      const response = await fetch(`/api/games/${gameId}`)
      if (response.ok) {
        const data = await response.json()
        setGame(data)
        
        // Check if user already has a review for this game
        if (storedToken && data.id) {
          try {
            const reviewResponse = await fetch(`/api/games/${data.id}/reviews`, {
              headers: {
                Authorization: `Bearer ${storedToken}`,
              },
            })
            if (reviewResponse.ok) {
              const reviewData = await reviewResponse.json()
              
              // Better approach: check via API
              const meResponse = await fetch('/api/auth/me', {
                headers: {
                  Authorization: `Bearer ${storedToken}`,
                },
              })
              if (meResponse.ok) {
                const meData = await meResponse.json()
                const myReview = reviewData.reviews?.find((r: any) => 
                  r.userId?._id === meData._id || r.userId?.username === meData.username
                )
                if (myReview) {
                  setExistingReview(myReview)
                  // Redirect to edit page if review exists
                  router.push(`/games/${gameId}/review/edit?reviewId=${myReview._id}`)
                }
              }
            }
          } catch (err) {
            console.error('Failed to check existing review:', err)
          }
        }
      }
    } catch (error) {
      console.error('Failed to fetch game:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || rating === 0 || !body.trim()) {
      alert('Please provide a rating and review text')
      return
    }

    // Ensure we have game data
    if (!game || !game.id) {
      alert('Please wait for the game to load')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rawgId: game.id,
          rating,
          body,
          spoiler,
        }),
      })

      if (response.ok) {
        // Use the actual game ID from the fetched game data
        const actualGameId = game.id
        router.push(`/games/${actualGameId}`)
        router.refresh()
      } else {
        const error = await response.json()
        let errorMessage = 'Failed to submit review'
        
        if (typeof error.error === 'string') {
          errorMessage = error.error
        } else if (Array.isArray(error.error)) {
          errorMessage = error.error.map((e: any) => e.message || e).join('. ')
        } else if (error.error && typeof error.error === 'object') {
          errorMessage = error.error.message || JSON.stringify(error.error)
        }
        
        if (errorMessage.includes('already reviewed')) {
          // Review already exists, redirect to edit page
          const actualGameId = game?.id || parseInt(gameId) || gameId
          router.push(`/games/${actualGameId}/review/edit`)
        } else {
          alert(errorMessage)
        }
      }
    } catch (error: any) {
      console.error('Failed to submit review:', error)
      const errorMessage = error?.message || error?.toString() || 'Failed to submit review. Please try again.'
      alert(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  if (!token) {
    return null // Will redirect
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <Header />
        <div className="flex items-center justify-center py-20">
          <p className="text-text-muted-light dark:text-text-muted-dark">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-8 md:px-20 lg:px-40">
          <div className="layout-content-container flex flex-col w-full max-w-[960px] flex-1">
            <Header />

            <main className="px-4 sm:px-8 md:px-20 lg:px-40 flex flex-1 justify-center py-5 sm:py-10">
              {/* Page Heading */}
              <div className="flex flex-wrap justify-between gap-4 p-4">
                <div className="flex flex-col gap-3">
                  <p className="text-gray-900 dark:text-white text-3xl sm:text-4xl font-black leading-tight tracking-[-0.033em]">
                    Reviewing {game?.name || 'Game'}
                  </p>
                  <p className="text-gray-500 dark:text-gray-400 text-base font-normal leading-normal">
                    Share your thoughts and rate your experience.
                  </p>
                </div>
              </div>

              <div className="flex flex-col lg:flex-row gap-8 mt-6 p-4">
                {/* Left Column: Review Form */}
                <div className="flex flex-col gap-6 flex-1">
                  <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                    {/* Rating */}
                    <div className="flex flex-col gap-3">
                      <label className="text-sm font-semibold text-text-light dark:text-text-dark">
                        Your Rating
                      </label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            className="focus:outline-none"
                          >
                            <span
                              className={`material-symbols-outlined text-4xl transition-colors ${
                                star <= rating
                                  ? 'text-primary'
                                  : 'text-gray-300 dark:text-gray-600'
                              }`}
                              style={
                                star <= rating
                                  ? { fontVariationSettings: "'FILL' 1" }
                                  : undefined
                              }
                            >
                              star
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Review Text */}
                    <div className="flex flex-col gap-3">
                      <label className="text-sm font-semibold text-text-light dark:text-text-dark">
                        Your Review
                      </label>
                      <textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Write your review here..."
                        rows={12}
                        className="w-full px-4 py-3 rounded-xl bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                        required
                      />
                    </div>

                    {/* Spoiler Checkbox */}
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="spoiler"
                        checked={spoiler}
                        onChange={(e) => setSpoiler(e.target.checked)}
                        className="w-4 h-4 rounded text-primary focus:ring-primary"
                      />
                      <label
                        htmlFor="spoiler"
                        className="text-sm text-text-light dark:text-text-dark"
                      >
                        This review contains spoilers
                      </label>
                    </div>

                    {/* Submit Button */}
                    <div className="flex gap-3">
                      <button
                        type="submit"
                        disabled={submitting || rating === 0 || !body.trim()}
                        className="flex-1 px-6 py-3 rounded-xl bg-primary text-white font-bold hover:bg-opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submitting ? 'Submitting...' : 'Submit Review'}
                      </button>
                      <button
                        type="button"
                        onClick={() => router.back()}
                        className="px-6 py-3 rounded-xl bg-background-light dark:bg-card-dark text-text-light dark:text-text-dark font-medium hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>

                {/* Right Column: Game Info */}
                {game && (
                  <div className="lg:w-80 flex-shrink-0">
                    <div className="sticky top-20">
                      <div className="bg-card-light dark:bg-card-dark rounded-xl p-6 shadow-lg">
                        {game.coverImage && (
                          <div className="relative w-full aspect-[3/4] rounded-lg overflow-hidden mb-4">
                            <Image
                              src={game.coverImage}
                              alt={game.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                        )}
                        <h3 className="text-xl font-bold mb-2">{game.name}</h3>
                        {game.released && (
                          <p className="text-sm text-text-muted-light dark:text-text-muted-dark mb-4">
                            Released: {new Date(game.released).getFullYear()}
                          </p>
                        )}
                        {game.platforms && game.platforms.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {game.platforms.slice(0, 3).map((platform: any, idx: number) => (
                              <span
                                key={idx}
                                className="px-3 py-1 rounded-full bg-primary/10 dark:bg-primary/20 text-primary text-xs"
                              >
                                {platform.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

