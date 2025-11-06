'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/Header'
import Link from 'next/link'
import Image from 'next/image'
import ListCardImage from '@/components/ListCardImage'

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

export default function ListsPage() {
  const [lists, setLists] = useState<List[]>([])
  const [loading, setLoading] = useState(true)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const storedToken = localStorage.getItem('token')
    if (storedToken) {
      setToken(storedToken)
      fetchLists(storedToken)
    } else {
      setLoading(false)
    }
  }, [])

  const fetchLists = async (authToken?: string) => {
    const tokenToUse = authToken || token
    if (!tokenToUse) {
      setLoading(false)
      return
    }
    
    try {
      const response = await fetch('/api/lists', {
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setLists(data.lists || [])
      } else {
        console.error('Failed to fetch lists:', response.status, response.statusText)
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
        console.error('Error details:', errorData)
      }
    } catch (error) {
      console.error('Failed to fetch lists:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-background-light dark:bg-background-dark">
        <Header />
        <div className="flex items-center justify-center py-20">
          <p className="text-text-muted-light dark:text-text-muted-dark">
            Please <a href="/auth/login" className="text-primary hover:underline">sign in</a> to view your lists.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8">
              <div className="flex justify-between items-center px-4">
                <h1 className="text-3xl font-bold text-text-light dark:text-text-dark">My Lists</h1>
                <Link
                  href="/lists/new"
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full bg-primary text-white hover:bg-opacity-90 transition-colors"
                >
                  <span className="material-symbols-outlined text-base">add</span>
                  <span>Create New List</span>
                </Link>
              </div>

              {loading ? (
                <div className="text-center py-12 text-text-muted-light dark:text-text-muted-dark">
                  Loading...
                </div>
              ) : lists.length === 0 ? (
                <div className="text-center py-12 bg-card-light dark:bg-card-dark rounded-xl">
                  <p className="text-text-muted-light dark:text-text-muted-dark mb-4">
                    You haven't created any lists yet.
                  </p>
                  <Link
                    href="/lists/new"
                    className="inline-block px-6 py-3 rounded-xl bg-primary text-white font-bold hover:bg-opacity-90 transition-colors"
                  >
                    Create Your First List
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4">
                  {lists.map((list) => (
                    <Link
                      key={list._id}
                      href={`/lists/${list._id}`}
                      className="flex flex-col gap-3 group cursor-pointer"
                    >
                      <div className="relative group/image-container">
                        {list.coverImageUrl ? (
                          <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-border-light dark:border-border-dark">
                            <Image
                              src={list.coverImageUrl}
                              alt={list.title}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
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
                        <h3 className="font-bold text-base group-hover:text-primary transition-colors text-text-light dark:text-text-dark">
                          {list.title}
                        </h3>
                        <p className="text-sm text-text-muted-light dark:text-text-muted-dark">
                          {list.items.length} {list.items.length === 1 ? 'game' : 'games'}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

