import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import Follow from '@/models/Follow'
import User from '@/models/User'
import GameEntry from '@/models/GameEntry'
import Review from '@/models/Review'
import mongoose from 'mongoose'

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    await connectDB()

    // Get all users that the current user is following
    const follows = await Follow.find({ 
      followerId: new mongoose.Types.ObjectId(auth.user.userId) 
    })
      .populate('followingId', 'username name avatarUrl')
      .sort({ createdAt: -1 })
      .lean()

    // Get stats for each followed user
    const friendsWithStats = await Promise.all(
      follows.map(async (follow: any) => {
        const followedUser = follow.followingId
        if (!followedUser) return null

        const [gamesCount, reviewsCount] = await Promise.all([
          GameEntry.countDocuments({ userId: followedUser._id }),
          Review.countDocuments({ userId: followedUser._id }),
        ])

        return {
          _id: followedUser._id.toString(),
          username: followedUser.username,
          name: followedUser.name || followedUser.username,
          avatarUrl: followedUser.avatarUrl,
          stats: {
            gamesCount,
            reviewsCount,
            followersCount: 0, // Can be fetched if needed
            followingCount: 0, // Can be fetched if needed
          },
        }
      })
    )

    // Filter out null values
    const friends = friendsWithStats.filter((friend): friend is NonNullable<typeof friend> => friend !== null)

    return NextResponse.json({ friends })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch friends' },
      { status: 500 }
    )
  }
}

