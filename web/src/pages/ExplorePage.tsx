import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { userApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import FollowButton from '../components/FollowButton'

interface DiscoverUser {
    _id: string
    firstName: string
    lastName: string
    roles: string[]
    bio?: string
    location?: string
    skills?: string[]
    avatar?: string
    isFollowing?: boolean
    followersCount?: number
}

const ROLE_FILTERS = [
    'All', 'Director', 'Producer', 'Cinematographer', 'Editor',
    'Screenwriter', 'Actor', 'Sound Designer', 'Colorist', 'VFX Artist',
]

const GRAD_POOL = [
    'linear-gradient(135deg,#C9A84C,#F0CC6E)',
    'linear-gradient(135deg,#2DC9A0,#1abc9c)',
    'linear-gradient(135deg,#9b59b6,#8e44ad)',
    'linear-gradient(135deg,#3498db,#2980b9)',
    'linear-gradient(135deg,#E84040,#c0392b)',
]

function getGrad(name: string) {
    const h = (name.charCodeAt(0) || 0) + (name.charCodeAt(name.length - 1) || 0)
    return GRAD_POOL[h % GRAD_POOL.length]
}

// ── Skeleton shimmer card ──────────────────────────────────────────────────
function SkeletonCard() {
    return (
        <div className="user-card">
            <div className="skeleton" style={{ width: 64, height: 64, borderRadius: '50%', margin: '0 auto 12px' }} />
            <div className="skeleton" style={{ width: '55%', height: 13, borderRadius: 6, margin: '0 auto 8px' }} />
            <div className="skeleton" style={{ width: '35%', height: 11, borderRadius: 6, margin: '0 auto 12px' }} />
            <div className="skeleton" style={{ width: '75%', height: 32, borderRadius: 8, margin: '0 auto' }} />
        </div>
    )
}

// ── Single user card ───────────────────────────────────────────────────────
function UserCard({ user }: { user: DiscoverUser }) {
    const [followerCount, setFollowerCount] = useState(user.followersCount ?? 0)
    const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()

    return (
        <motion.div
            className="user-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
            {user.avatar?.startsWith('http') || user.avatar?.startsWith('data:')
                ? <img src={user.avatar} className="avatar avatar-lg"
                    alt={user.firstName}
                    style={{ margin: '0 auto 12px', objectFit: 'cover' }} />
                : <div className="avatar avatar-lg"
                    style={{ margin: '0 auto 12px', background: getGrad(user.firstName) }}>
                    {initials}
                </div>
            }

            <h3 style={{ marginBottom: 4 }}>{user.firstName} {user.lastName}</h3>
            <p style={{ marginBottom: 4, fontSize: 12, color: 'var(--color-muted)' }}>
                {user.roles?.[0]?.replace(/_/g, ' ') || 'Filmmaker'}
            </p>

            {user.location && (
                <p style={{ fontSize: 11, color: 'var(--color-muted)', marginBottom: 4 }}>
                    📍 {user.location}
                </p>
            )}

            <p style={{ fontSize: 11, color: 'var(--color-muted)', marginBottom: 10 }}>
                {followerCount} {followerCount === 1 ? 'follower' : 'followers'}
            </p>

            {(user.skills || []).length > 0 && (
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 10 }}>
                    {user.skills!.slice(0, 2).map(s => (
                        <span key={s} className="badge badge-muted" style={{ fontSize: 10 }}>{s}</span>
                    ))}
                </div>
            )}

            {/* FollowButton owns all follow/unfollow logic */}
            <FollowButton
                userId={user._id}
                initialIsFollowing={user.isFollowing ?? false}
                initialCount={user.followersCount ?? 0}
                onStateChange={(_isF, newCount) => setFollowerCount(newCount)}
            />
        </motion.div>
    )
}

