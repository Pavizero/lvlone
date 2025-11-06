import { NextRequest, NextResponse } from 'next/server'
import { rawgApi } from '@/lib/rawg'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')
    const filter = searchParams.get('filter') || 'trending' // trending, popular, upcoming

    let results
    switch (filter) {
      case 'popular':
        results = await rawgApi.getPopularGames(page, pageSize)
        break
      case 'upcoming':
        results = await rawgApi.getUpcomingGames(page, pageSize)
        break
      default:
        results = await rawgApi.getTrendingGames(page, pageSize)
    }

    return NextResponse.json({
      count: results.count,
      next: results.next,
      previous: results.previous,
      results: results.results.map((game) => ({
        id: game.id,
        name: game.name,
        slug: game.slug,
        coverImage: game.background_image,
        released: game.released,
        rating: game.rating,
        platforms: game.platforms?.map((p) => p.platform.name) || [],
        genres: game.genres?.map((g) => g.name) || [],
        description: game.description || game.description_raw || '',
      })),
    })
  } catch (error: any) {
    console.error('RAWG API error:', error)
    
    let errorMessage = error.message || 'Failed to fetch trending games'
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
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    )
  }
}

