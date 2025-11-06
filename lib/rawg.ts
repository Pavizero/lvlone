import axios from 'axios'

const RAWG_BASE_URL = process.env.RAWG_BASE_URL || 'https://api.rawg.io/api'

export interface RAWGGame {
  id: number
  name: string
  slug: string
  background_image?: string
  released?: string
  rating?: number
  rating_top?: number
  ratings_count?: number
  platforms?: Array<{ platform: { id: number; name: string; slug: string } }>
  genres?: Array<{ id: number; name: string; slug: string }>
  short_screenshots?: Array<{ id: number; image: string }>
  description?: string
  description_raw?: string
}

export interface RAWGSearchResponse {
  count: number
  next?: string
  previous?: string
  results: RAWGGame[]
}

export interface RAWGGameDetail extends RAWGGame {
  developers?: Array<{ id: number; name: string }>
  publishers?: Array<{ id: number; name: string }>
  metacritic?: number
  playtime?: number
  stores?: Array<{ store: { id: number; name: string } }>
}

class RAWGApi {
  private apiKey: string
  private baseUrl: string

  constructor() {
    this.apiKey = process.env.RAWG_API_KEY || ''
    this.baseUrl = RAWG_BASE_URL

    if (!this.apiKey) {
      console.warn('RAWG_API_KEY not set. RAWG API calls will fail.')
    }
  }

  private async request<T>(endpoint: string, params: Record<string, any> = {}): Promise<T> {
    try {
      if (!this.apiKey) {
        throw new Error('RAWG API key is not configured. Please check your environment variables.')
      }

      const response = await axios.get<T>(`${this.baseUrl}${endpoint}`, {
        params: {
          key: this.apiKey,
          ...params,
        },
        timeout: 15000,
      })
      return response.data
    } catch (error: any) {
      // Network/DNS errors
      if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
        throw new Error('Unable to connect to RAWG API. Please check your internet connection and try again.')
      }

      // Rate limiting
      if (error.response?.status === 429) {
        // Wait and retry once
        await new Promise((resolve) => setTimeout(resolve, 2000))
        try {
          const retryResponse = await axios.get<T>(`${this.baseUrl}${endpoint}`, {
            params: {
              key: this.apiKey,
              ...params,
            },
            timeout: 15000,
          })
          return retryResponse.data
        } catch (retryError: any) {
          throw new Error('RAWG API rate limit exceeded. Please try again in a moment.')
        }
      }

      // API errors
      if (error.response?.status === 401) {
        throw new Error('RAWG API key is invalid. Please check your API key in environment variables.')
      }

      if (error.response?.status >= 500) {
        throw new Error('RAWG API is temporarily unavailable. Please try again later.')
      }

      // Generic error
      const errorMessage = error.response?.data?.detail || error.message || 'Unknown error occurred'
      throw new Error(`RAWG API error: ${errorMessage}`)
    }
  }

  async searchGames(query: string, page = 1, pageSize = 20): Promise<RAWGSearchResponse> {
    return this.request<RAWGSearchResponse>('/games', {
      search: query,
      page,
      page_size: pageSize,
      ordering: '-rating',
    })
  }

  async getGameDetails(rawgId: number): Promise<RAWGGameDetail> {
    return this.request<RAWGGameDetail>(`/games/${rawgId}`)
  }

  async getGameBySlug(slug: string): Promise<RAWGGameDetail> {
    return this.request<RAWGGameDetail>(`/games/${slug}`)
  }

  async getTrendingGames(page = 1, pageSize = 20): Promise<RAWGSearchResponse> {
    return this.request<RAWGSearchResponse>('/games', {
      ordering: '-added',
      page,
      page_size: pageSize,
    })
  }

  async getPopularGames(page = 1, pageSize = 20): Promise<RAWGSearchResponse> {
    return this.request<RAWGSearchResponse>('/games', {
      ordering: '-rating',
      page,
      page_size: pageSize,
    })
  }

  async getUpcomingGames(page = 1, pageSize = 20): Promise<RAWGSearchResponse> {
    const nextYear = new Date()
    nextYear.setFullYear(nextYear.getFullYear() + 1)
    
    return this.request<RAWGSearchResponse>('/games', {
      dates: `${new Date().toISOString().split('T')[0]},${nextYear.toISOString().split('T')[0]}`,
      ordering: '-added',
      page,
      page_size: pageSize,
    })
  }
}

export const rawgApi = new RAWGApi()

