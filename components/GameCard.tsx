'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface GameCardProps {
  id: number
  name: string
  coverImage?: string
  rating?: number
  platforms?: string[]
  slug?: string
  description?: string
  genres?: string[]
  released?: string
}

type GameStatus = 'played' | 'playing' | 'wishlist' | 'favorite'

export default function GameCard({ 
  id, 
  name, 
  coverImage, 
  rating, 
  platforms, 
  slug,
  description,
  genres,
  released
}: GameCardProps) {
  const [imageError, setImageError] = useState(false)
  const [currentStatus, setCurrentStatus] = useState<GameStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const router = useRouter()

  const gameLink = slug ? `/games/${slug}` : `/games/${id}`
  const primaryPlatform = platforms?.[0] || 'PC'

  // Enhance image quality for RAWG images
  const getHighQualityImage = (url?: string): string | undefined => {
    if (!url) return undefined
    // RAWG images can be enhanced by requesting larger sizes
    // Remove size constraints or request larger versions
    if (url.includes('media.rawg.io')) {
      // Remove crop parameters and request larger size
      let enhancedUrl = url
      // Replace /crop/640/480/ with /resize/640/-/ for better quality
      enhancedUrl = enhancedUrl.replace(/\/crop\/\d+\/\d+\//g, '/resize/640/-/')
      // If still has crop, try to get original or larger size
      if (enhancedUrl.includes('/crop/')) {
        enhancedUrl = enhancedUrl.replace(/\/crop\/\d+\/\d+\//g, '/')
      }
      return enhancedUrl
    }
    return url
  }

  useEffect(() => {
    // Check if game is in library
    const token = localStorage.getItem('token')
    if (!token) return

    fetch(`/api/library?rawgId=${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (res.ok) {
          return res.json()
        }
        return null
      })
      .then((data) => {
        if (data?.entry?.status) {
          const status = data.entry.status as GameStatus
          // Map 'dropped' to null or handle separately
          if (status === 'dropped') {
            setCurrentStatus(null)
          } else {
            setCurrentStatus(status)
          }
        }
      })
      .catch(() => {
        // Ignore errors
      })
  }, [id])

  const handleQuickAction = async (status: GameStatus) => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/auth/login')
      return
    }

    setLoading(true)
    try {
      if (currentStatus === status) {
        // Remove from library if clicking same status
        // First get the entry ID
        const checkResponse = await fetch(`/api/library?rawgId=${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        const checkData = await checkResponse.json()
        
        if (checkData?.entry?._id) {
          const response = await fetch(`/api/library/${checkData.entry._id}`, {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })
          if (response.ok) {
            setCurrentStatus(null)
            router.refresh()
          }
        }
      } else {
        // Add or update status
        const response = await fetch('/api/library', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            rawgId: id,
            title: name,
            coverUrl: coverImage,
            platforms: platforms || [],
            status,
          }),
        })

        if (response.ok) {
          setCurrentStatus(status)
          router.refresh()
        }
      }
    } catch (error) {
      console.error('Failed to update game status:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStarCount = () => {
    if (!rating) return 0
    return Math.round(rating)
  }

  return (
    <Link
      href={gameLink}
      className="group relative flex flex-col items-stretch justify-end overflow-hidden rounded-xl shadow-lg transition-all duration-300 ease-in-out hover:shadow-2xl"
      style={{
        aspectRatio: '3/4',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Game Image Background */}
      <div className="absolute inset-0">
        {coverImage && !imageError ? (
          <Image
            src={getHighQualityImage(coverImage) || coverImage}
            alt={`${name} cover art`}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-110"
            onError={() => setImageError(true)}
            sizes="(max-width: 768px) 158px, 320px"
            quality={90}
            unoptimized={coverImage?.includes('media.rawg.io') ? false : undefined}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center">
            <span className="material-symbols-outlined text-4xl text-gray-500">videogame_asset</span>
          </div>
        )}
      </div>

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>

      {/* Quick Action Buttons - Top Right */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
        {/* Played Button */}
        <button
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleQuickAction('played')
          }}
          disabled={loading}
          className={`group/button flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition-colors duration-200 ${
            currentStatus === 'played'
              ? 'bg-primary'
              : 'bg-black/50 hover:bg-primary'
          } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          title="Mark as Played"
        >
          <span
            className={`material-symbols-outlined text-2xl ${
              currentStatus === 'played' ? 'text-gray-900' : 'text-white group-hover/button:text-gray-900'
            }`}
            style={{
              fontVariationSettings: "'FILL' 0",
            }}
            aria-hidden="true"
          >
            visibility
          </span>
        </button>

        {/* Playing Button */}
        <button
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleQuickAction('playing')
          }}
          disabled={loading}
          className={`group/button flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition-colors duration-200 ${
            currentStatus === 'playing'
              ? 'bg-primary'
              : 'bg-black/50 hover:bg-primary'
          } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          title="Mark as Playing"
        >
          <span
            className={`material-symbols-outlined text-2xl ${
              currentStatus === 'playing' ? 'text-gray-900' : 'text-white group-hover/button:text-gray-900'
            }`}
            style={{
              fontVariationSettings: "'FILL' 0",
            }}
            aria-hidden="true"
          >
            gamepad
          </span>
        </button>

        {/* Wishlist Button */}
        <button
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleQuickAction('wishlist')
          }}
          disabled={loading}
          className={`group/button flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition-colors duration-200 ${
            currentStatus === 'wishlist'
              ? 'bg-primary'
              : 'bg-black/50 hover:bg-primary'
          } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          title="On Wishlist"
        >
          <span
            className={`material-symbols-outlined text-2xl ${
              currentStatus === 'wishlist' ? 'text-gray-900' : 'text-white group-hover/button:text-gray-900'
            }`}
            style={{
              fontVariationSettings: currentStatus === 'wishlist' ? "'FILL' 1" : "'FILL' 0",
            }}
            aria-hidden="true"
          >
            bookmark
          </span>
        </button>

        {/* Favorite Button */}
        <button
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleQuickAction('favorite')
          }}
          disabled={loading}
          className={`group/button flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition-colors duration-200 ${
            currentStatus === 'favorite'
              ? 'bg-primary'
              : 'bg-black/50 hover:bg-primary'
          } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          title="Add to Favorites"
        >
          <span
            className={`material-symbols-outlined text-2xl ${
              currentStatus === 'favorite' ? 'text-gray-900' : 'text-white group-hover/button:text-gray-900'
            }`}
            style={{
              fontVariationSettings: currentStatus === 'favorite' ? "'FILL' 1" : "'FILL' 0",
            }}
            aria-hidden="true"
          >
            favorite
          </span>
        </button>
      </div>

      {/* Game Info Overlay - Bottom */}
      <div className="relative z-10 flex w-full flex-col justify-end gap-1 p-4">
        <h2 className="text-white tracking-light text-2xl font-bold leading-tight">{name}</h2>
        <p className="text-white/80 text-base font-medium leading-normal">{primaryPlatform}</p>
      </div>
    </Link>
  )
}
