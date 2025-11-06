'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface ReviewCardProps {
  review: {
    _id: string
    userId: {
      _id: string
      username: string
      name: string
      avatarUrl?: string
    }
    rawgId: number
    rating: number
    body: string
    spoiler: boolean
    likesCount: number
    commentsCount: number
    createdAt: string
    gameTitle?: string
    gameCoverImage?: string
  }
  showActions?: boolean
}

interface Comment {
  _id: string
  userId: {
    _id: string
    username: string
    name: string
    avatarUrl?: string
  }
  body: string
  createdAt: string
}

export default function ReviewCard({ review, showActions = false }: ReviewCardProps) {
  const router = useRouter()
  const [liked, setLiked] = useState(false)
  const [likes, setLikes] = useState(review.likesCount)
  const [isOwner, setIsOwner] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState<Comment[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [commentBody, setCommentBody] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)
  const [commentCount, setCommentCount] = useState(review.commentsCount)

  useEffect(() => {
    // Check if current user is the owner
    const token = localStorage.getItem('token')
    if (token && showActions) {
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((user) => {
          const userId = user.id || user._id
          const reviewUserId = typeof review.userId._id === 'string' 
            ? review.userId._id 
            : review.userId._id.toString()
          setIsOwner(userId === reviewUserId)
        })
        .catch(() => setIsOwner(false))
    }
  }, [review.userId._id, showActions])

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this review?')) return

    const token = localStorage.getItem('token')
    if (!token) {
      alert('Please sign in to delete reviews')
      return
    }

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/reviews/${review._id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        router.refresh()
        // Optionally show success message or remove from UI
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete review')
      }
    } catch (error) {
      console.error('Failed to delete review:', error)
      alert('Failed to delete review')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleEdit = () => {
    router.push(`/games/${review.rawgId}/review/edit?id=${review._id}`)
  }

  const handleLike = async () => {
    // TODO: Implement like functionality
    setLiked(!liked)
    setLikes(liked ? likes - 1 : likes + 1)
  }

  const fetchComments = async () => {
    setLoadingComments(true)
    try {
      const response = await fetch(`/api/reviews/${review._id}/comments`)
      if (response.ok) {
        const data = await response.json()
        setComments(data.comments || [])
      }
    } catch (error) {
      console.error('Failed to fetch comments:', error)
    } finally {
      setLoadingComments(false)
    }
  }

  const handleToggleComments = () => {
    if (!showComments && comments.length === 0) {
      fetchComments()
    }
    setShowComments(!showComments)
  }

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const token = localStorage.getItem('token')
    if (!token) {
      alert('Please sign in to comment')
      return
    }

    if (!commentBody.trim()) {
      return
    }

    setSubmittingComment(true)
    try {
      const response = await fetch(`/api/reviews/${review._id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ body: commentBody }),
      })

      if (response.ok) {
        const data = await response.json()
        setComments([...comments, data.comment])
        setCommentBody('')
        setCommentCount(commentCount + 1)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to post comment')
      }
    } catch (error) {
      console.error('Failed to post comment:', error)
      alert('Failed to post comment')
    } finally {
      setSubmittingComment(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return 'just now'
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-card-light dark:bg-card-dark/50 p-4 shadow-lg ring-1 ring-border-light dark:ring-border-dark backdrop-blur-sm">
      {/* User Info */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-gray-300 dark:bg-gray-700 overflow-hidden flex-shrink-0">
          {review.userId.avatarUrl ? (
            <Image
              src={review.userId.avatarUrl}
              alt={review.userId.username}
              width={40}
              height={40}
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/40" />
          )}
        </div>
        <div className="flex flex-col">
          <Link
            href={`/users/${review.userId.username}`}
            className="text-sm font-bold leading-tight text-text-light dark:text-text-dark hover:text-primary dark:hover:text-primary transition-colors cursor-pointer"
          >
            {review.userId.username}
          </Link>
          <p className="text-xs font-normal leading-normal text-text-muted-light dark:text-text-muted-dark">
            reviewed {formatDate(review.createdAt)}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex items-start gap-4">
        {review.gameCoverImage && (
          <div className="flex-shrink-0">
            <Link href={`/games/${review.rawgId}`}>
              <div className="w-32 h-44 bg-center bg-no-repeat aspect-[3/4] bg-cover rounded-lg overflow-hidden">
                <Image
                  src={review.gameCoverImage}
                  alt={review.gameTitle || 'Game cover'}
                  width={128}
                  height={176}
                  className="object-cover w-full h-full"
                />
              </div>
            </Link>
          </div>
        )}
        <div className="flex flex-1 flex-col gap-3">
          <div>
            <Link href={`/games/${review.rawgId}`}>
              <p className="text-lg font-bold leading-tight text-text-light dark:text-text-dark hover:text-primary transition-colors">
                {review.gameTitle || 'Game'}
              </p>
            </Link>
            {/* Star Rating */}
            <div className="flex items-center gap-0.5 mt-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={`material-symbols-outlined ${
                    star <= review.rating ? 'text-primary' : 'text-gray-300 dark:text-gray-600'
                  }`}
                  style={
                    star <= review.rating
                      ? { fontVariationSettings: "'FILL' 1", fontSize: '20px' }
                      : { fontSize: '20px' }
                  }
                >
                  star
                </span>
              ))}
            </div>
          </div>
          {/* Review Text */}
          <p
            className={`text-sm font-normal leading-relaxed ${
              review.spoiler
                ? 'text-gray-400 dark:text-gray-600 italic'
                : 'text-text-muted-light dark:text-text-muted-dark'
            } line-clamp-3`}
          >
            {review.spoiler && <span className="font-semibold">[Spoiler] </span>}
            {review.body}
          </p>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-4">
          <button
            onClick={handleLike}
            className={`flex items-center justify-center gap-2 rounded-full px-3 py-1.5 transition-colors ${
              liked
                ? 'bg-primary/20 text-primary'
                : 'hover:bg-primary/20 text-text-muted-light dark:text-text-muted-dark hover:text-primary'
            }`}
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '20px', fontVariationSettings: liked ? "'FILL' 1" : undefined }}
            >
              favorite
            </span>
            <p className="text-sm font-bold leading-normal">{likes}</p>
          </button>
          <button
            onClick={handleToggleComments}
            className={`flex items-center justify-center gap-2 rounded-full px-3 py-1.5 transition-colors ${
              showComments
                ? 'bg-primary/20 text-primary'
                : 'hover:bg-primary/20 text-text-muted-light dark:text-text-muted-dark hover:text-primary'
            }`}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
              chat_bubble
            </span>
            <p className="text-sm font-bold leading-normal">{commentCount}</p>
          </button>
        </div>
        
        {/* Edit/Delete Actions for Owner */}
        {isOwner && showActions && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleEdit}
              className="flex items-center justify-center gap-1 rounded-full px-3 py-1.5 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800 text-text-muted-light dark:text-text-muted-dark hover:text-primary"
              title="Edit review"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                edit
              </span>
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex items-center justify-center gap-1 rounded-full px-3 py-1.5 transition-colors hover:bg-red-100 dark:hover:bg-red-900/30 text-text-muted-light dark:text-text-muted-dark hover:text-red-600 disabled:opacity-50"
              title="Delete review"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                delete
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="border-t border-border-light dark:border-border-dark pt-4 mt-2">
          {/* Comment Form */}
          <form onSubmit={handleSubmitComment} className="mb-4">
            <div className="flex gap-2">
              <textarea
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Write a comment..."
                rows={2}
                className="flex-1 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-border-light dark:border-border-dark text-text-light dark:text-text-dark placeholder:text-text-muted-light dark:placeholder:text-text-muted-dark focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
              <button
                type="submit"
                disabled={submittingComment || !commentBody.trim()}
                className="px-4 py-2 rounded-lg bg-primary text-white font-medium hover:bg-opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submittingComment ? 'Posting...' : 'Post'}
              </button>
            </div>
          </form>

          {/* Comments List */}
          {loadingComments ? (
            <div className="text-center py-4 text-text-muted-light dark:text-text-muted-dark">
              Loading comments...
            </div>
          ) : comments.length > 0 ? (
            <div className="space-y-3">
              {comments.map((comment) => (
                <div
                  key={comment._id}
                  className="flex gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50"
                >
                  <div className="h-8 w-8 rounded-full bg-gray-300 dark:bg-gray-700 overflow-hidden flex-shrink-0">
                    {comment.userId.avatarUrl ? (
                      <Image
                        src={comment.userId.avatarUrl}
                        alt={comment.userId.username}
                        width={32}
                        height={32}
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/40" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Link
                        href={`/users/${comment.userId.username}`}
                        className="text-sm font-bold text-text-light dark:text-text-dark hover:text-primary transition-colors"
                      >
                        {comment.userId.username}
                      </Link>
                      <span className="text-xs text-text-muted-light dark:text-text-muted-dark">
                        {formatDate(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-text-muted-light dark:text-text-muted-dark whitespace-pre-wrap break-words">
                      {comment.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-text-muted-light dark:text-text-muted-dark">
              No comments yet. Be the first to comment!
            </div>
          )}
        </div>
      )}
    </div>
  )
}

