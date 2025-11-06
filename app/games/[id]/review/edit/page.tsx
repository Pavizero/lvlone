'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Header from '@/components/Header'
import Image from 'next/image'

export default function EditReviewPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const reviewId = searchParams.get('id')
  const gameId = params.id as string

  const [game, setGame] = useState<any>(null)
  const [review, setReview] = useState<any>(null)
  const [rating, setRating] = useState(0)
  const [body, setBody] = useState('')
  const [spoiler, setSpoiler] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    setToken(storedToken)
    if (!storedToken) {
      router.push('/auth/login')
      return
    }
    
    fetchGame()
    if (reviewId) {
      fetchReview()
    }
  }, [gameId, reviewId])

  const fetchGame = async () => {
    try {
      const response = await fetch(`/api/games/${gameId}`)
      if (response.ok) {
        const data = await response.json()
        setGame(data)
      }
    } catch (error) {
      console.error('Failed to fetch game:', error)
    }
  }

  const fetchReview = async () => {
    try {
      // Fetch review from game reviews endpoint
      const response = await fetch(`/api/games/${gameId}/reviews`)
      if (response.ok) {
        const data = await response.json()
        const foundReview = data.reviews?.find((r: any) => r._id === reviewId)
        if (foundReview) {
          setReview(foundReview)
          setRating(foundReview.rating)
          setBody(foundReview.body)
          setSpoiler(foundReview.spoiler || false)
        }
      }
    } catch (error) {
      console.error('Failed to fetch review:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !reviewId || rating === 0 || !body.trim()) return

    setSubmitting(true)
    try {
      const response = await fetch(`/api/reviews/${reviewId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating,
          body,
          spoiler,
        }),
      })

      if (response.ok) {
        router.push(`/games/${gameId}`)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update review')
      }
    } catch (error) {
      console.error('Failed to update review:', error)
      alert('Failed to update review')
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
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8 px-4">
              {/* Game Header */}
              {game && (
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 rounded-xl shadow-sm">
                  <div className="flex gap-6">
                    {game.coverImage && (
                      <div className="relative w-32 h-44 rounded-lg overflow-hidden flex-shrink-0">
                        <Image
                          src={game.coverImage}
                          alt={game.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div>
                      <h1 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Edit Review</h1>
                      <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-300">{game.name}</h2>
                    </div>
                  </div>
                </div>
              )}

              {/* Review Form */}
              <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 rounded-xl shadow-sm">
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Rating
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="focus:outline-none"
                      >
                        <span
                          className={`material-symbols-outlined text-4xl ${
                            star <= rating ? 'text-primary' : 'text-gray-300 dark:text-gray-600'
                          }`}
                          style={star <= rating ? { fontVariationSettings: "'FILL' 1" } : undefined}
                        >
                          star
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Review
                  </label>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    required
                    rows={10}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                    placeholder="Share your thoughts about this game..."
                  />
                </div>

                <div className="mb-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={spoiler}
                      onChange={(e) => setSpoiler(e.target.checked)}
                      className="w-4 h-4 text-primary rounded focus:ring-primary"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Contains spoilers</span>
                  </label>
                </div>

                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={submitting || rating === 0 || !body.trim()}
                    className="px-6 py-3 rounded-lg bg-primary text-white font-bold hover:bg-opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? 'Updating...' : 'Update Review'}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="px-6 py-3 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}


