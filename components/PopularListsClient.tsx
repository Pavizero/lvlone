'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import ListCardImage from './ListCardImage'

interface List {
  _id: string
  title: string
  description?: string
  items: Array<{ rawgId: number; note?: string; position: number }>
  visibility: 'public' | 'private' | 'unlisted'
  userId: {
    _id: string
    username: string
    name: string
    avatarUrl?: string
  }
  createdAt: string
  coverImageUrl?: string
}

export default function PopularListsClient() {
  const [lists, setLists] = useState<List[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchLists = async () => {
      try {
        // Fetch public lists (doesn't require auth)
        const response = await fetch('/api/lists?limit=5')
        if (response.ok) {
          const data = await response.json()
          // Get public lists and sort by creation date
          const publicLists = (data.lists || [])
            .filter((list: List) => list.visibility === 'public')
            .sort((a: List, b: List) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          setLists(publicLists.slice(0, 3))
        }
      } catch (error) {
        console.error('Failed to fetch lists:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchLists()
  }, [])

  if (loading) {
    return (
      <div className="px-4">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-text-muted-light dark:text-text-muted-dark text-sm">Loading lists...</p>
        </div>
      </div>
    )
  }

  if (lists.length === 0) {
    return (
      <div className="px-4">
        <p className="text-text-muted-light dark:text-text-muted-dark text-sm">No public lists available yet.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 p-4">
      {lists.map((list) => (
        <Link
          key={list._id}
          href={`/lists/${list._id}`}
          className="flex flex-col gap-3 group cursor-pointer card-hover p-2 rounded-lg"
        >
          <div className="relative group/image-container">
            {list.coverImageUrl ? (
              <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-border-light dark:border-border-dark">
                <Image
                  src={list.coverImageUrl}
                  alt={list.title}
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </div>
            ) : (
              <ListCardImage items={list.items} className="group-hover:scale-105 transition-transform duration-300" />
            )}
            {!list.coverImageUrl && (
              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl pointer-events-none" />
            )}
          </div>
          <div>
            <h3 className="font-bold text-base group-hover:text-primary transition-colors duration-200 text-text-light dark:text-text-dark">
              {list.title}
            </h3>
            <p className="text-sm text-text-muted-light dark:text-text-muted-dark">
              by {list.userId.name || list.userId.username} • {list.items.length} {list.items.length === 1 ? 'game' : 'games'}
            </p>
          </div>
        </Link>
      ))}
    </div>
  )
}

