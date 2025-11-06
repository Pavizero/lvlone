'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function RegisterPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        // Handle different error formats
        let errorMessage = 'Registration failed'
        if (typeof data.error === 'string') {
          errorMessage = data.error
        } else if (Array.isArray(data.error)) {
          errorMessage = data.error.join('. ')
        } else if (data.error && typeof data.error === 'object') {
          // If error is an object, try to extract message
          errorMessage = data.error.message || JSON.stringify(data.error)
        }
        throw new Error(errorMessage)
      }

      // Store token
      localStorage.setItem('token', data.token)
      // Dispatch event to notify Header of auth change
      window.dispatchEvent(new Event('auth-change'))
      router.push('/')
      router.refresh()
    } catch (err: any) {
      // Ensure we always set a string error message
      const errorMessage = err?.message || err?.toString() || 'An error occurred during registration'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-background-light dark:bg-background-dark group/design-root overflow-x-hidden p-4">
      <div className="layout-container flex h-full grow flex-col justify-center w-full max-w-md">
        <div className="layout-content-container flex flex-col items-center py-10">
          <h1 className="text-text-light dark:text-text-dark text-[22px] font-bold leading-tight tracking-[-0.015em] pb-8 pt-5">
            LvlOne
          </h1>
          <h2 className="text-text-light dark:text-text-dark text-[32px] font-bold leading-tight tracking-tight text-center pb-8">
            Join the gaming community
          </h2>

          <form onSubmit={handleSubmit} className="flex w-full flex-col items-stretch gap-3 px-4 py-3">
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Full Name"
              required
              className="h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-gray-300 dark:border-border-dark text-gray-900 dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              placeholder="Username"
              required
              pattern="[a-zA-Z0-9_-]+"
              title="Username can only contain letters, numbers, underscores, and hyphens"
              minLength={3}
              maxLength={30}
              className="h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-gray-300 dark:border-border-dark text-gray-900 dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Email"
              required
              className="h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-gray-300 dark:border-border-dark text-gray-900 dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="Password (min. 8 characters)"
              required
              minLength={8}
              className="h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-gray-300 dark:border-border-dark text-gray-900 dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <p className="text-red-600 dark:text-red-400 text-sm font-medium">{error}</p>
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex h-12 min-w-[84px] cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-primary text-white text-base font-bold leading-normal tracking-[0.015em] transition-colors hover:bg-opacity-90 disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Sign up'}
            </button>
          </form>

          <div className="flex items-center justify-center gap-4 pt-8">
            <Link
              href="/auth/login"
              className="text-text-muted-light dark:text-text-muted-dark text-sm font-normal leading-normal text-center underline transition-colors hover:text-primary cursor-pointer"
            >
              Already have an account? Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

