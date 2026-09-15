import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { postApi } from '../api/client'
import ParticleBackground from '../components/ParticleBackground'
import CreatePost from '../components/CreatePost'
import PostCard from '../components/PostCard'

interface Post {
    _id: string
    author: { _id: string; firstName: string; lastName: string; avatar?: string }
    content: string
    media: any[]
    likes: string[]
    comments: any[]
    createdAt: string
}

export default function FeedPage() {
    const { user, loading: authLoading } = useAuth()
    const [posts, setPosts] = useState<Post[]>([])
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const sentinelRef = useRef<HTMLDivElement>(null)
    const observerRef = useRef<IntersectionObserver | null>(null)

    const token = localStorage.getItem('fc_token') || ''
    const userId = user?.id || ''

    const fetchPosts = useCallback(async (pageNum: number) => {
        if (loading) return
        try {
            setLoading(true)
            const res = await postApi.getAllPosts()
            const envelope = res.data?.data || res.data
            // Backend returns { posts: [...], pagination: {} }
            const newPosts: Post[] = Array.isArray(envelope)
                ? envelope
                : (Array.isArray(envelope?.posts) ? envelope.posts : [])
            const pagination = envelope?.pagination

            if (pageNum === 1) {
                setPosts(newPosts)
            } else {
                setPosts(prev => {
                    const ids = new Set(prev.map(p => p._id))
                    return [...prev, ...newPosts.filter(p => !ids.has(p._id))]
                })
            }
            setHasMore(pagination?.hasMore ?? false)
            setError('')
        } catch {
            setError('Failed to load posts. Make sure the backend is running.')
        } finally {
            setLoading(false)
        }
    }, [loading])

    useEffect(() => {
        if (!authLoading && user) fetchPosts(1)
    }, [authLoading, user?.id])

    // Infinite scroll
    useEffect(() => {
        const obs = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore && !loading) {
                setPage(p => { fetchPosts(p + 1); return p + 1 })
            }
        }, { threshold: 0.1 })
        if (sentinelRef.current) obs.observe(sentinelRef.current)
        observerRef.current = obs
        return () => obs.disconnect()
    }, [hasMore, loading])

    const handlePostCreated = (newPost: Post) => setPosts(prev => [newPost, ...prev])

    const handleLike = async (postId: string) => {
        await postApi.likePost(postId)
        setPosts(prev => prev.map(p => {
            if (p._id !== postId) return p
            const liked = p.likes.includes(userId)
            return { ...p, likes: liked ? p.likes.filter(id => id !== userId) : [...p.likes, userId] }
        }))
    }

    const handleDelete = async (postId: string) => {
        if (!window.confirm('Delete this post?')) return
        try {
            await postApi.deletePost(postId)
            setPosts(prev => prev.filter(p => p._id !== postId))
        } catch {
            setError('Failed to delete post')
        }
    }

    if (authLoading) return (
        <div className="loading-wrap" style={{ height: '100vh' }}>
            <div className="spinner" /><span>Loading FilmCraft…</span>
        </div>
    )

    return (
        <div style={{ position: 'relative', minHeight: '100vh' }}>
            <ParticleBackground />
            <div className="view-enter" style={{ position: 'relative', zIndex: 10 }}>
                <div style={{ maxWidth: 640, margin: '0 auto', padding: '0 0 40px' }}>

                    {/* ── Composer ── */}
                    <CreatePost onPostCreated={handlePostCreated} />

                    {/* ── Error ── */}
                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                className="error-msg"
                                style={{ marginBottom: 20 }}
                            >
                                {error}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* ── Posts ── */}
                    <AnimatePresence mode="popLayout">
                        {posts.length === 0 && !loading ? (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="empty-state"
                            >
                                <h3>🎬 No posts yet</h3>
                                <p>Be the first filmmaker to share something!</p>
                            </motion.div>
                        ) : (
                            posts.map(post => (
                                <PostCard
                                    key={post._id}
                                    post={post}
                                    currentUserId={userId}
                                    onLike={handleLike}
                                    onDelete={handleDelete}
                                />
                            ))
                        )}
                    </AnimatePresence>

                    {/* ── Skeletons while loading ── */}
                    {loading && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
                            {[1, 2, 3].map(i => (
                                <div key={i} className="skeleton" style={{ height: 220, borderRadius: 16 }} />
                            ))}
                        </div>
                    )}

                    {/* ── Infinite scroll sentinel ── */}
                    <div ref={sentinelRef} style={{ height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 24 }}>
                        {!hasMore && posts.length > 0 && (
                            <p style={{ color: 'var(--color-muted)', fontSize: 13 }}>— You're all caught up —</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}
