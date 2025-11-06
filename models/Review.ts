import mongoose, { Schema, Document } from 'mongoose'

export interface IReview extends Document {
  userId: mongoose.Types.ObjectId
  rawgId: number
  rating: number // 1-5
  body: string
  spoiler: boolean
  likesCount: number
  commentsCount: number
  createdAt: Date
  updatedAt: Date
}

const ReviewSchema = new Schema<IReview>(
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
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    body: {
      type: String,
      required: true,
      maxlength: 10000,
    },
    spoiler: {
      type: Boolean,
      default: false,
    },
    likesCount: {
      type: Number,
      default: 0,
    },
    commentsCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
)

// Compound index to prevent duplicate reviews
ReviewSchema.index({ userId: 1, rawgId: 1 }, { unique: true })
ReviewSchema.index({ rawgId: 1, createdAt: -1 })

export default mongoose.models.Review || mongoose.model<IReview>('Review', ReviewSchema)

