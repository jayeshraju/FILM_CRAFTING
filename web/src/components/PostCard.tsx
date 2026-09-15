/**
 * PostCard Component
 * Cinematic 3D card with tilt effect, film-strip media, and smooth animations.
 * Uses project design tokens — NO Tailwind classes.
 */

import React, { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import { postApi } from '../api/client'

interface Media {
    gridfsId: string
    thumbnailGridfsId?: string
    type: 'image'
    mimetype: string
    compressionLabel?: string
    compressionRatio?: number
    originalSize?: number
    compressedSize?: number
    width?: number
    height?: number

    originalName: string
    uploadedAt: string
}

interface Comment {
    _id: string
    author: { _id: string; firstName: string; lastName: string }
    content: string
    createdAt: string
}

interface Post {
    _id: string
    author: {
        _id: string
        firstName: string
        lastName: string
        avatar?: string
    }
    content: string
    media: Media[]
    likes: string[]
    comments: Comment[]
    createdAt: string
}

interface PostCardProps {
    post: Post
    currentUserId: string
    onLike: (postId: string) => Promise<void>
    onDelete: (postId: string) => Promise<void>
}

// Consistent color from name — maps to design tokens
const AVATAR_GRADIENTS = [
    'linear-gradient(135deg, #C9A84C, #F0CC6E)',
    'linear-gradient(135deg, #2DC9A0, #1abc9c)',
    'linear-gradient(135deg, #9b59b6, #8e44ad)',
    'linear-gradient(135deg, #3498db, #2980b9)',
    'linear-gradient(135deg, #E84040, #c0392b)',
]

function getAvatarGradient(name: string): string {
    if (!name) return AVATAR_GRADIENTS[0]
    const hash = name.charCodeAt(0) + (name.charCodeAt(name.length - 1) || 0)
    return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length]
}

