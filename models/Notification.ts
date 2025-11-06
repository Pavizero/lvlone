import mongoose, { Schema, Document } from 'mongoose'

export type NotificationType = 
  | 'review_like'
  | 'review_comment'
  | 'follow'
  | 'comment_reply'
  | 'list_like'
  | 'new_follower'

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId
  type: NotificationType
  payload: {
    actorId?: mongoose.Types.ObjectId
    reviewId?: mongoose.Types.ObjectId
    commentId?: mongoose.Types.ObjectId
    listId?: mongoose.Types.ObjectId
    gameId?: number
    message?: string
  }
  read: boolean
  createdAt: Date
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['review_like', 'review_comment', 'follow', 'comment_reply', 'list_like', 'new_follower'],
      required: true,
    },
    payload: {
      type: Schema.Types.Mixed,
      required: true,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
)

NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 })
NotificationSchema.index({ userId: 1, createdAt: -1 })

export default mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema)

