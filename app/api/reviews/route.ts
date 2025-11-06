import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import Review from '@/models/Review'
import Activity from '@/models/Activity'
import User from '@/models/User'
import { z } from 'zod'

const createReviewSchema = z.object({
  rawgId: z.number(),
  rating: z.number().min(1).max(5),
  body: z.string().min(1).max(10000),
  spoiler: z.boolean().optional().default(false),
})

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    const body = await request.json()
    const validated = createReviewSchema.parse(body)

    await connectDB()

    // Check if review already exists
    const existing = await Review.findOne({
      userId: auth.user.userId,
      rawgId: validated.rawgId,
    })

    if (existing) {
      return NextResponse.json(
        { error: 'You have already reviewed this game' },
        { status: 400 }
      )
    }

    const review = await Review.create({
      userId: auth.user.userId,
      rawgId: validated.rawgId,
      rating: validated.rating,
      body: validated.body,
      spoiler: validated.spoiler,
    })

    // Update user stats
    await User.findByIdAndUpdate(auth.user.userId, {
      $inc: { 'stats.reviewsCount': 1 },
    })

    // Create activity
    await Activity.create({
      userId: auth.user.userId,
      type: 'review',
      payload: {
        gameId: validated.rawgId,
        reviewId: review._id,
      },
    })

    return NextResponse.json({ review }, { status: 201 })
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      // Format Zod validation errors into user-friendly messages
      const errorMessages = error.errors.map((err) => {
        const field = err.path.join('.')
        if (field === 'rawgId') {
          return 'Invalid game ID'
        }
        if (field === 'rating') {
          return 'Please select a rating between 1 and 5 stars'
        }
        if (field === 'body') {
          return err.code === 'too_small' 
            ? 'Review text is required'
            : 'Review text is too long'
        }
        return err.message || `${field} is invalid`
      })
      return NextResponse.json(
        { error: errorMessages.join('. ') },
        { status: 400 }
      )
    }

    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'You have already reviewed this game' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to create review' },
      { status: 500 }
    )
  }
}

