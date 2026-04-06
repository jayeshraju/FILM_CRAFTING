import { useState, useEffect } from 'react'
import { userApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

interface User {
    _id: string
    firstName: string
    lastName: string
    roles: string[]
    bio?: string
    location?: string
    skills?: string[]
    avatar?: string
}

export default function ExplorePage() {
    const { user: me } = useAuth()
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [query, setQuery] = useState('')
    const [error, setError] = useState('')
    // Map of userId -> boolean (true = currently following)
    const [followMap, setFollowMap] = useState<Record<string, boolean>>({})
    const [followLoading, setFollowLoading] = useState<Record<string, boolean>>({})

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await userApi.getAllUsers()
                const data = res.data?.data || res.data || []
                const list = (Array.isArray(data) ? data : []).filter((u: User) => u._id !== me?.id)
                setUsers(list)

                // Initialize followMap from current user's following list
                const myFollowing: string[] = (me as any)?.following || []
                const initMap: Record<string, boolean> = {}
                list.forEach((u: User) => {
                    initMap[u._id] = myFollowing.includes(u._id)
                })
                setFollowMap(initMap)
            } catch {
                setError('Could not load users. Ensure backend is running.')
            } finally {
                setLoading(false)
            }
        }
        fetchUsers()
    }, [me?.id])

    const handleToggleFollow = async (id: string) => {
        setFollowLoading(l => ({ ...l, [id]: true }))
        try {
            if (followMap[id]) {
                await userApi.unfollowUser(id)
                setFollowMap(m => ({ ...m, [id]: false }))
            } else {
                await userApi.followUser(id)
                setFollowMap(m => ({ ...m, [id]: true }))
            }
        } catch { }
        setFollowLoading(l => ({ ...l, [id]: false }))
    }

    const filtered = users.filter(u =>
        !query || `${u.firstName} ${u.lastName} ${u.roles?.join(' ')} ${u.skills?.join(' ')}`
            .toLowerCase().includes(query.toLowerCase())
    )

    return (
        <div>
            <div className="page-header">
                <h1>Explore</h1>
                <p>Discover filmmakers and industry professionals</p>
            </div>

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

            {error && <div className="error-msg mb-4">{error}</div>}

            {loading ? (
                <div className="loading-wrap"><div className="spinner" />Loading filmmakers…</div>
            ) : filtered.length === 0 ? (
                <div className="empty-state">
                    <h3>No users found</h3>
                    <p>{query ? 'Try a different search term.' : 'No other users have joined yet.'}</p>
                </div>
            ) : (
                <div className="users-grid">
                    {filtered.map(u => {
                        const initials = `${u.firstName?.[0] || ''}${u.lastName?.[0] || ''}`.toUpperCase()
                        const isFollowing = followMap[u._id]
                        const isLoading = followLoading[u._id]
                        return (
                            <div key={u._id} className="user-card">
                                {u.avatar
                                    ? <img src={u.avatar} className="avatar avatar-lg" alt={u.firstName}
                                        style={{ margin: '0 auto 12px', objectFit: 'cover' }} />
                                    : <div className="avatar avatar-lg">{initials}</div>
                                }
                                <h3>{u.firstName} {u.lastName}</h3>
                                <p>{u.roles?.[0]?.replace('_', ' ') || 'Filmmaker'}</p>
                                {u.location && <p className="text-sm text-muted" style={{ marginBottom: 8 }}>📍 {u.location}</p>}
                                {(u.skills || []).length > 0 && (
                                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 12 }}>
                                        {u.skills!.slice(0, 3).map(s => <span key={s} className="badge badge-muted">{s}</span>)}
                                    </div>
                                )}
                                <button
                                    className={`btn btn-sm w-full ${isFollowing ? 'btn-unfollow' : 'btn-primary'}`}
                                    onClick={() => handleToggleFollow(u._id)}
                                    disabled={isLoading}
                                >
                                    {isLoading ? '…' : isFollowing ? '✓ Unfollow' : '+ Follow'}
                                </button>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
