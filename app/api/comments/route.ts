import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import Comment from '@/models/Comment'
import Review from '@/models/Review'
import { z } from 'zod'

const createCommentSchema = z.object({
  reviewId: z.string(),
  body: z.string().min(1).max(2000),
})

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    const body = await request.json()
    const validated = createCommentSchema.parse(body)

    await connectDB()

    // Verify review exists
    const review = await Review.findById(validated.reviewId)
    if (!review) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    }

    const comment = await Comment.create({
      userId: auth.user.userId,
      reviewId: validated.reviewId,
      body: validated.body,
    })

    // Update review comment count
    await Review.findByIdAndUpdate(validated.reviewId, {
      $inc: { commentsCount: 1 },
    })

    const populatedComment = await Comment.findById(comment._id)
      .populate('userId', 'username name avatarUrl')
      .lean()

    return NextResponse.json({ comment: populatedComment }, { status: 201 })
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }

    return NextResponse.json(
      { error: error.message || 'Failed to create comment' },
      { status: 500 }
    )
  }
}

