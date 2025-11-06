import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import Notification from '@/models/Notification'

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    await connectDB()

    const body = await request.json()
    const notificationIds = body.ids

    if (notificationIds && Array.isArray(notificationIds)) {
      // Mark specific notifications as read
      await Notification.updateMany(
        {
          _id: { $in: notificationIds },
          userId: auth.user.userId,
        },
        { read: true }
      )
    } else {
      // Mark all as read
      await Notification.updateMany(
        { userId: auth.user.userId, read: false },
        { read: true }
      )
    }

    return NextResponse.json({ message: 'Notifications marked as read' })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to mark notifications as read' },
      { status: 500 }
    )
  }
}