const PostCard: React.FC<PostCardProps> = ({ post, currentUserId, onLike, onDelete }) => {
    const cardRef = useRef<HTMLDivElement>(null)
    const [isLiked, setIsLiked] = useState(post.likes.includes(currentUserId))
    const [likeCount, setLikeCount] = useState(post.likes.length)
    const [tiltStyle, setTiltStyle] = useState({
        transform: 'perspective(900px) rotateY(0deg) rotateX(0deg)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
    })
    const [showMenu, setShowMenu] = useState(false)
    const [showComments, setShowComments] = useState(false)
    const [commentText, setCommentText] = useState('')
    const [comments, setComments] = useState<Comment[]>(post.comments || [])
    const [commentLoading, setCommentLoading] = useState(false)

    // 3D tilt on mouse move
    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!cardRef.current) return
        const rect = cardRef.current.getBoundingClientRect()
        const cx = rect.width / 2
        const cy = rect.height / 2
        const mx = e.clientX - rect.left
        const my = e.clientY - rect.top
        const rotX = ((my - cy) / cy) * -6
        const rotY = ((mx - cx) / cx) * 8
        const intensity = Math.abs(rotX) + Math.abs(rotY)
        setTiltStyle({
            transform: `perspective(900px) rotateY(${rotY}deg) rotateX(${rotX}deg) translateZ(4px)`,
            boxShadow: `${rotY * 2}px ${rotX * -2}px ${40 + intensity * 10}px rgba(201,168,76,${0.08 + intensity * 0.02})`,
        })
    }

    const handleMouseLeave = () => {
        setTiltStyle({
            transform: 'perspective(900px) rotateY(0deg) rotateX(0deg)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        })
    }

    const handleLike = async () => {
        const prev = isLiked
        const prevCount = likeCount
        setIsLiked(!prev)
        setLikeCount(prev ? prevCount - 1 : prevCount + 1)
        try {
            await onLike(post._id)
        } catch {
            setIsLiked(prev)
            setLikeCount(prevCount)
        }
    }

    const handleComment = async () => {
        if (!commentText.trim()) return
        setCommentLoading(true)
        try {
            const res = await postApi.addComment(post._id, commentText.trim())
            const newComment = res.data?.data || res.data
            setComments(c => [...c, newComment])
            setCommentText('')
        } catch { /* fail silently */ }
        setCommentLoading(false)
    }

    const getInitials = (firstName: string, lastName: string) =>
        `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || '?'

    const avatarGrad = getAvatarGradient(post.author.firstName)
    const isOwner = currentUserId === post.author._id

    return (
        <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="post-card"
            style={{ ...tiltStyle, willChange: 'transform' }}
        >
            {/* — Header — */}
            <div className="post-header">
                {post.author.avatar?.startsWith('http') || post.author.avatar?.startsWith('data:') ? (
                    <img
                        src={post.author.avatar}
                        className="avatar avatar-md"
                        alt={post.author.firstName}
                        style={{ objectFit: 'cover' }}
                    />
                ) : (
                    <div
                        className="avatar avatar-md"
                        style={{ background: avatarGrad }}
                    >
                        {getInitials(post.author.firstName, post.author.lastName)}
                    </div>
                )}

                <div className="post-author-info" style={{ flex: 1 }}>
                    <h4>{post.author.firstName} {post.author.lastName}</h4>
                    <p>{formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}</p>
                </div>

                {/* Options menu */}
                <div style={{ position: 'relative' }}>
                    <button
                        className="post-menu-btn"
                        onClick={() => setShowMenu(s => !s)}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--color-muted)',
                            cursor: 'pointer',
                            fontSize: 20,
                            padding: '4px 8px',
                            borderRadius: 'var(--radius-sm)',
                            transition: 'var(--transition)',
                        }}
                    >
                        ⋯
                    </button>
                    <AnimatePresence>
                        {showMenu && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9, y: -8 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9, y: -8 }}
                                transition={{ duration: 0.15 }}
                                style={{
                                    position: 'absolute',
                                    right: 0,
                                    top: '100%',
                                    marginTop: 4,
                                    background: 'var(--color-surface2)',
                                    border: '1px solid rgba(201,168,76,0.2)',
                                    borderRadius: 'var(--radius-md)',
                                    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                                    minWidth: 160,
                                    zIndex: 50,
                                    overflow: 'hidden',
                                }}
                                onMouseLeave={() => setShowMenu(false)}
                            >
                                {isOwner && (
                                    <button
                                        onClick={() => { onDelete(post._id); setShowMenu(false) }}
                                        style={{
                                            width: '100%',
                                            textAlign: 'left',
                                            padding: '10px 16px',
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--color-red)',
                                            fontSize: 13,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        🗑 Delete Post
                                    </button>
                                )}
                                <button
                                    style={{
                                        width: '100%',
                                        textAlign: 'left',
                                        padding: '10px 16px',
                                        background: 'none',
                                        border: 'none',
                                        color: 'var(--color-muted)',
                                        fontSize: 13,
                                        cursor: 'pointer',
                                    }}
                                    onClick={() => setShowMenu(false)}
                                >
                                    🚩 Report Post
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* — Content — */}
            {post.content && (
                <p className="post-content">{post.content}</p>
            )}

            {/* — Media (film-strip style) — */}
            {post.media && post.media.length > 0 && (
                <div className="post-media">
                    {/* Film perforation strip — top */}
                    <div className="film-strip-top" />

                    <div style={{
                        display: post.media.length === 1 ? 'block' : 'grid',
                        gridTemplateColumns: post.media.length >= 2 ? '1fr 1fr' : undefined,
                        gap: 2,
                    }}>
                        {post.media.map((media, idx) => (
                            <div
                                key={idx}
                                style={{
                                    position: 'relative',
                                    background: 'var(--color-surface)',
                                    aspectRatio: post.media.length === 1 ? '16/9' : '1/1',
                                    gridColumn: post.media.length === 3 && idx === 2 ? 'span 2' : undefined,
                                    overflow: 'hidden',
                                }}
                            >
                                    <>
                                        <img
                                            src={`/api/media/${media.gridfsId}`}
                                            alt={media.originalName}
                                            className="post-media-file"
                                            loading="lazy"
                                        />
                                        {media.compressionLabel && (
                                            <div style={{
                                                position: 'absolute', bottom: 8, left: 8,
                                                background: 'rgba(45,201,160,0.9)',
                                                color: '#000', padding: '2px 8px',
                                                borderRadius: 'var(--radius-full)',
                                                fontSize: 10, fontWeight: 700,
                                            }}>
                                                ✓ {media.compressionLabel}
                                            </div>
                                        )}
                                    </>
                            </div>
                        ))}
                    </div>

                    {/* Film perforation strip — bottom */}
                    <div className="film-strip-bottom" />
                </div>
            )}

            {/* — Stats row — */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '8px 0',
                fontSize: 12,
                color: 'var(--color-muted)',
            }}>
                <span>{likeCount} {likeCount === 1 ? 'like' : 'likes'}</span>
                <span
                    style={{ cursor: 'pointer' }}
                    onClick={() => setShowComments(s => !s)}
                >
                    {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
                </span>
            </div>

            {/* — Actions — */}
            <div className="post-actions">
                <motion.button
                    className={`post-action-btn${isLiked ? ' liked' : ''}`}
                    onClick={handleLike}
                    animate={isLiked ? { scale: [1, 1.4, 1] } : { scale: 1 }}
                    transition={{ type: 'spring', stiffness: 400 }}
                >
                    {isLiked ? '❤️' : '🤍'} <span>Like</span>
                </motion.button>

                <button
                    className="post-action-btn"
                    onClick={() => setShowComments(s => !s)}
                >
                    💬 <span>Comment</span>
                </button>

                <button className="post-action-btn">
                    📤 <span>Share</span>
                </button>
            </div>

            {/* — Comments section — */}
            <AnimatePresence>
                {showComments && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        style={{ overflow: 'hidden' }}
                    >
                        <div className="comments-section">
                            {comments.map(c => (
                                <div key={c._id} className="comment-item">
                                    <div
                                        className="avatar avatar-sm"
                                        style={{ background: getAvatarGradient(c.author?.firstName || '') }}
                                    >
                                        {getInitials(c.author?.firstName || '?', c.author?.lastName || '')}
                                    </div>
                                    <div>
                                        <span className="comment-author">
                                            {c.author?.firstName} {c.author?.lastName}
                                        </span>
                                        <p className="comment-text">{c.content}</p>
                                    </div>
                                </div>
                            ))}
                            <div className="comment-input-row">
                                <input
                                    placeholder="Write a comment…"
                                    value={commentText}
                                    onChange={e => setCommentText(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleComment()}
                                    style={{ flex: 1 }}
                                />
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={handleComment}
                                    disabled={commentLoading || !commentText.trim()}
                                >
                                    {commentLoading ? '…' : 'Post'}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    )
}

export default PostCard
