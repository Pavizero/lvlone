import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import GameEntry from '@/models/GameEntry'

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

    const entry = await GameEntry.findOneAndDelete({
      _id: params.id,
      userId: auth.user.userId,
    })

    if (!entry) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'Entry deleted' })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete entry' },
      { status: 500 }
    )
  }
}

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

    await connectDB()

    const entry = await GameEntry.findOneAndUpdate(
      { _id: params.id, userId: auth.user.userId },
      {
        ...body,
        completedAt: body.status === 'played' ? new Date() : undefined,
      },
      { new: true }
    )

    if (!entry) {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    }

    return NextResponse.json({ entry })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update entry' },
      { status: 500 }
    )
  }
}

