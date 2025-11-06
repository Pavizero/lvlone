import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import Review from '@/models/Review'

export async function GET(request: NextRequest) {
  try {
    await connectDB()

    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '5')

    // Get reviews sorted by likes (most popular)
    const reviews = await Review.find({})
      .populate('userId', 'username name avatarUrl')
      .sort({ likesCount: -1, createdAt: -1 })
      .limit(limit)
      .lean()

    return NextResponse.json({
      reviews,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch popular reviews' },
      { status: 500 }
    )
  }
}


