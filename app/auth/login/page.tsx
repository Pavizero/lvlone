'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Login failed')
      }

      // Store token
      localStorage.setItem('token', data.token)
      // Dispatch event to notify Header of auth change
      window.dispatchEvent(new Event('auth-change'))
      router.push('/')
      router.refresh()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-background-light group/design-root overflow-x-hidden p-4">
      <div className="layout-container flex h-full grow flex-col justify-center w-full max-w-md">
        <div className="layout-content-container flex flex-col items-center py-10">
          <h1 className="text-gray-900 text-[22px] font-bold leading-tight tracking-[-0.015em] pb-8 pt-5">
            LvlOne
          </h1>
          <h2 className="text-gray-800 text-[32px] font-bold leading-tight tracking-tight text-center pb-8">
            Track. Level Up. Share your gaming journey.
          </h2>
          
          <form onSubmit={handleSubmit} className="flex w-full flex-col items-stretch gap-3 px-4 py-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              required
              className="h-12 px-4 rounded-lg bg-white border border-gray-300 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                className="h-12 w-full px-4 pr-12 rounded-lg bg-white border border-gray-300 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <span className="material-symbols-outlined text-xl">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="flex h-12 min-w-[84px] cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-primary text-white text-base font-bold leading-normal tracking-[0.015em] transition-colors hover:bg-opacity-90 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign in with Email'}
            </button>
          </form>


          <div className="flex items-center justify-center gap-4 pt-8">
            <Link
              href="/auth/register"
              className="text-gray-700 text-sm font-normal leading-normal text-center underline transition-colors hover:text-gray-900 cursor-pointer"
            >
              Don't have an account? Sign up
            </Link>
          </div>

          <div className="flex items-center justify-center gap-4 pt-4">
            <Link
              href="/terms"
              className="text-gray-600 text-sm font-normal leading-normal text-center underline transition-colors hover:text-gray-900 cursor-pointer"
            >
              Terms of Service
            </Link>
            <Link
              href="/privacy"
              className="text-gray-600 text-sm font-normal leading-normal text-center underline transition-colors hover:text-gray-900 cursor-pointer"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

