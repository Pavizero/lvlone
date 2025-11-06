import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import GameEntry from '@/models/GameEntry'

export async function GET(request: NextRequest) {
  const auth = await authenticateRequest(request)
  if ('error' in auth) {
    return auth.error
  }

  try {
    await connectDB()

    const entries = await GameEntry.find({ userId: auth.user.userId })
      .select('rawgId title status progress hours rating platforms')
      .lean()

    const format = request.nextUrl.searchParams.get('format') || 'json'

    if (format === 'csv') {
      const csv = [
        ['Game ID', 'Title', 'Status', 'Progress', 'Hours', 'Rating', 'Platforms'].join(','),
        ...entries.map((entry) =>
          [
            entry.rawgId,
            `"${entry.title?.replace(/"/g, '""')}"`,
            entry.status,
            entry.progress || '',
            entry.hours || '',
            entry.rating || '',
            entry.platforms?.join(';') || '',
          ].join(',')
        ),
      ].join('\n')

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="library.csv"',
        },
      })
    }

    // JSON format
    return NextResponse.json({
      exportedAt: new Date().toISOString(),
      games: entries,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to export library' },
      { status: 500 }
    )
  }
}

