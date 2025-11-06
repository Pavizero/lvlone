import type { Metadata } from 'next'
import { Inter, Spline_Sans } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
})

const splineSans = Spline_Sans({ 
  subsets: ['latin'],
  variable: '--font-spline',
  weight: ['400', '500', '700'],
})

export const metadata: Metadata = {
  title: 'LvlOne - Track Your Gaming Journey',
  description: 'Track, level up, and share your gaming journey with LvlOne',
  icons: {
    icon: '/favicon.ico',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="light" suppressHydrationWarning>
      <body className={`${inter.variable} ${splineSans.variable} font-display bg-background-light text-text-light`} suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}

