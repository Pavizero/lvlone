import { NextRequest, NextResponse } from 'next/server'
import { rawgApi } from '@/lib/rawg'
import connectDB from '@/lib/mongodb'
import Review from '@/models/Review'
import GameEntry from '@/models/GameEntry'
import { authenticateRequest } from '@/lib/middleware'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Try to parse as number first (RAWG ID)
    const rawgId = parseInt(params.id)
    let game
    
    if (!isNaN(rawgId)) {
      // It's a numeric ID
      game = await rawgApi.getGameDetails(rawgId)
    } else {
      // It's a slug (e.g., "the-witcher-3-wild-hunt")
      game = await rawgApi.getGameBySlug(params.id)
    }
    
    // Use game.id for all subsequent operations
    const actualRawgId = game.id

    // Get auth status (optional)
    let userLibraryEntry = null
    try {
      const auth = await authenticateRequest(request)
      if (!('error' in auth)) {
        await connectDB()
        userLibraryEntry = await GameEntry.findOne({
          userId: auth.user.userId,
          rawgId: actualRawgId,
        })
      }
    } catch {
      // Not authenticated, continue without user data
    }

    // Get aggregated reviews data
    await connectDB()
    const reviews = await Review.find({ rawgId: actualRawgId })
    const avgRating =
      reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0

    return NextResponse.json({
      id: game.id,
      name: game.name,
      slug: game.slug,
      description: game.description || game.description_raw,
      coverImage: game.background_image,
      released: game.released,
      rating: game.rating,
      platforms: game.platforms?.map((p) => p.platform) || [],
      genres: game.genres || [],
      screenshots: game.short_screenshots || [],
      developers: game.developers || [],
      publishers: game.publishers || [],
      metacritic: game.metacritic,
      playtime: game.playtime,
      stores: game.stores || [],
      // Aggregated data
      communityRating: avgRating,
      reviewCount: reviews.length,
      // User's library entry if authenticated
      userLibraryEntry: userLibraryEntry
        ? {
            status: userLibraryEntry.status,
            progress: userLibraryEntry.progress,
            hours: userLibraryEntry.hours,
            rating: userLibraryEntry.rating,
          }
        : null,
    })
  } catch (error: any) {
    console.error('Error fetching game:', error)
    
    let errorMessage = error.message || 'Failed to fetch game'
    let statusCode = 500
    
    if (error.message?.includes('connection') || error.message?.includes('ENOTFOUND')) {
      errorMessage = 'Unable to connect to RAWG API. Please check your internet connection.'
      statusCode = 503
    } else if (error.message?.includes('API key')) {
      errorMessage = 'RAWG API configuration error. Please contact support.'
      statusCode = 500
    } else if (error.message?.includes('rate limit')) {
      errorMessage = 'API rate limit exceeded. Please try again in a moment.'
      statusCode = 429
    } else if (error.message?.includes('404') || error.message?.includes('not found')) {
      errorMessage = 'Game not found.'
      statusCode = 404
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    )
  }
}

