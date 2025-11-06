import mongoose, { Schema, Document } from 'mongoose'

export type ActivityType = 'review' | 'status' | 'list' | 'follow'

export interface IActivity extends Document {
  userId: mongoose.Types.ObjectId
  type: ActivityType
  payload: {
    gameId?: number
    reviewId?: mongoose.Types.ObjectId
    listId?: mongoose.Types.ObjectId
    targetUserId?: mongoose.Types.ObjectId
    status?: string
    title?: string
  }
  createdAt: Date
}

const ActivitySchema = new Schema<IActivity>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['review', 'status', 'list', 'follow'],
      required: true,
    },
    payload: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
)

ActivitySchema.index({ userId: 1, createdAt: -1 })
ActivitySchema.index({ createdAt: -1 })

export default mongoose.models.Activity || mongoose.model<IActivity>('Activity', ActivitySchema)

