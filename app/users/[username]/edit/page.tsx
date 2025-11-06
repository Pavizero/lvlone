'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Header from '@/components/Header'
import Image from 'next/image'

export default function EditProfilePage() {
  const router = useRouter()
  const params = useParams()
  const username = params.username as string
  
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [uploading, setUploading] = useState({ avatar: false, cover: false })
  const [isUploading, setIsUploading] = useState(false) // Track if upload is in progress
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    bio: '',
    avatarUrl: '',
    coverImageUrl: '',
  })

  useEffect(() => {
    // Don't refetch if upload is in progress
    if (isUploading) {
      console.log('Skipping fetchUser - upload in progress')
      return
    }

    const fetchUser = async () => {
      const token = localStorage.getItem('token')
      if (!token) {
        router.push('/auth/login')
        return
      }

      try {
        const response = await fetch('/api/auth/me', {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Cache-Control': 'no-cache'
          },
          cache: 'no-store'
        })
        
        if (!response.ok) {
          router.push('/auth/login')
          return
        }

        const data = await response.json()
        
        // Check if user owns this profile (compare both username and ID for safety)
        if (data.username !== username) {
          router.push(`/users/${username}`)
          return
        }

        setFormData((prevFormData) => {
          // Only update if we're not in the middle of an upload
          if (isUploading) {
            console.log('Skipping formData update - upload in progress')
            return prevFormData
          }
          return {
            name: String(data.name || ''),
            username: String(data.username || ''),
            email: String(data.email || ''),
            bio: String(data.bio || ''),
            avatarUrl: String(data.avatarUrl || prevFormData.avatarUrl || ''),
            coverImageUrl: String(data.coverImageUrl || prevFormData.coverImageUrl || ''),
          }
        })
      } catch (error) {
        console.error('Failed to fetch user:', error)
        router.push('/auth/login')
      } finally {
        setLoading(false)
      }
    }

    fetchUser()
  }, [username, router, isUploading])

  const handleImageUpload = async (file: File, type: 'avatar' | 'cover') => {
    const token = localStorage.getItem('token')
    if (!token) {
      setError('Please sign in to upload images')
      return
    }

    // Validate file before upload
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
    if (!validTypes.includes(file.type)) {
      setError('Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.')
      return
    }

    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      setError('File size too large. Maximum size is 5MB.')
      return
    }

    // Use functional update to ensure we have latest state
    setIsUploading(true)
    setUploading((prev) => ({ ...prev, [type]: true }))
    setError('')
    setSuccess('')

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('type', type)

      console.log('Uploading file:', { type, fileName: file.name, fileType: file.type, fileSize: file.size })

      const response = await fetch(`/api/users/${username}/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          // Don't set Content-Type - browser will set it with boundary for FormData
        },
        body: formData,
      })

      console.log('Upload response status:', response.status, response.statusText)

      let data
      try {
        const text = await response.text()
        console.log('Upload response text:', text.substring(0, 200))
        data = JSON.parse(text)
      } catch (parseError) {
        console.error('Failed to parse response:', parseError)
        throw new Error('Failed to parse server response. Please try again.')
      }

      if (!response.ok) {
        const errorMessage = typeof data.error === 'string' 
          ? data.error 
          : data.error?.message || 'Failed to upload image'
        console.error('Upload failed:', errorMessage, data)
        throw new Error(errorMessage)
      }

      console.log('Upload successful:', { 
        type, 
        urlLength: data.url?.length,
        urlPreview: data.url?.substring(0, 50) + '...',
        hasUrl: !!data.url
      })

      // Verify the URL is present
      if (!data.url) {
        throw new Error('Server did not return image URL')
      }

      // Update form data immediately with the returned URL
      setFormData((prevFormData) => {
        const updated = {
          ...prevFormData,
          ...(type === 'avatar' ? { avatarUrl: data.url } : { coverImageUrl: data.url })
        }
        console.log('Updated formData with uploaded URL:', {
          type,
          urlLength: data.url.length,
          hasAvatar: !!updated.avatarUrl,
          hasCover: !!updated.coverImageUrl
        })
        return updated
      })

      // Wait a bit before refetching to ensure DB commit
      await new Promise(resolve => setTimeout(resolve, 500))

      // Refetch user data to ensure we have both images (with cache busting)
      try {
        const userResponse = await fetch('/api/auth/me', {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          },
          cache: 'no-store'
        })
        if (userResponse.ok) {
          const userData = await userResponse.json()
          console.log('Refetched user data:', {
            hasAvatar: !!userData.avatarUrl,
            hasCover: !!userData.coverImageUrl,
            avatarLength: userData.avatarUrl?.length || 0,
            coverLength: userData.coverImageUrl?.length || 0
          })
          
          // Only update if we got valid data with the uploaded image
          if (userData.avatarUrl || userData.coverImageUrl) {
            setFormData((prevFormData) => {
              const updated = {
                name: String(userData.name || prevFormData.name || ''),
                username: String(userData.username || prevFormData.username || ''),
                email: String(userData.email || prevFormData.email || ''),
                bio: String(userData.bio || prevFormData.bio || ''),
                avatarUrl: String(userData.avatarUrl || prevFormData.avatarUrl || ''),
                coverImageUrl: String(userData.coverImageUrl || prevFormData.coverImageUrl || ''),
              }
              console.log('Final formData after refetch:', {
                hasAvatar: !!updated.avatarUrl,
                hasCover: !!updated.coverImageUrl,
                avatarLength: updated.avatarUrl.length,
                coverLength: updated.coverImageUrl.length
              })
              return updated
            })
          } else {
            console.warn('Refetch returned empty image URLs, keeping uploaded URL')
          }
        }
      } catch (refetchError) {
        console.error('Failed to refetch user data:', refetchError)
        // The URL is already set above, so we can continue
      }
      
      // Show success message
      setSuccess(`${type === 'avatar' ? 'Profile picture' : 'Cover image'} uploaded successfully!`)
      setError('')
      
      // Refresh the page data after a short delay to show the new image
      setTimeout(() => {
        router.refresh()
      }, 1000)
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000)
    } catch (err: any) {
      console.error('Upload error:', err)
      const errorMessage = err.message || 'Failed to upload image. Please try again.'
      setError(errorMessage)
      setSuccess('')
      
      // Show error alert for visibility
      alert(`Upload failed: ${errorMessage}`)
    } finally {
      // Use functional update to ensure we have latest state
      setUploading((prev) => ({ ...prev, [type]: false }))
      // Wait a bit before allowing refetch to prevent race conditions
      setTimeout(() => setIsUploading(false), 1000)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'cover') => {
    const file = e.target.files?.[0]
    if (!file) {
      console.log('No file selected')
      return
    }

    console.log('File selected for upload:', { type, fileName: file.name, fileType: file.type, fileSize: file.size })
    handleImageUpload(file, type)
    
    // Reset the input so the same file can be selected again
    e.target.value = ''
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSaving(true)

    const token = localStorage.getItem('token')
    if (!token) {
      setError('Please sign in to edit your profile')
      setSaving(false)
      return
    }

    try {
      // Only send fields that have changed, and preserve image URLs
      // Don't send empty strings for image URLs - let the server preserve existing values
      const updateData = {
        name: formData.name,
        username: formData.username,
        email: formData.email,
        bio: formData.bio,
        // Only include image URLs if they have actual values (not empty strings)
        ...(formData.avatarUrl && formData.avatarUrl.trim() ? { avatarUrl: formData.avatarUrl } : {}),
        ...(formData.coverImageUrl && formData.coverImageUrl.trim() ? { coverImageUrl: formData.coverImageUrl } : {}),
      }

      console.log('Submitting profile update:', {
        hasAvatar: !!updateData.avatarUrl,
        hasCover: !!updateData.coverImageUrl,
        avatarLength: updateData.avatarUrl?.length || 0,
        coverLength: updateData.coverImageUrl?.length || 0
      })

      const response = await fetch(`/api/users/${username}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      })

      const data = await response.json()

      if (!response.ok) {
        const errorMessage = typeof data.error === 'string' 
          ? data.error 
          : Array.isArray(data.error) 
            ? data.error.join(', ') 
            : 'Failed to update profile'
        throw new Error(errorMessage)
      }

      // Redirect to new username if it changed, otherwise stay on current username
      const newUsername = data.user?.username || formData.username
      router.push(`/users/${newUsername}`)
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
        <div className="layout-container flex h-full grow flex-col">
          <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
            <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
              <Header />
              <main className="flex flex-col gap-8 mt-8 px-4">
                <div className="text-center py-12">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                </div>
              </main>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-auto min-h-screen w-full flex-col group/design-root overflow-x-hidden bg-background-light dark:bg-background-dark">
      <div className="layout-container flex h-full grow flex-col">
        <div className="flex flex-1 justify-center py-5 sm:px-4 md:px-10 lg:px-20 xl:px-40">
          <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <Header />

            <main className="flex flex-col gap-8 mt-8 px-4">
              <div className="w-full bg-card-light dark:bg-card-dark rounded-xl shadow-sm border border-border-light dark:border-border-dark p-6">
                <h1 className="text-3xl font-bold mb-6 text-text-light dark:text-text-dark">Edit Profile</h1>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  {/* Cover Image */}
                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Cover Image
                    </label>
                    <div className="relative w-full h-48 rounded-lg overflow-hidden border border-border-light dark:border-border-dark bg-gray-100 dark:bg-gray-800">
                      {formData.coverImageUrl ? (
                        <Image
                          src={formData.coverImageUrl}
                          alt="Cover"
                          fill
                          className="object-cover"
                          unoptimized={formData.coverImageUrl.startsWith('data:')}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-gray-400">No cover image</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2">
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                        onChange={(e) => handleFileChange(e, 'cover')}
                        className="hidden"
                        id="cover-upload"
                        disabled={uploading.cover}
                      />
                      <label
                        htmlFor="cover-upload"
                        className="inline-block px-4 py-2 rounded-lg bg-primary/10 dark:bg-primary/20 text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {uploading.cover ? 'Uploading...' : 'Upload Cover Image'}
                      </label>
                    </div>
                    <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-1">
                      Max size: 5MB. Formats: JPEG, PNG, WebP, GIF
                    </p>
                  </div>

                  {/* Cover Image URL (fallback) */}
                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Cover Image URL (Alternative)
                    </label>
                    <input
                      type="url"
                      value={formData.coverImageUrl || ''}
                      onChange={(e) => setFormData({ ...formData, coverImageUrl: e.target.value })}
                      className="w-full h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                      placeholder="https://example.com/cover.jpg"
                    />
                    <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-1">
                      Or enter a cover image URL directly
                    </p>
                  </div>

                  {/* Avatar Image */}
                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Profile Picture
                    </label>
                    <div className="flex items-center gap-4">
                      <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-border-light dark:border-border-dark bg-gray-100 dark:bg-gray-800 flex-shrink-0">
                        {formData.avatarUrl ? (
                          <Image
                            src={formData.avatarUrl}
                            alt="Avatar"
                            fill
                            className="object-cover"
                            unoptimized={formData.avatarUrl.startsWith('data:')}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-gray-400 text-sm">No avatar</span>
                          </div>
                        )}
                      </div>
                      <div>
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                          onChange={(e) => handleFileChange(e, 'avatar')}
                          className="hidden"
                          id="avatar-upload"
                          disabled={uploading.avatar}
                        />
                        <label
                          htmlFor="avatar-upload"
                          className="inline-block px-4 py-2 rounded-lg bg-primary/10 dark:bg-primary/20 text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {uploading.avatar ? 'Uploading...' : 'Upload Avatar'}
                        </label>
                        <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-1">
                          Max size: 5MB. Formats: JPEG, PNG, WebP, GIF
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Avatar URL (fallback) */}
                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Avatar URL (Alternative)
                    </label>
                    <input
                      type="url"
                      value={formData.avatarUrl || ''}
                      onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                      className="w-full h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                      placeholder="https://example.com/avatar.jpg"
                    />
                    <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-1">
                      Or enter an image URL directly
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Name
                    </label>
                    <input
                      type="text"
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Username
                    </label>
                    <input
                      type="text"
                      value={formData.username || ''}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      className="w-full h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                      required
                      minLength={3}
                      maxLength={30}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Email
                    </label>
                    <input
                      type="email"
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Bio
                    </label>
                    <textarea
                      value={formData.bio || ''}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      className="w-full px-4 py-3 rounded-lg bg-white dark:bg-card-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary resize-none"
                      rows={4}
                      maxLength={500}
                    />
                    <p className="text-xs text-text-muted-light dark:text-text-muted-dark mt-1">
                      {(formData.bio || '').length}/500 characters
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark">
                      Avatar URL
                    </label>
                    <input
                      type="url"
                      value={formData.avatarUrl}
                      onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                      className="w-full h-12 px-4 rounded-lg bg-white dark:bg-card-dark border border-border-light dark:border-border-dark text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                      placeholder="https://example.com/avatar.jpg"
                    />
                  </div>

                  {error && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                      <p className="text-red-600 dark:text-red-400 text-sm font-medium">{error}</p>
                    </div>
                  )}
                  {success && (
                    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                      <p className="text-green-600 dark:text-green-400 text-sm font-medium">{success}</p>
                    </div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex-1 h-12 rounded-lg bg-primary text-white font-bold hover:bg-opacity-90 transition-colors disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push(`/users/${username}`)}
                      className="px-6 h-12 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}

