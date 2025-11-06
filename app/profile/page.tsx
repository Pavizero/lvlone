'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import { useState } from 'react'

export default function ProfilePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get current user info from token
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/auth/login')
      return
    }

    // Fetch current user to get username
    fetch('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.username) {
          router.replace(`/users/${data.username}`)
        } else {
          router.push('/auth/login')
        }
      })
      .catch(() => {
        router.push('/auth/login')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [router])

  if (loading) {
    return (
      <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light">
        <div className="layout-container flex h-full grow flex-col">
          <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
            <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
              <Header />
              <main className="flex flex-col gap-8 mt-8 px-4">
                <div className="text-center py-12 text-gray-600">Loading...</div>
              </main>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}


