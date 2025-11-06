'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'

interface ListCardImageProps {
  items: Array<{ rawgId: number; note?: string; position: number }>
  className?: string
}

interface GameImage {
  rawgId: number
  imageUrl: string
}

export default function ListCardImage({ items, className = '' }: ListCardImageProps) {
  const [gameImages, setGameImages] = useState<GameImage[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchGameImages = async () => {
      if (items.length === 0) {
        setLoading(false)
        return
      }

      try {
        // Fetch images for the first 3 items (or however many exist)
        const itemsToFetch = items.slice(0, 3)
        const imagePromises = itemsToFetch.map(async (item) => {
          try {
            const response = await fetch(`/api/games/${item.rawgId}`)
            if (response.ok) {
              const gameData = await response.json()
              return {
                rawgId: item.rawgId,
                imageUrl: gameData.coverImage || gameData.background_image,
              }
            }
          } catch (error) {
            console.error(`Failed to fetch game ${item.rawgId}:`, error)
          }
          return null
        })

        const results = await Promise.all(imagePromises)
        const validImages = results.filter((img): img is GameImage => img !== null && img.imageUrl !== null)
        setGameImages(validImages)
      } catch (error) {
        console.error('Failed to fetch game images:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchGameImages()
  }, [items])

  if (loading) {
    return (
      <div className={`relative w-full aspect-video rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-800 border border-border-light dark:border-border-dark ${className}`}>
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    )
  }

  if (gameImages.length === 0) {
    return (
      <div className={`relative w-full aspect-video rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-800 border border-border-light dark:border-border-dark ${className}`}>
        <div className="w-full h-full flex items-center justify-center">
          <span className="material-symbols-outlined text-4xl text-gray-400 dark:text-gray-500">list</span>
        </div>
      </div>
    )
  }

  // Single image layout
  if (gameImages.length === 1) {
    return (
      <div className={`relative w-full aspect-video rounded-xl overflow-hidden border border-border-light dark:border-border-dark ${className}`}>
        {gameImages[0].imageUrl ? (
          <Image
            src={gameImages[0].imageUrl}
            alt="Game cover"
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="w-full h-full bg-gray-300 dark:bg-gray-700" />
        )}
      </div>
    )
  }

  // Multiple images layout: 1 large on left, 2 stacked on right
  return (
    <div className={`relative w-full aspect-video rounded-xl overflow-hidden border border-border-light dark:border-border-dark ${className}`}>
      <div className="grid grid-cols-4 h-full">
        {/* Large image on left (3 columns) */}
        <div className="col-span-3 h-full relative">
          {gameImages[0]?.imageUrl ? (
            <Image
              src={gameImages[0].imageUrl}
              alt="Game cover"
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          ) : (
            <div className="w-full h-full bg-gray-300 dark:bg-gray-700" />
          )}
        </div>
        {/* Two stacked images on right (1 column) */}
        <div className="col-span-1 grid grid-rows-2 h-full">
          {gameImages[1]?.imageUrl ? (
            <div className="h-full relative">
              <Image
                src={gameImages[1].imageUrl}
                alt="Game cover"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />
            </div>
          ) : (
            <div className="h-full bg-gray-400 dark:bg-gray-600" />
          )}
          {gameImages[2]?.imageUrl ? (
            <div className="h-full relative">
              <Image
                src={gameImages[2].imageUrl}
                alt="Game cover"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />
            </div>
          ) : (
            <div className="h-full bg-gray-500 dark:bg-gray-500" />
          )}
        </div>
      </div>
    </div>
  )
}

