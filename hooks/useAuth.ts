'use client'

import { useState, useEffect } from 'react'

interface User {
  id: string
  username: string
  name: string
  email: string
  avatarUrl?: string
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    let abortController: AbortController | null = null

    const checkAuth = async () => {
      const token = localStorage.getItem('token')
      if (!token) {
        if (isMounted) {
          setLoading(false)
        }
        return
      }

      // Cancel previous request if still pending
      if (abortController) {
        abortController.abort()
      }
      abortController = new AbortController()

      try {
        const response = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: abortController.signal,
        })
        
        if (!isMounted) return

        if (response.ok) {
          const data = await response.json()
          setUser(data)
        } else if (response.status === 401) {
          // Token is invalid or expired - silently clear it
          localStorage.removeItem('token')
          setUser(null)
        } else {
          // Other errors - don't clear token, just log
          console.error('Failed to fetch user:', response.status)
        }
      } catch (error: any) {
        if (!isMounted) return
        // Ignore abort errors
        if (error.name === 'AbortError') return
        // Only log non-401 errors
        if (error.message && !error.message.includes('401')) {
          console.error('Failed to fetch user:', error)
        }
        // Clear token on network errors
        localStorage.removeItem('token')
        setUser(null)
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    checkAuth()

    // Listen for auth changes (e.g., after login)
    const handleStorageChange = () => {
      if (isMounted) {
        checkAuth()
      }
    }
    window.addEventListener('storage', handleStorageChange)
    
    // Also listen for custom events (for same-tab updates)
    window.addEventListener('auth-change', handleStorageChange)

    return () => {
      isMounted = false
      if (abortController) {
        abortController.abort()
      }
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('auth-change', handleStorageChange)
    }
  }, [])

  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
    window.dispatchEvent(new Event('auth-change'))
  }

  return { user, loading, logout }
}


