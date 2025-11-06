import mongoose, { Schema, Document } from 'mongoose'

export interface IFollow extends Document {
  followerId: mongoose.Types.ObjectId
  followingId: mongoose.Types.ObjectId
  createdAt: Date
}

const FollowSchema = new Schema<IFollow>(
  {
    followerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    followingId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
)

// Compound unique index to prevent duplicate follows
FollowSchema.index({ followerId: 1, followingId: 1 }, { unique: true })
FollowSchema.index({ followerId: 1, createdAt: -1 })
FollowSchema.index({ followingId: 1, createdAt: -1 })

export default mongoose.models.Follow || mongoose.model<IFollow>('Follow', FollowSchema)


