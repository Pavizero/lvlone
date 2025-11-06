import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import connectDB from '@/lib/mongodb'
import User from '@/models/User'
import { hashPassword, generateToken } from '@/lib/auth'

const registerSchema = z.object({
  name: z.string().min(1).max(100),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/),
  email: z.string().email(),
  password: z.string().min(8),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = registerSchema.parse(body)

    await connectDB()

    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ email: validated.email }, { username: validated.username }],
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email or username already exists' },
        { status: 400 }
      )
    }

    // Hash password
    const passwordHash = await hashPassword(validated.password)

    // Create user
    const user = await User.create({
      name: validated.name,
      username: validated.username,
      email: validated.email,
      passwordHash,
    })

    // Generate token
    const token = generateToken({
      _id: user._id.toString(),
      email: user.email,
      username: user.username,
    })

    return NextResponse.json(
      {
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          name: user.name,
        },
      },
      { status: 201 }
    )
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      // Format Zod validation errors into user-friendly messages
      const errorMessages = error.errors.map((err) => {
        const field = err.path.join('.')
        if (field === 'username' && err.code === 'invalid_string') {
          return 'Username must contain only letters, numbers, underscores, and hyphens'
        }
        if (field === 'username' && err.code === 'too_small') {
          return 'Username must be at least 3 characters long'
        }
        if (field === 'username' && err.code === 'too_big') {
          return 'Username must be less than 30 characters'
        }
        if (field === 'email') {
          return 'Please enter a valid email address'
        }
        if (field === 'password') {
          return 'Password must be at least 8 characters long'
        }
        if (field === 'name') {
          return 'Name is required'
        }
        return err.message || `${field} is invalid`
      })
      return NextResponse.json(
        { error: errorMessages.join('. ') },
        { status: 400 }
      )
    }

    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Username or email already exists' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Registration failed' },
      { status: 500 }
    )
  }
}

