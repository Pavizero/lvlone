'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'

export default function Header() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const { user, loading } = useAuth()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`)
    }
  }

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between whitespace-nowrap border-b border-solid border-border-light dark:border-border-dark px-4 sm:px-6 md:px-10 py-3 bg-card-light/80 dark:bg-card-dark/80 backdrop-blur-md rounded-xl shadow-sm transition-all duration-200" suppressHydrationWarning>
      <div className="flex items-center gap-8" suppressHydrationWarning>
        <Link href="/" className="flex items-center gap-4 text-text-light dark:text-text-dark hover:opacity-80 transition-opacity">
          <div className="size-6 text-primary">
            <svg fill="none" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
              <g clipPath="url(#clip0_6_330)">
                <path
                  clipRule="evenodd"
                  d="M24 0.757355L47.2426 24L24 47.2426L0.757355 24L24 0.757355ZM21 35.7574V12.2426L9.24264 24L21 35.7574Z"
                  fill="currentColor"
                  fillRule="evenodd"
                />
              </g>
              <defs>
                <clipPath id="clip0_6_330">
                  <rect fill="white" height="48" width="48" />
                </clipPath>
              </defs>
            </svg>
          </div>
          <h2 className="text-lg font-bold leading-tight tracking-[-0.015em] text-text-light dark:text-text-dark">LvlOne</h2>
        </Link>
        <nav className="hidden md:flex items-center gap-9">
          <Link
            href="/"
            className="text-sm font-medium leading-normal text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary transition-colors duration-200 relative group"
          >
            Home
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-200"></span>
          </Link>
          <Link
            href="/explore"
            className="text-sm font-medium leading-normal text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary transition-colors duration-200 relative group"
          >
            Games
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-200"></span>
          </Link>
          <Link
            href="/lists"
            className="text-sm font-medium leading-normal text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary transition-colors duration-200 relative group"
          >
            Lists
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-200"></span>
          </Link>
          <Link
            href="/friends"
            className="text-sm font-medium leading-normal text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary transition-colors duration-200 relative group"
          >
            Friends
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-200"></span>
          </Link>
          <Link
            href="/users/discover"
            className="text-sm font-medium leading-normal text-text-muted-light dark:text-text-muted-dark hover:text-primary dark:hover:text-primary transition-colors duration-200 relative group"
          >
            Discover
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-200"></span>
          </Link>
        </nav>
      </div>
      <div className="flex flex-1 justify-end gap-2 sm:gap-4">
        <form onSubmit={handleSearch} className="hidden sm:flex flex-col min-w-40 !h-10 max-w-64">
          <div className="flex w-full flex-1 items-stretch rounded-lg h-full border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
            <div className="text-text-muted-light dark:text-text-muted-dark flex items-center justify-center pl-3 rounded-l-lg">
              <span className="material-symbols-outlined text-xl" aria-hidden="true">search</span>
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-r-lg text-sm font-normal text-text-light dark:text-text-dark bg-transparent focus:outline-0 h-full placeholder:text-text-muted-light dark:placeholder:text-text-muted-dark px-3"
              placeholder="Search games..."
              aria-label="Search games"
            />
          </div>
        </form>
        {user ? (
          <>
            <button
              onClick={() => router.push('/notifications')}
              className="flex max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 w-10 bg-background-light dark:bg-background-dark border border-border-light dark:border-border-dark text-text-muted-light dark:text-text-muted-dark hover:text-primary hover:bg-primary/10 dark:hover:bg-primary/20 transition-all duration-200"
              aria-label="Notifications"
            >
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">notifications</span>
            </button>
            <div className="relative group" suppressHydrationWarning>
              <Link
                href="/profile"
                className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-10 block hover:ring-2 hover:ring-primary transition-all duration-200"
                aria-label="User profile"
                suppressHydrationWarning
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-full h-full rounded-full object-cover border-2 border-border-light dark:border-border-dark group-hover:border-primary transition-colors"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-primary/20 to-primary/40 border-2 border-border-light dark:border-border-dark group-hover:border-primary transition-colors flex items-center justify-center">
                    <span className="text-sm font-bold text-primary">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </Link>
            </div>
          </>
        ) : !loading ? (
          <div className="flex items-center gap-2">
            <Link
              href="/auth/login"
              className="px-4 py-2 text-sm font-medium text-text-muted-light dark:text-text-muted-dark hover:text-primary transition-colors duration-200"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register"
              className="px-4 py-2 text-sm font-medium rounded-lg bg-primary text-white hover:bg-opacity-90 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              Sign Up
            </Link>
          </div>
        ) : null}
      </div>
    </header>
  )
}

