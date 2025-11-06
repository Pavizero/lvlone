import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import Review from '@/models/Review'
import User from '@/models/User'
import { z } from 'zod'

const updateReviewSchema = z.object({
  rating: z.number().min(1).max(5).optional(),
  body: z.string().min(1).max(10000).optional(),
  spoiler: z.boolean().optional(),
})

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    const body = await request.json()
    const validated = updateReviewSchema.parse(body)

    await connectDB()

    const review = await Review.findOneAndUpdate(
      { _id: params.id, userId: auth.user.userId },
      validated,
      { new: true }
    )

    if (!review) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    }

    return NextResponse.json({ review })
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }

    return NextResponse.json(
      { error: error.message || 'Failed to update review' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    await connectDB()

    const review = await Review.findOneAndDelete({
      _id: params.id,
      userId: auth.user.userId,
    })

    if (!review) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    }

    // Update user stats
    await User.findByIdAndUpdate(auth.user.userId, {
      $inc: { 'stats.reviewsCount': -1 },
    })

    return NextResponse.json({ message: 'Review deleted' })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete review' },
      { status: 500 }
    )
  }
}

