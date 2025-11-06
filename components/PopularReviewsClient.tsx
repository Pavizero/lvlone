'use client'

import { useState, useEffect } from 'react'
import ReviewCard from './ReviewCard'

interface Review {
  _id: string
  userId: {
    _id: string
    username: string
    name: string
    avatarUrl?: string
  }
  rawgId: number
  rating: number
  body: string
  spoiler: boolean
  likesCount: number
  commentsCount: number
  gameTitle?: string
  gameCoverImage?: string
  createdAt: string
}

export default function PopularReviewsClient() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        // Fetch popular reviews (sorted by likes)
        const response = await fetch('/api/reviews/popular?limit=3')
        if (response.ok) {
          const data = await response.json()
          // Fetch game details for each review to show game title/cover
          const reviewsWithGames = await Promise.all(
            (data.reviews || []).slice(0, 3).map(async (review: any) => {
              try {
                const gameResponse = await fetch(`/api/games/${review.rawgId}`)
                if (gameResponse.ok) {
                  const gameData = await gameResponse.json()
                  return {
                    ...review,
                    gameTitle: gameData.name,
                    gameCoverImage: gameData.coverImage,
                  }
                }
              } catch (err) {
                console.error('Failed to fetch game for review:', err)
              }
              return review
            })
          )
          setReviews(reviewsWithGames)
        }
      } catch (error) {
        console.error('Failed to fetch reviews:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchReviews()
  }, [])

  if (loading) {
    return (
      <div className="px-4">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-text-muted-light dark:text-text-muted-dark text-sm">Loading reviews...</p>
        </div>
      </div>
    )
  }

  if (reviews.length === 0) {
    return (
      <div className="px-4">
        <p className="text-text-muted-light dark:text-text-muted-dark text-sm">No reviews available yet.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4 px-4">
      {reviews.map((review) => (
        <ReviewCard key={review._id} review={review} />
      ))}
    </div>
  )
}

