import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import Comment from '@/models/Comment'
import Review from '@/models/Review'
import { z } from 'zod'

const createCommentSchema = z.object({
  body: z.string().min(1).max(2000),
})

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB()

    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    const comments = await Comment.find({ reviewId: params.id })
      .populate('userId', 'username name avatarUrl')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .lean()

    const total = await Comment.countDocuments({ reviewId: params.id })

    return NextResponse.json({
      comments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch comments' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    const body = await request.json()
    const validated = createCommentSchema.parse(body)

    await connectDB()

    // Verify review exists
    const review = await Review.findById(params.id)
    if (!review) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    }

    const comment = await Comment.create({
      userId: auth.user.userId,
      reviewId: params.id,
      body: validated.body,
    })

    // Update review comment count
    await Review.findByIdAndUpdate(params.id, {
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

