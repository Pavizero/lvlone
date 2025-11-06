import mongoose, { Schema, Document } from 'mongoose'

export interface IUser extends Document {
  username: string
  email: string
  passwordHash?: string
  name: string
  avatarUrl?: string
  coverImageUrl?: string
  bio?: string
  createdAt: Date
  updatedAt: Date
  settings: {
    emailNotifications: boolean
    privacy: 'public' | 'friends' | 'private'
  }
  stats: {
    gamesPlayed: number
    avgRating: number
    hoursPlayed: number
    reviewsCount: number
    followersCount: number
    followingCount: number
  }
  badges: string[]
  oauthProvider?: 'google'
  oauthId?: string
}

const UserSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: false,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    avatarUrl: String,
    coverImageUrl: String,
    bio: {
      type: String,
      maxlength: 500,
    },
    settings: {
      emailNotifications: { type: Boolean, default: true },
      privacy: { type: String, enum: ['public', 'friends', 'private'], default: 'public' },
    },
    stats: {
      gamesPlayed: { type: Number, default: 0 },
      avgRating: { type: Number, default: 0 },
      hoursPlayed: { type: Number, default: 0 },
      reviewsCount: { type: Number, default: 0 },
      followersCount: { type: Number, default: 0 },
      followingCount: { type: Number, default: 0 },
    },
    badges: [String],
    oauthProvider: {
      type: String,
      enum: ['google'],
    },
    oauthId: String,
  },
  {
    timestamps: true,
  }
)

// Indexes are defined inline above, no need to duplicate

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema)

