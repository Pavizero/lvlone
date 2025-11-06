import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import User from '@/models/User'
import Follow from '@/models/Follow'
import mongoose from 'mongoose'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    await connectDB()
    const { username } = await params

    // Find target user by username
    const targetUser = await User.findOne({ username })
    const currentUser = await User.findById(auth.user.userId)

    if (!currentUser || !targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const targetUserId = targetUser._id.toString()
    const currentUserId = auth.user.userId

    if (targetUserId === currentUserId) {
      return NextResponse.json({ error: 'Cannot follow yourself' }, { status: 400 })
    }

    // Check if already following
    const existingFollow = await Follow.findOne({
      followerId: new mongoose.Types.ObjectId(currentUserId),
      followingId: new mongoose.Types.ObjectId(targetUserId),
    })

    let isFollowing = false
    if (existingFollow) {
      // Unfollow
      await Follow.deleteOne({ _id: existingFollow._id })
      // Update stats
      await User.findByIdAndUpdate(currentUserId, {
        $inc: { 'stats.followingCount': -1 },
      })
      await User.findByIdAndUpdate(targetUserId, {
        $inc: { 'stats.followersCount': -1 },
      })
      isFollowing = false
    } else {
      // Follow
      await Follow.create({
        followerId: new mongoose.Types.ObjectId(currentUserId),
        followingId: new mongoose.Types.ObjectId(targetUserId),
      })
      // Update stats
      await User.findByIdAndUpdate(currentUserId, {
        $inc: { 'stats.followingCount': 1 },
      })
      await User.findByIdAndUpdate(targetUserId, {
        $inc: { 'stats.followersCount': 1 },
      })
      isFollowing = true
    }

    return NextResponse.json({
      following: isFollowing,
      message: isFollowing ? 'Followed' : 'Unfollowed',
    })
  } catch (error: any) {
    if (error.code === 11000) {
      // Duplicate follow (shouldn't happen with our check, but handle it)
      return NextResponse.json({ error: 'Already following this user' }, { status: 400 })
    }
    return NextResponse.json(
      { error: error.message || 'Failed to follow user' },
      { status: 500 }
    )
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return NextResponse.json({ following: false })
  }

  try {
    await connectDB()
    const { username } = await params

    const targetUser = await User.findOne({ username })
    if (!targetUser) {
      return NextResponse.json({ following: false })
    }

    const existingFollow = await Follow.findOne({
      followerId: new mongoose.Types.ObjectId(auth.user.userId),
      followingId: targetUser._id,
    })

    return NextResponse.json({ following: !!existingFollow })
  } catch (error: any) {
    return NextResponse.json({ following: false })
  }
}


