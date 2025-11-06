import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import List from '@/models/List'
import { z } from 'zod'

const createListSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  visibility: z.enum(['public', 'private', 'unlisted']).optional().default('public'),
  items: z.array(z.object({
    rawgId: z.number(),
    note: z.string().optional(),
    position: z.number(),
  })).optional().default([]),
})

export async function GET(request: NextRequest) {
  try {
    await connectDB()

    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    // Try to authenticate, but allow public access
    const auth = await authenticateRequest(request)
    
    const userId = searchParams.get('userId')
    const query: any = {}
    const isAuthenticated = !('error' in auth)

    if (userId) {
      // Specific user's lists
      query.userId = userId
      if (!isAuthenticated || ('user' in auth && userId !== auth.user.userId)) {
        // Public lists only (not authenticated or viewing other user's lists)
        query.visibility = 'public'
      }
      // If authenticated and viewing own lists, show all (no visibility filter)
    } else if (!isAuthenticated) {
      // No auth and no userId - show all public lists
      query.visibility = 'public'
    } else if ('user' in auth) {
      // Authenticated and no userId - show user's own lists
      query.userId = auth.user.userId
    } else {
      // Fallback - public lists
      query.visibility = 'public'
    }

    const lists = await List.find(query)
      .populate('userId', 'username name avatarUrl')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()

    const total = await List.countDocuments(query)

    return NextResponse.json({
      lists,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch lists' },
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
    const validated = createListSchema.parse(body)

    await connectDB()

    const list = await List.create({
      userId: auth.user.userId,
      ...validated,
    })

    return NextResponse.json({ list }, { status: 201 })
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }

    return NextResponse.json(
      { error: error.message || 'Failed to create list' },
      { status: 500 }
    )
  }
}

