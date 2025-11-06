import { NextRequest, NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import User from '@/models/User'
import GameEntry from '@/models/GameEntry'
import Review from '@/models/Review'
import List from '@/models/List'
import { authenticateRequest } from '@/lib/middleware'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    await connectDB()
    const { username } = await params

    const user = await User.findOne({ username })
      .select('-passwordHash')
      .lean()

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get additional stats
    const [gamesCount, reviewsCount, listsCount] = await Promise.all([
      GameEntry.countDocuments({ userId: user._id }),
      Review.countDocuments({ userId: user._id }),
      List.countDocuments({ userId: user._id, visibility: 'public' }),
    ])

    return NextResponse.json({
      user: {
        ...user,
        stats: {
          ...user.stats,
          gamesCount,
          reviewsCount,
          listsCount,
        },
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch user' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const auth = await authenticateRequest(request)
    if ('error' in auth) {
      return auth.error
    }

    await connectDB()
    const resolvedParams = await params
    const { username } = resolvedParams

    // Find user
    const user = await User.findOne({ username })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if user owns this profile
    if (String(user._id) !== String(auth.user.userId)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const body = await request.json()
    const { name, username: newUsername, email, bio, avatarUrl, coverImageUrl } = body

    // Validate username if changed
    if (newUsername && newUsername !== username) {
      const existingUser = await User.findOne({ username: newUsername })
      if (existingUser && String(existingUser._id) !== String(user._id)) {
        return NextResponse.json({ error: 'Username already taken' }, { status: 400 })
      }
      if (newUsername.length < 3 || newUsername.length > 30) {
        return NextResponse.json({ error: 'Username must be between 3 and 30 characters' }, { status: 400 })
      }
    }

    // Validate email if changed
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email })
      if (existingUser && String(existingUser._id) !== String(user._id)) {
        return NextResponse.json({ error: 'Email already taken' }, { status: 400 })
      }
    }

    // Update user
    if (name !== undefined && name !== null) user.name = name
    if (newUsername !== undefined && newUsername !== null) user.username = newUsername
    if (email !== undefined && email !== null) user.email = email
    if (bio !== undefined) user.bio = bio || ''
    // Only update image URLs if explicitly provided and non-empty
    // This prevents clearing existing images when form sends empty strings
    if (avatarUrl !== undefined && avatarUrl !== null && avatarUrl.trim() !== '') {
      user.avatarUrl = avatarUrl
    } else if (avatarUrl !== undefined && avatarUrl === '') {
      // Explicitly clear if empty string is sent
      user.avatarUrl = ''
    }
    if (coverImageUrl !== undefined && coverImageUrl !== null && coverImageUrl.trim() !== '') {
      user.coverImageUrl = coverImageUrl
    } else if (coverImageUrl !== undefined && coverImageUrl === '') {
      // Explicitly clear if empty string is sent
      user.coverImageUrl = ''
    }

    await user.save()

    return NextResponse.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id.toString(),
        username: user.username,
        name: user.name,
        email: user.email,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        coverImageUrl: user.coverImageUrl,
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update profile' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const auth = await authenticateRequest(request)
    if ('error' in auth) {
      return auth.error
    }

    await connectDB()
    const resolvedParams = await params
    const { username } = resolvedParams

    // Find user
    const user = await User.findById(auth.user.userId)
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if user owns this profile
    if (user.username !== username) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Delete all user data
    await Promise.all([
      GameEntry.deleteMany({ userId: user._id }),
      Review.deleteMany({ userId: user._id }),
      List.deleteMany({ userId: user._id }),
      User.findByIdAndDelete(user._id),
    ])

    return NextResponse.json({ message: 'Account deleted successfully' })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete account' },
      { status: 500 }
    )
  }
}

