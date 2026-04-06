import { useState, useEffect, useRef } from 'react'
import { postApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

interface Post {
    _id: string
    content: string
    media?: { url: string; type: 'image' | 'video' | 'reel' }[]
    author: { _id: string; firstName: string; lastName: string; avatar?: string; roles?: string[] }
    likes: string[]
    comments: { _id: string; author: { _id: string; firstName: string; lastName: string }; content: string; createdAt: string }[]
    createdAt: string
}

const Avatar = ({ name, avatar, size = 'md' }: { name: string; avatar?: string; size?: string }) => (
    avatar
        ? <img src={avatar} className={`avatar avatar-${size}`} alt={name} style={{ objectFit: 'cover' }} />
        : <div className={`avatar avatar-${size}`}>{name?.charAt(0)?.toUpperCase() || '?'}</div>
)

export default function FeedPage() {
    const { user, loading: authLoading } = useAuth()
    const [posts, setPosts] = useState<Post[]>([])
    const [loading, setLoading] = useState(true)
    const [content, setContent] = useState('')
    const [mediaPreview, setMediaPreview] = useState<string | null>(null)
    const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null)
    const [posting, setPosting] = useState(false)
    const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({})
    const [commentText, setCommentText] = useState<Record<string, string>>({})
    const imageRef = useRef<HTMLInputElement>(null)
    const videoRef = useRef<HTMLInputElement>(null)

    const fetchPosts = async () => {
        try {
            const res = await postApi.getAllPosts()
            // Handle different response structures
            let data = res.data?.data || res.data || []
            
            // If data is an object with a data property, extract it
            if (!Array.isArray(data) && typeof data === 'object' && 'data' in data) {
                data = data.data || []
            }
            
            // Ensure we have an array
            if (!Array.isArray(data)) {
                data = []
            }
            
            setPosts(data)
        } catch (err: any) {
            console.error('Fetch posts error:', err)
            // Silently fail on first load - don't show error, just show empty state
            setPosts([])
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (!authLoading) {
            fetchPosts()
        }
    }, [authLoading])

    const handleMediaSelect = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
        const file = e.target.files?.[0]
        if (!file) return

        // Check file size — 10MB limit (base64 expansion ~1.37x, stays under 20MB server limit)
        const maxSizeMB = 10
        if (file.size > maxSizeMB * 1024 * 1024) {
            alert(`File too large. Maximum size is ${maxSizeMB}MB.`)
            e.target.value = ''
            return
        }

        const reader = new FileReader()
        reader.onload = () => {
            setMediaPreview(reader.result as string)
            setMediaType(type)
        }
        reader.readAsDataURL(file)
        e.target.value = ''
    }

    const clearMedia = () => {
        setMediaPreview(null)
        setMediaType(null)
    }

    const handlePost = async () => {
        if (!content.trim() && !mediaPreview) return
        setPosting(true)
        try {
            // Send in the format the backend expects: flat mediaUrl/mediaType
            // The backend PostController converts these to the media[] array format
            await postApi.createPost({
                content,
                mediaUrl: mediaPreview || undefined,
                mediaType: mediaType || undefined,
            } as any)
            setContent('')
            clearMedia()
            await fetchPosts()
        } catch {
            console.error('Failed to create post')
        } finally {
            setPosting(false)
        }
    }

    const handleLike = async (id: string) => {
        try {
            await postApi.likePost(id)
            setPosts(ps => ps.map(p =>
                p._id === id
                    ? { ...p, likes: p.likes.includes(user!.id) ? p.likes.filter(l => l !== user!.id) : [...p.likes, user!.id] }
                    : p
            ))
        } catch { }
    }

    const handleComment = async (postId: string) => {
        const text = commentText[postId]?.trim()
        if (!text) return
        try {
            await postApi.addComment(postId, text)
            setCommentText(c => ({ ...c, [postId]: '' }))
            await fetchPosts()
        } catch { }
    }

    const timeAgo = (d: string) => {
        const diff = Date.now() - new Date(d).getTime()
        const mins = Math.floor(diff / 60000)
        if (mins < 1) return 'just now'
        if (mins < 60) return `${mins}m ago`
        const hrs = Math.floor(mins / 60)
        if (hrs < 24) return `${hrs}h ago`
        return `${Math.floor(hrs / 24)}d ago`
    }

    return (
        <div>
            <div className="page-header">
                <h1>Your Feed</h1>
                <p>See what filmmakers are sharing</p>
            </div>

            {/* Composer */}
            <div className="post-composer">
                <div className="post-composer-row">
                    <Avatar name={user?.firstName || '?'} avatar={user?.avatar} size="md" />
                    <textarea
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        placeholder={`What's on your mind, ${user?.firstName}?`}
                        rows={3}
                        style={{ flex: 1, resize: 'none' }}
                    />
                </div>

                {/* Media Preview */}
                {mediaPreview && (
                    <div className="media-preview-wrap">
                        {mediaType === 'image'
                            ? <img src={mediaPreview} alt="preview" className="media-preview-img" />
                            : <video src={mediaPreview} controls className="media-preview-img" />
                        }
                        <button className="media-preview-remove" onClick={clearMedia} title="Remove">✕</button>
                    </div>
                )}

                <div className="post-composer-actions">
                    <div style={{ display: 'flex', gap: 8 }}>
                        <input ref={imageRef} type="file" accept="image/*" style={{ display: 'none' }}
                            onChange={e => handleMediaSelect(e, 'image')} />
                        <input ref={videoRef} type="file" accept="video/*" style={{ display: 'none' }}
                            onChange={e => handleMediaSelect(e, 'video')} />
                        <button className="media-attach-btn" onClick={() => imageRef.current?.click()} title="Attach image">
                            📷 Photo
                        </button>
                        <button className="media-attach-btn" onClick={() => videoRef.current?.click()} title="Attach video">
                            🎬 Video
                        </button>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={handlePost}
                        disabled={posting || (!content.trim() && !mediaPreview)}>
                        {posting ? 'Posting…' : '✦ Post'}
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="loading-wrap"><div className="spinner" /> Loading feed…</div>
            ) : posts.length === 0 ? (
                <div className="empty-state">
                    <h3>No posts yet</h3>
                    <p>Be the first to share something with the FilmCraft community!</p>
                </div>
            ) : (
                posts.map(post => (
                    <div key={post._id} className="post-card">
                        <div className="post-header">
                            <Avatar name={post.author?.firstName || '?'} avatar={post.author?.avatar} size="md" />
                            <div className="post-author-info">
                                <h4>{post.author?.firstName} {post.author?.lastName}</h4>
                                <p>{post.author?.roles?.[0] || 'Filmmaker'} · {timeAgo(post.createdAt)}</p>
                            </div>
                        </div>
                        {post.content && <div className="post-content">{post.content}</div>}

                        {/* Media — read from DB media[] array */}
                        {post.media && post.media.length > 0 && (
                            <div className="post-media">
                                {(post.media[0].type === 'video' || post.media[0].type === 'reel')
                                    ? <video src={post.media[0].url} controls className="post-media-file" />
                                    : <img src={post.media[0].url} alt="post media" className="post-media-file" />
                                }
                            </div>
                        )}

                        <div className="post-actions">
                            <button
                                className={`post-action-btn ${post.likes.includes(user?.id || '') ? 'liked' : ''}`}
                                onClick={() => handleLike(post._id)}
                            >
                                ❤️ {post.likes.length} {post.likes.length === 1 ? 'Like' : 'Likes'}
                            </button>
                            <button className="post-action-btn"
                                onClick={() => setExpandedComments(c => ({ ...c, [post._id]: !c[post._id] }))}>
                                💬 {post.comments.length} {post.comments.length === 1 ? 'Comment' : 'Comments'}
                            </button>
                            <button className="post-action-btn">↗ Share</button>
                        </div>

                        {/* Comments section */}
                        {expandedComments[post._id] && (
                            <div className="comments-section">
                                {(post.comments || []).map(c => (
                                    <div key={c._id} className="comment-item">
                                        <div className="avatar avatar-sm">{c.author?.firstName?.[0] || '?'}</div>
                                        <div>
                                            <span className="comment-author">{c.author?.firstName} {c.author?.lastName}</span>
                                            <span className="comment-text"> {c.content}</span>
                                        </div>
                                    </div>
                                ))}
                                <div className="comment-input-row">
                                    <div className="avatar avatar-sm">{user?.firstName?.[0] || '?'}</div>
                                    <input
                                        placeholder="Write a comment…"
                                        value={commentText[post._id] || ''}
                                        onChange={e => setCommentText(c => ({ ...c, [post._id]: e.target.value }))}
                                        onKeyDown={e => e.key === 'Enter' && handleComment(post._id)}
                                    />
                                    <button className="btn btn-primary btn-sm"
                                        onClick={() => handleComment(post._id)}
                                        disabled={!commentText[post._id]?.trim()}>
                                        Post
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ))
            )}
        </div>
    )
}
