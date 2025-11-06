import mongoose, { Schema, Document } from 'mongoose'

export interface IGameSnapshot extends Document {
  rawgId: number
  title: string
  slug: string
  platforms: string[]
  genres: string[]
  coverUrl?: string
  description?: string
  rawgMeta: Record<string, any>
  cachedAt: Date
}

const GameSnapshotSchema = new Schema<IGameSnapshot>(
  {
    rawgId: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    slug: {
      type: String,
      required: true,
    },
    platforms: [String],
    genres: [String],
    coverUrl: String,
    description: String,
    rawgMeta: {
      type: Schema.Types.Mixed,
    },
    cachedAt: {
      type: Date,
      default: Date.now,
    },
  }
)

export default mongoose.models.GameSnapshot || mongoose.model<IGameSnapshot>('GameSnapshot', GameSnapshotSchema)

