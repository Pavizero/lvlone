import mongoose, { Schema, Document } from 'mongoose'

export type GameStatus = 'playing' | 'played' | 'wishlist' | 'dropped' | 'favorite'

export interface IGameEntry extends Document {
  userId: mongoose.Types.ObjectId
  rawgId: number
  title: string
  coverUrl?: string
  platforms: string[]
  status: GameStatus
  progress?: number // 0-100
  hours?: number
  rating?: number // 1-5
  note?: string
  completedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const GameEntrySchema = new Schema<IGameEntry>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rawgId: {
      type: Number,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    coverUrl: String,
    platforms: [String],
    status: {
      type: String,
      enum: ['playing', 'played', 'wishlist', 'dropped', 'favorite'],
      required: true,
      default: 'wishlist',
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
    },
    hours: {
      type: Number,
      min: 0,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    note: {
      type: String,
      maxlength: 1000,
    },
    completedAt: Date,
  },
  {
    timestamps: true,
  }
)

// Compound index for user + rawgId uniqueness
GameEntrySchema.index({ userId: 1, rawgId: 1 }, { unique: true })
GameEntrySchema.index({ userId: 1, status: 1 })
GameEntrySchema.index({ rawgId: 1 })

export default mongoose.models.GameEntry || mongoose.model<IGameEntry>('GameEntry', GameEntrySchema)

