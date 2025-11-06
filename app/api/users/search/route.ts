import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import User from '@/models/User'

export async function GET(request: NextRequest) {
  try {
    await connectDB()

    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get('q') || ''
    const limit = parseInt(searchParams.get('limit') || '20')

    let users
    if (query.trim()) {
      // Search by username or name
      users = await User.find({
        $or: [
          { username: { $regex: query, $options: 'i' } },
          { name: { $regex: query, $options: 'i' } },
        ],
      })
        .select('-passwordHash')
        .limit(limit)
        .sort({ 'stats.followersCount': -1, createdAt: -1 })
        .lean()
    } else {
      // Get popular users (most followers)
      users = await User.find({})
        .select('-passwordHash')
        .limit(limit)
        .sort({ 'stats.followersCount': -1, createdAt: -1 })
        .lean()
    }

    return NextResponse.json({
      users: users.map((user: any) => ({
        _id: user._id,
        username: user.username,
        name: user.name || user.username, // Fallback to username if name is not set
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        stats: {
          gamesPlayed: user.stats?.gamesPlayed || 0,
          reviewsCount: user.stats?.reviewsCount || 0,
          followersCount: user.stats?.followersCount || 0,
          followingCount: user.stats?.followingCount || 0,
        },
      })),
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to search users' },
      { status: 500 }
    )
  }
}

