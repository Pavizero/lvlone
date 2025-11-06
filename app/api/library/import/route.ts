import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import GameEntry from '@/models/GameEntry'
import { z } from 'zod'

const importGameSchema = z.object({
  rawgId: z.number(),
  title: z.string(),
  status: z.enum(['playing', 'played', 'wishlist', 'dropped', 'favorite']).optional(),
  progress: z.number().min(0).max(100).optional(),
  hours: z.number().min(0).optional(),
  rating: z.number().min(1).max(5).optional(),
  platforms: z.array(z.string()).optional(),
})

export async function POST(request: NextRequest) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    const body = await request.json()
    const games = body.games || []

    await connectDB()

    const results = {
      imported: 0,
      updated: 0,
      errors: 0,
      errorsList: [] as string[],
    }

    for (const gameData of games) {
      try {
        const validated = importGameSchema.parse(gameData)

        await GameEntry.findOneAndUpdate(
          { userId: auth.user.userId, rawgId: validated.rawgId },
          {
            userId: auth.user.userId,
            rawgId: validated.rawgId,
            title: validated.title,
            status: validated.status || 'wishlist',
            progress: validated.progress,
            hours: validated.hours,
            rating: validated.rating,
            platforms: validated.platforms || [],
          },
          { upsert: true, new: true }
        )

        results.imported++
      } catch (error: any) {
        results.errors++
        results.errorsList.push(`Game ${gameData.rawgId || 'unknown'}: ${error.message}`)
      }
    }

    return NextResponse.json(results)
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to import library' },
      { status: 500 }
    )
  }
}

