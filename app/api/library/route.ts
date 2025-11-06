import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import GameEntry, { GameStatus } from '@/models/GameEntry'
import { z } from 'zod'
import Activity from '@/models/Activity'

const addGameSchema = z.object({
  rawgId: z.number(),
  title: z.string(),
  coverUrl: z.string().optional(),
  platforms: z.array(z.string()).optional(),
  status: z.enum(['playing', 'played', 'wishlist', 'dropped', 'favorite']),
  progress: z.number().min(0).max(100).optional(),
  hours: z.number().min(0).optional(),
  rating: z.number().min(1).max(5).optional(),
  note: z.string().optional(),
})

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    await connectDB()

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status') as GameStatus | null
    const rawgId = searchParams.get('rawgId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    const query: any = { userId: auth.user.userId }
    if (status) {
      query.status = status
    }
    if (rawgId) {
      // Check if specific game is in library
      const parsedRawgId = parseInt(rawgId)
      if (isNaN(parsedRawgId)) {
        return NextResponse.json({ error: 'Invalid rawgId' }, { status: 400 })
      }
      query.rawgId = parsedRawgId
      const entry = await GameEntry.findOne(query).lean()
      if (entry && !Array.isArray(entry)) {
        return NextResponse.json({
          entry: {
            _id: String(entry._id),
            status: entry.status,
            rawgId: entry.rawgId,
          },
          found: true,
        })
      }
      return NextResponse.json({
        entry: null,
        found: false,
      })
    }

    const entries = await GameEntry.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)

    const total = await GameEntry.countDocuments(query)

    return NextResponse.json({
      entries,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch library' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    const body = await request.json()
    const validated = addGameSchema.parse(body)

    await connectDB()

    // Upsert game entry
    const entry = await GameEntry.findOneAndUpdate(
      { userId: auth.user.userId, rawgId: validated.rawgId },
      {
        userId: auth.user.userId,
        rawgId: validated.rawgId,
        title: validated.title,
        coverUrl: validated.coverUrl,
        platforms: validated.platforms || [],
        status: validated.status,
        progress: validated.progress,
        hours: validated.hours,
        rating: validated.rating,
        note: validated.note,
        completedAt: validated.status === 'played' ? new Date() : undefined,
      },
      { upsert: true, new: true }
    )

    // Create activity
    await Activity.create({
      userId: auth.user.userId,
      type: 'status',
      payload: {
        gameId: validated.rawgId,
        status: validated.status,
        title: validated.title,
      },
    })

    return NextResponse.json({ entry }, { status: 201 })
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }

    return NextResponse.json(
      { error: error.message || 'Failed to add game' },
      { status: 500 }
    )
  }
}