// ── Page ───────────────────────────────────────────────────────────────────
export default function ExplorePage() {
    const { user: me } = useAuth()
    const currentUserId = (me as any)?.id || (me as any)?._id

    const [allUsers, setAllUsers] = useState<DiscoverUser[]>([])
    const [loading, setLoading] = useState(true)
    const [query, setQuery] = useState('')
    const [debouncedQuery, setDebouncedQuery] = useState('')
    const [activeFilter, setActiveFilter] = useState('All')
    const [error, setError] = useState('')

    // ── Fetch all users on mount (server includes isFollowing per user) ───
    useEffect(() => {
        if (!me) return
        setLoading(true)
        setError('')
        userApi.getAllUsers()
            .then(res => {
                const raw = res.data?.data ?? res.data ?? []
                const list: DiscoverUser[] = (Array.isArray(raw) ? raw : [])
                    .filter((u: DiscoverUser) => u._id !== currentUserId)
                setAllUsers(list)
            })
            .catch(() => setError('Could not load users — is the backend running?'))
            .finally(() => setLoading(false))
    }, [currentUserId]) // eslint-disable-line react-hooks/exhaustive-deps

    // ── Debounce the search query (300 ms) ───────────────────────────────
    useEffect(() => {
        const t = setTimeout(() => setDebouncedQuery(query.trim()), 300)
        return () => clearTimeout(t)
    }, [query])

    // ── Client-side search + role filter (no extra API call) ─────────────
    const filtered = useMemo(() => {
        return allUsers.filter(u => {
            const q = debouncedQuery.toLowerCase()
            const matchSearch = !q
                || `${u.firstName} ${u.lastName} ${(u.roles ?? []).join(' ')} ${(u.skills ?? []).join(' ')}`
                    .toLowerCase().includes(q)
            const matchFilter = activeFilter === 'All'
                || (u.roles ?? []).some(r => r.replace(/_/g, ' ').toLowerCase() === activeFilter.toLowerCase())
            return matchSearch && matchFilter
        })
    }, [allUsers, debouncedQuery, activeFilter])

    const handleRetry = useCallback(() => {
        setError('')
        setLoading(true)
        userApi.getAllUsers()
            .then(res => {
                const raw = res.data?.data ?? res.data ?? []
                setAllUsers((Array.isArray(raw) ? raw : []).filter(
                    (u: DiscoverUser) => u._id !== currentUserId
                ))
            })
            .catch(() => setError('Still failing — check backend.'))
            .finally(() => setLoading(false))
    }, [currentUserId])

    return (
        <div className="view-enter">
            <div className="page-header">
                <h1>Discover</h1>
                <p>Find filmmakers and industry professionals</p>
            </div>

            {/* Search bar */}
            <div className="search-bar">
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
                </svg>
                <input
                    placeholder="Search by name, role, or skill…"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                />
            </div>

            {/* Role filter pills */}
            <div className="filter-pills">
                {ROLE_FILTERS.map(f => (
                    <button
                        key={f}
                        type="button"
                        className={`filter-pill ${activeFilter === f ? 'active' : ''}`}
                        onClick={() => setActiveFilter(f)}
                    >
                        {f}
                    </button>
                ))}
            </div>

            {/* Error banner */}
            {error && (
                <div className="error-msg mb-4" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {error}
                    <button type="button" className="btn btn-sm btn-primary"
                        onClick={handleRetry} style={{ marginLeft: 'auto' }}>
                        Retry
                    </button>
                </div>
            )}

            {/* Content */}
            {loading ? (
                <div className="users-grid">
                    {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
                </div>
            ) : filtered.length === 0 ? (
                <div className="empty-state">
                    <h3>No filmmakers found</h3>
                    <p>
                        {debouncedQuery
                            ? `No results for "${debouncedQuery}".`
                            : activeFilter !== 'All'
                                ? `No ${activeFilter}s yet.`
                                : 'No other users have joined yet.'}
                    </p>
                    {(debouncedQuery || activeFilter !== 'All') && (
                        <button type="button" className="btn btn-primary btn-sm"
                            style={{ marginTop: 12 }}
                            onClick={() => { setQuery(''); setActiveFilter('All') }}>
                            Clear filters
                        </button>
                    )}
                </div>
            ) : (
                <motion.div className="users-grid"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}>
                    <AnimatePresence>
                        {filtered.map(u => <UserCard key={u._id} user={u} />)}
                    </AnimatePresence>
                </motion.div>
            )}
        </div>
    )
}
