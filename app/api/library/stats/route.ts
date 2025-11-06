import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import GameEntry from '@/models/GameEntry'

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    await connectDB()

    const counts = await GameEntry.aggregate([
      { $match: { userId: auth.user.userId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ])

    const stats: Record<string, number> = {
      playing: 0,
      played: 0,
      wishlist: 0,
      dropped: 0,
      favorite: 0,
    }

    counts.forEach((item) => {
      stats[item._id] = item.count
    })

    return NextResponse.json({ counts: stats })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch library stats' },
      { status: 500 }
    )
  }
}

