import mongoose, { Schema, Document } from 'mongoose'

export interface IList extends Document {
  userId: mongoose.Types.ObjectId
  title: string
  description?: string
  items: Array<{
    rawgId: number
    note?: string
    position: number
  }>
  visibility: 'public' | 'private' | 'unlisted'
  coverImageUrl?: string
  createdAt: Date
  updatedAt: Date
}

const ListSchema = new Schema<IList>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 100,
    },
    description: {
      type: String,
      maxlength: 500,
    },
    items: [
      {
        rawgId: { type: Number, required: true },
        note: String,
        position: { type: Number, required: true },
      },
    ],
    visibility: {
      type: String,
      enum: ['public', 'private', 'unlisted'],
      default: 'public',
    },
    coverImageUrl: String,
  },
  {
    timestamps: true,
  }
)

ListSchema.index({ userId: 1, createdAt: -1 })
ListSchema.index({ visibility: 1, createdAt: -1 })

export default mongoose.models.List || mongoose.model<IList>('List', ListSchema)

