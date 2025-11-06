import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader } from './auth'
import connectDB from './mongodb'
import User from '@/models/User'

export interface AuthenticatedRequest extends NextRequest {
  user?: {
    userId: string
    email: string
    username: string
  }
}

export async function authenticateRequest(
  request: NextRequest
): Promise<{ user: { userId: string; email: string; username: string } } | { error: NextResponse }> {
  const authHeader = request.headers.get('authorization')
  const token = extractTokenFromHeader(authHeader)

  if (!token) {
    return {
      error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    }
  }

  const payload = verifyToken(token)
  if (!payload) {
    return {
      error: NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 }),
    }
  }

  // Verify user still exists
  await connectDB()
  const user = await User.findById(payload.userId)
  if (!user) {
    return {
      error: NextResponse.json({ error: 'User not found' }, { status: 401 }),
    }
  }

  return {
    user: {
      userId: payload.userId,
      email: payload.email,
      username: payload.username,
    },
  }
}

export function createErrorResponse(message: string, status: number = 400) {
  return NextResponse.json({ error: message }, { status })
}

export function createSuccessResponse(data: any, status: number = 200) {
  return NextResponse.json(data, { status })
}

