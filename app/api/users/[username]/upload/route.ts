import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/middleware'
import connectDB from '@/lib/mongodb'
import User from '@/models/User'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const auth = await authenticateRequest(request)
    if ('error' in auth) {
      return auth.error
    }

    await connectDB()
    const resolvedParams = await params
    const { username } = resolvedParams

    // Find user
    const user = await User.findOne({ username })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if user owns this profile
    if (String(user._id) !== String(auth.user.userId)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    let formData
    try {
      formData = await request.formData()
    } catch (error: any) {
      console.error('Failed to parse form data:', error)
      return NextResponse.json({ error: 'Failed to parse form data' }, { status: 400 })
    }

    const fileEntry = formData.get('file')
    const type = formData.get('type') as string // 'avatar' or 'cover'
    
    console.log('Upload request:', { 
      hasFile: !!fileEntry, 
      type,
      fileEntryType: typeof fileEntry,
      isFile: fileEntry instanceof File,
      isBlob: fileEntry instanceof Blob
    })

    if (!fileEntry) {
      console.error('No file provided')
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Handle both File and Blob objects (Next.js might return Blob)
    let file: File | Blob
    if (fileEntry instanceof File) {
      file = fileEntry
    } else if (fileEntry instanceof Blob) {
      // Convert Blob to File-like object
      file = fileEntry
    } else {
      console.error('Invalid file type:', typeof fileEntry, fileEntry)
      return NextResponse.json({ error: 'Invalid file format' }, { status: 400 })
    }

    if (!type || (type !== 'avatar' && type !== 'cover')) {
      console.error('Invalid type:', type)
      return NextResponse.json({ error: 'Invalid type. Must be "avatar" or "cover"' }, { status: 400 })
    }

    // Get file type and size
    const fileType = file.type || 'application/octet-stream'
    const fileSize = file.size

    console.log('File details:', { fileType, fileSize, fileName: file instanceof File ? file.name : 'blob' })

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
    if (!validTypes.includes(fileType)) {
      return NextResponse.json({ error: 'Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.' }, { status: 400 })
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (fileSize > maxSize) {
      return NextResponse.json({ error: 'File size too large. Maximum size is 5MB.' }, { status: 400 })
    }

    // Convert file to base64
    let bytes: ArrayBuffer
    try {
      bytes = await file.arrayBuffer()
    } catch (error: any) {
      console.error('Failed to read file:', error)
      return NextResponse.json({ error: 'Failed to read file data' }, { status: 500 })
    }
    
    const buffer = Buffer.from(bytes)
    const base64 = buffer.toString('base64')
    
    // Validate base64 encoding
    if (!base64 || base64.length === 0) {
      console.error('Base64 encoding failed - empty result')
      return NextResponse.json({ error: 'Failed to encode image' }, { status: 500 })
    }
    
    // Ensure file type is valid for data URL
    const mimeType = fileType || 'image/png'
    const dataUrl = `data:${mimeType};base64,${base64}`
    
    // Validate data URL format
    if (!dataUrl.startsWith('data:image/')) {
      console.error('Invalid data URL format:', dataUrl.substring(0, 50))
      return NextResponse.json({ error: 'Invalid image format' }, { status: 400 })
    }
    
    console.log('File converted to base64:')
    console.log('- Data URL length:', dataUrl.length)
    console.log('- Data URL preview:', dataUrl.substring(0, 60) + '...')
    console.log('- Type:', type)
    console.log('- MIME type:', mimeType)

    // Update user - only update the specific field
    // Use markModified to ensure Mongoose saves the field
    if (type === 'avatar') {
      user.avatarUrl = dataUrl
      user.markModified('avatarUrl')
      console.log('Before save - Setting avatarUrl, coverImageUrl remains:', user.coverImageUrl ? 'set' : 'not set')
    } else if (type === 'cover') {
      user.coverImageUrl = dataUrl
      user.markModified('coverImageUrl')
      console.log('Before save - Setting coverImageUrl, avatarUrl remains:', user.avatarUrl ? 'set' : 'not set')
    }

    // Log the user object before save
    console.log('User object before save:')
    console.log('- avatarUrl:', user.avatarUrl ? `set (length: ${user.avatarUrl.length})` : 'not set')
    console.log('- coverImageUrl:', user.coverImageUrl ? `set (length: ${user.coverImageUrl.length})` : 'not set')
    console.log('- User ID:', user._id.toString())

    try {
      // Use updateOne for more reliable updates
      const updateField = type === 'avatar' ? { avatarUrl: dataUrl } : { coverImageUrl: dataUrl }
      const updateResult = await User.updateOne(
        { _id: user._id },
        { $set: updateField }
      )
      
      console.log('Update result:', {
        matched: updateResult.matchedCount,
        modified: updateResult.modifiedCount,
        acknowledged: updateResult.acknowledged
      })
      
      if (updateResult.matchedCount === 0) {
        throw new Error('User not found for update')
      }
      
      // Also save the user object to ensure consistency
      await user.save()
      console.log('User saved successfully')
    } catch (saveError: any) {
      console.error('Failed to save user:', saveError)
      console.error('Save error details:', {
        message: saveError.message,
        name: saveError.name,
        stack: saveError.stack
      })
      // Check if it's a size issue
      if (saveError.message?.includes('size') || saveError.message?.includes('too large')) {
        return NextResponse.json({ 
          error: 'Image file is too large. Please use a smaller image (max 2MB recommended).' 
        }, { status: 400 })
      }
      throw saveError
    }
    
    // Verify after save - reload the user to ensure we have the latest data
    const savedUser = await User.findById(user._id)
    if (!savedUser) {
      console.error('User not found after save!')
      return NextResponse.json({ 
        error: 'Failed to verify saved image' 
      }, { status: 500 })
    }
    
    const savedAvatarUrl = savedUser.avatarUrl || null
    const savedCoverUrl = savedUser.coverImageUrl || null
    
    console.log('After save verification (reloaded from DB):')
    console.log('- avatarUrl:', savedAvatarUrl ? `set (length: ${savedAvatarUrl.length})` : 'not set')
    console.log('- coverImageUrl:', savedCoverUrl ? `set (length: ${savedCoverUrl.length})` : 'not set')
    
    // Use the reloaded value or fallback to the user object
    let returnedUrl: string | null = null
    if (type === 'avatar') {
      returnedUrl = savedAvatarUrl || user.avatarUrl || null
    } else if (type === 'cover') {
      returnedUrl = savedCoverUrl || user.coverImageUrl || null
    }
    
    console.log('Final returned URL:', returnedUrl ? `set (length: ${returnedUrl.length})` : 'null')
    
    if (!returnedUrl) {
      console.error('Saved URL is missing after save!')
      console.error('Debug info:', {
        type,
        userAvatarUrl: user.avatarUrl ? `set (${user.avatarUrl.length} chars)` : 'not set',
        userCoverUrl: user.coverImageUrl ? `set (${user.coverImageUrl.length} chars)` : 'not set',
        savedAvatarUrl: savedAvatarUrl ? `set (${savedAvatarUrl.length} chars)` : 'not set',
        savedCoverUrl: savedCoverUrl ? `set (${savedCoverUrl.length} chars)` : 'not set',
      })
      return NextResponse.json({ 
        error: 'Image was saved but URL is missing. Please try again.' 
      }, { status: 500 })
    }

    return NextResponse.json({
      message: 'Image uploaded successfully',
      url: returnedUrl,
      type,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to upload image' },
      { status: 500 }
    )
  }
}

