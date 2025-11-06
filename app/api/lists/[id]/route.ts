import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import List from '@/models/List'
import { z } from 'zod'

const updateListSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  visibility: z.enum(['public', 'private', 'unlisted']).optional(),
  items: z.array(z.object({
    rawgId: z.number(),
    note: z.string().optional(),
    position: z.number(),
  })).optional(),
})

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB()
    const { id } = await params

    const list = await List.findById(id)
      .populate('userId', 'username name avatarUrl')
      .lean()

    if (!list) {
      return NextResponse.json({ error: 'List not found' }, { status: 404 })
    }

    // Check visibility
    if (list.visibility === 'private') {
      const auth = await authenticateRequest(request)
      if ('error' in auth || auth.user.userId !== list.userId._id.toString()) {
        return NextResponse.json({ error: 'List not found' }, { status: 404 })
      }
    }

    return NextResponse.json({ list })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch list' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    const body = await request.json()
    const validated = updateListSchema.parse(body)

    await connectDB()
    const { id } = await params

    const list = await List.findOne({ _id: id, userId: auth.user.userId })
    if (!list) {
      return NextResponse.json({ error: 'List not found' }, { status: 404 })
    }

    Object.assign(list, validated)
    await list.save()

    return NextResponse.json({ list })
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }

    return NextResponse.json(
      { error: error.message || 'Failed to update list' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    await connectDB()
    const { id } = await params

    const list = await List.findOneAndDelete({
      _id: id,
      userId: auth.user.userId,
    })

    if (!list) {
      return NextResponse.json({ error: 'List not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'List deleted' })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete list' },
      { status: 500 }
    )
  }
}

