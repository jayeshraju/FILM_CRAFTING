import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { userApi, portfolioApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

// ─── Types ──────────────────────────────────────────────────────────────────

interface PortfolioItem {
    _id: string
    title: string
    description?: string
    mediaUrl: string
    type: 'image'
    createdAt?: string
}

// ─── Cinema avatar options ───────────────────────────────────────────────────

const CINEMA_AVATARS = [
    { id: 'director',        emoji: '🎬', label: 'Director',        color: 'linear-gradient(135deg,#e8612a,#f0843d)' },
    { id: 'cinematographer', emoji: '📷', label: 'Cinematographer',  color: 'linear-gradient(135deg,#1abc9c,#16a085)' },
    { id: 'producer',        emoji: '🎥', label: 'Producer',         color: 'linear-gradient(135deg,#9b59b6,#8e44ad)' },
    { id: 'editor',          emoji: '✂️', label: 'Editor',           color: 'linear-gradient(135deg,#3498db,#2980b9)' },
    { id: 'screenwriter',    emoji: '📝', label: 'Screenwriter',     color: 'linear-gradient(135deg,#e74c3c,#c0392b)' },
    { id: 'actor',           emoji: '🎭', label: 'Actor',            color: 'linear-gradient(135deg,#f39c12,#d68910)' },
    { id: 'sounddesigner',   emoji: '🎧', label: 'Sound Designer',   color: 'linear-gradient(135deg,#27ae60,#1e8449)' },
    { id: 'colorist',        emoji: '🎨', label: 'Colorist',         color: 'linear-gradient(135deg,#e91e63,#c2185b)' },
    { id: 'vfx',             emoji: '✨', label: 'VFX Artist',        color: 'linear-gradient(135deg,#00bcd4,#0097a7)' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseAvatarStyle(av: string | undefined) {
    if (!av) return { type: 'initials' as const }
    if (av.startsWith('cinema:')) {
        const parts = av.split(':')
        const emoji = parts[2]
        const color = av.slice(av.indexOf(':', av.indexOf(':', av.indexOf(':') + 1) + 1) + 1)
        return { type: 'cinema' as const, emoji, color }
    }
    if (av.startsWith('data:') || av.startsWith('http')) {
        return { type: 'photo' as const, url: av }
    }
    return { type: 'initials' as const }
}

function AvatarDisplay({
    avatarUrl,
    initials,
    size = 'xl',
    pendingAvatar,
}: {
    avatarUrl?: string
    initials: string
    size?: string
    pendingAvatar?: string | null
}) {
    const src = pendingAvatar ?? avatarUrl
    const parsed = parseAvatarStyle(src)
    if (parsed.type === 'cinema') {
        return (
            <div className={`avatar avatar-${size}`} style={{ background: parsed.color, fontSize: size === 'xl' ? 38 : 22 }}>
                {parsed.emoji}
            </div>
        )
    }
    if (parsed.type === 'photo') {
        return <img src={parsed.url} className={`avatar avatar-${size}`} alt="avatar" style={{ objectFit: 'cover' }} />
    }
    return (
        <div className={`avatar avatar-${size}`} style={{ background: 'linear-gradient(135deg,#C9A84C,#2DC9A0)' }}>
            {initials}
        </div>
    )
}

// ─── Portfolio Add Modal ──────────────────────────────────────────────────────

function AddPortfolioModal({
    onClose,
    onAdded,
}: {
    onClose: () => void
    onAdded: (item: PortfolioItem) => void
}) {
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [type, setType] = useState<'image'>('image')
    const [preview, setPreview] = useState<string | null>(null)
    const [fileName, setFileName] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [linkUrl, setLinkUrl] = useState('')
    const [mode, setMode] = useState<'upload' | 'link'>('upload')
    const fileRef = useRef<HTMLInputElement>(null)

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (file.size > 10 * 1024 * 1024) { setError('File too large — max 10MB for portfolio items'); return }
        setFileName(file.name)
        setType('image')
        const reader = new FileReader()
        reader.onload = () => setPreview(reader.result as string)
        reader.readAsDataURL(file)
        e.target.value = ''
    }

    const handleSubmit = async () => {
        if (!title.trim()) { setError('Title is required'); return }
        const mediaUrl = mode === 'upload' ? preview : linkUrl.trim()
        if (!mediaUrl) { setError(mode === 'upload' ? 'Please attach a file or image' : 'Please enter a URL'); return }
        setSaving(true); setError('')
        try {
            const res = await portfolioApi.addItem({ title: title.trim(), description: description.trim(), mediaUrl, type })
            const updated = res.data?.data || res.data
            // The backend returns the full updated user — grab the last portfolio item
            const items: PortfolioItem[] = updated?.portfolio || []
            const added = items[items.length - 1]
            if (added) onAdded(added)
            onClose()
        } catch (err: any) {
            setError(err?.response?.data?.error || 'Failed to add portfolio item')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <motion.div
                className="modal-box"
                initial={{ opacity: 0, scale: 0.92, y: -20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -20 }}
                transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                onClick={e => e.stopPropagation()}
                style={{ maxWidth: 520 }}
            >
                <div className="modal-header">
                    <h2>🎞️ Add Portfolio Item</h2>
                    <button className="modal-close" onClick={onClose}>✕</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Mode tabs */}
                    <div style={{ display: 'flex', gap: 8 }}>
                        {(['upload', 'link'] as const).map(m => (
                            <button
                                key={m}
                                className={`filter-pill ${mode === m ? 'active' : ''}`}
                                onClick={() => { setMode(m); setPreview(null); setLinkUrl('') }}
                            >
                                {m === 'upload' ? '📁 Upload File' : '🔗 Paste URL'}
                            </button>
                        ))}
                    </div>

                    {/* Upload area */}
                    {mode === 'upload' ? (
                        preview ? (
                            <div style={{ position: 'relative', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid rgba(201,168,76,0.2)', background: 'var(--color-surface)' }}>
                                    <img src={preview} alt="preview" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', display: 'block' }} />
                                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', padding: 8 }}>
                                    <button
                                        onClick={() => { setPreview(null); setFileName('') }}
                                        style={{ background: 'rgba(232,64,64,0.9)', border: 'none', color: '#fff', borderRadius: '50%', width: 28, height: 28, cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                    >✕</button>
                                </div>
                                {fileName && <div style={{ padding: '6px 12px', fontSize: 11, color: 'var(--color-muted)', background: 'var(--color-surface)' }}>{fileName}</div>}
                            </div>
                        ) : (
                            <>
                                <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />
                                <div
                                    onClick={() => fileRef.current?.click()}
                                    style={{
                                        border: '2px dashed rgba(201,168,76,0.3)',
                                        borderRadius: 'var(--radius-lg)',
                                        padding: '40px 20px',
                                        textAlign: 'center',
                                        cursor: 'pointer',
                                        background: 'var(--color-surface)',
                                        transition: 'var(--transition)',
                                    }}
                                    onMouseOver={e => (e.currentTarget.style.borderColor = 'var(--color-gold)')}
                                    onMouseOut={e => (e.currentTarget.style.borderColor = 'rgba(201,168,76,0.3)')}
                                >
                                    <div style={{ fontSize: 36, marginBottom: 10 }}>📎</div>
                                    <p style={{ color: 'var(--color-text)', fontWeight: 600, marginBottom: 4 }}>Click to upload photo</p>
                                    <p style={{ color: 'var(--color-muted)', fontSize: 13 }}>Supports JPG, PNG, GIF, WEBP · Max 10MB</p>
                                </div>
                            </>
                        )
                    ) : (
                        <div className="input-group">
                            <label>Media URL</label>
                            <input
                                value={linkUrl}
                                onChange={e => setLinkUrl(e.target.value)}
                                placeholder="https://youtube.com/watch?v=... or direct image URL"
                            />
                            {linkUrl && (
                                <div style={{ marginTop: 8 }}>
                                    <label style={{ fontSize: 12, color: 'var(--color-muted)', fontWeight: 600 }}>Type</label>
                                    <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                                        {(['image'] as const).map(t => (
                                            <button
                                                key={t}
                                                className={`filter-pill ${type === t ? 'active' : ''}`}
                                                onClick={() => setType(t)}
                                            >{t}</button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Title */}
                    <div className="input-group">
                        <label>Title *</label>
                        <input
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder="e.g. 'The Last Frame' — Short Film (2024)"
                            maxLength={80}
                        />
                    </div>

                    {/* Description */}
                    <div className="input-group">
                        <label>Description <span style={{ color: 'var(--color-muted)' }}>(optional)</span></label>
                        <textarea
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            placeholder="Role, awards, production notes…"
                            rows={3}
                            maxLength={400}
                        />
                    </div>

                    {error && <div className="error-msg">{error}</div>}

                    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                        <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                            {saving ? <><span className="spinner-small" style={{ marginRight: 8 }} />Saving…</> : '✓ Add to Portfolio'}
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    )
}

// ─── Portfolio Item Card ──────────────────────────────────────────────────────

function PortfolioCard({
    item,
    onDelete,
    deleting,
}: {
    item: PortfolioItem
    onDelete: (id: string) => void
    deleting: boolean
}) {
    const [hovered, setHovered] = useState(false)
    const [lightbox, setLightbox] = useState(false)

    const isVideo = false
    const isDataUrl = item.mediaUrl?.startsWith('data:')
    const isHttp = item.mediaUrl?.startsWith('http')

    return (
        <>
            <motion.div
                className="portfolio-item"
                layout
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                style={{ position: 'relative', cursor: 'pointer', aspectRatio: '1', overflow: 'hidden' }}
                onClick={() => setLightbox(true)}
            >
                {/* Media preview */}
                {(isDataUrl || isHttp) ? (
                        <img
                            src={item.mediaUrl}
                            alt={item.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                ) : (
                    /* URL-linked item — show a thumbnail placeholder */
                    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,rgba(201,168,76,0.1),var(--color-surface))', gap: 8 }}>
                        <span style={{ fontSize: 32 }}>🔗</span>
                        <span style={{ fontSize: 11, color: 'var(--color-muted)', textAlign: 'center', padding: '0 8px' }}>{item.type}</span>
                    </div>
                )}

                {/* Type badge */}
                <div style={{ position: 'absolute', top: 8, left: 8 }}>
                    <span className={`badge ${item.type === 'image' ? 'badge-gold' : item.type === 'reel' ? 'badge-teal' : 'badge-muted'}`} style={{ fontSize: 9, padding: '2px 6px' }}>
                        🖼️ {item.type}
                    </span>
                </div>

                {/* Hover overlay */}
                <AnimatePresence>
                    {hovered && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.85) 60%, transparent)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 10 }}
                            onClick={e => e.stopPropagation()}
                        >
                            <p style={{ fontSize: 12, fontWeight: 700, color: '#fff', lineHeight: 1.3, marginBottom: 4 }}>{item.title}</p>
                            {item.description && (
                                <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.65)', marginBottom: 8, lineHeight: 1.4 }}>
                                    {item.description.slice(0, 60)}{item.description.length > 60 ? '…' : ''}
                                </p>
                            )}
                            <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                    onClick={() => setLightbox(true)}
                                    style={{ flex: 1, background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', color: '#fff', borderRadius: 'var(--radius-sm)', fontSize: 11, padding: '5px 0', cursor: 'pointer', backdropFilter: 'blur(4px)' }}
                                >
                                    👁 View
                                </button>
                                <button
                                    onClick={() => !deleting && onDelete(item._id)}
                                    disabled={deleting}
                                    style={{ flex: 1, background: 'rgba(232,64,64,0.7)', border: '1px solid rgba(232,64,64,0.5)', color: '#fff', borderRadius: 'var(--radius-sm)', fontSize: 11, padding: '5px 0', cursor: 'pointer' }}
                                >
                                    {deleting ? '…' : '🗑 Remove'}
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            {/* Lightbox */}
            <AnimatePresence>
                {lightbox && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.92)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}
                        onClick={() => setLightbox(false)}
                    >
                        <button
                            onClick={() => setLightbox(false)}
                            style={{ position: 'absolute', top: 20, right: 24, background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', borderRadius: '50%', width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >✕</button>

                        <div style={{ textAlign: 'center', marginBottom: 16 }}>
                            <h3 style={{ color: '#fff', fontFamily: 'var(--font-display)', fontSize: 22, letterSpacing: -0.5 }}>{item.title}</h3>
                            {item.description && <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, marginTop: 6 }}>{item.description}</p>}
                        </div>

                        <div style={{ maxWidth: '85vw', maxHeight: '70vh', borderRadius: 'var(--radius-lg)', overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.8)' }} onClick={e => e.stopPropagation()}>
                            {(isDataUrl || isHttp) ? (
                                <img src={item.mediaUrl} alt={item.title} style={{ maxWidth: '85vw', maxHeight: '70vh', objectFit: 'contain', display: 'block' }} />
                            ) : (
                                <div style={{ padding: 40, color: 'var(--color-muted)', textAlign: 'center' }}>
                                    <p style={{ color: '#fff', marginBottom: 12, fontWeight: 600 }}>External Link</p>
                                    <a href={item.mediaUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--color-gold)', fontSize: 14 }}>{item.mediaUrl}</a>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    )
}

// ─── Main ProfilePage ─────────────────────────────────────────────────────────

export default function ProfilePage() {
    const { user, refreshUser } = useAuth()
    const [editing, setEditing] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [showAvatarPicker, setShowAvatarPicker] = useState(false)
    const [avatarTab, setAvatarTab] = useState<'cinema' | 'upload'>('cinema')
    const [pendingAvatar, setPendingAvatar] = useState<string | null>(null)
    const [form, setForm] = useState({ bio: '', location: '', website: '', skills: '' })

    // Portfolio state
    const [portfolio, setPortfolio] = useState<PortfolioItem[]>([])
    const [portfolioLoading, setPortfolioLoading] = useState(true)
    const [showAddModal, setShowAddModal] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    const fileRef = useRef<HTMLInputElement>(null)

    // Sync form + portfolio from user
    useEffect(() => {
        if (user) {
            setForm({
                bio: user.bio || '',
                location: user.location || '',
                website: user.website || '',
                skills: (user.skills || []).join(', '),
            })
        }
    }, [user])

    // Fetch fresh user to get portfolio
    useEffect(() => {
        const load = async () => {
            setPortfolioLoading(true)
            try {
                const res = await portfolioApi.getMyPortfolio()
                const u = res.data?.data || res.data
                const items: PortfolioItem[] = u?.portfolio || []
                setPortfolio(items)
            } catch { }
            setPortfolioLoading(false)
        }
        if (user) load()
    }, [user?.id])

    const handleSaveProfile = async () => {
        setSaving(true); setError(''); setSuccess('')
        try {
            const payload: Record<string, any> = {
                bio: form.bio,
                location: form.location,
                website: form.website,
                skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
            }
            if (pendingAvatar) payload.avatar = pendingAvatar
            await userApi.updateProfile(payload)
            await refreshUser()
            setEditing(false)
            setShowAvatarPicker(false)
            setPendingAvatar(null)
            setSuccess('Profile updated!')
            setTimeout(() => setSuccess(''), 3000)
        } catch (err: any) {
            setError(err?.response?.data?.error || 'Failed to update profile')
        } finally {
            setSaving(false)
        }
    }

    const handleDeletePortfolioItem = async (itemId: string) => {
        if (!window.confirm('Remove this portfolio item?')) return
        setDeletingId(itemId)
        try {
            await portfolioApi.deleteItem(itemId)
            setPortfolio(prev => prev.filter(p => p._id !== itemId))
        } catch (err: any) {
            setError(err?.response?.data?.error || 'Failed to delete item')
        } finally {
            setDeletingId(null)
        }
    }

    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = () => { setPendingAvatar(reader.result as string); setShowAvatarPicker(false) }
        reader.readAsDataURL(file)
        e.target.value = ''
    }

    if (!user) return <div className="loading-wrap" style={{ height: '80vh' }}><div className="spinner" /></div>

    const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()

    return (
        <div className="view-enter">
            {/* ─── Profile Card ──────────────────────────────────────────────── */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="card card-shadow"
                style={{ overflow: 'hidden', padding: 0, marginBottom: 20 }}
            >
                {/* Banner */}
                <div className="profile-banner" />

                <div className="profile-info">
                    {/* Avatar section */}
                    <div className="profile-avatar-wrap">
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                            <AvatarDisplay avatarUrl={user.avatar} initials={initials} size="xl" pendingAvatar={pendingAvatar} />
                            <button
                                className="avatar-edit-btn"
                                onClick={() => setShowAvatarPicker(s => !s)}
                                title="Change photo"
                            >📷</button>
                        </div>

                        <AnimatePresence>
                            {showAvatarPicker && (
                                <motion.div
                                    className="avatar-picker"
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                >
                                    <div className="avatar-picker-tabs">
                                        <button className={`avatar-tab ${avatarTab === 'cinema' ? 'active' : ''}`} onClick={() => setAvatarTab('cinema')}>🎬 Cinema</button>
                                        <button className={`avatar-tab ${avatarTab === 'upload' ? 'active' : ''}`} onClick={() => setAvatarTab('upload')}>📤 Upload</button>
                                    </div>

                                    {avatarTab === 'cinema' ? (
                                        <div className="avatar-cinema-grid">
                                            {CINEMA_AVATARS.map(av => (
                                                <button
                                                    key={av.id}
                                                    className="avatar-cinema-item"
                                                    onClick={() => { setPendingAvatar(`cinema:${av.id}:${av.emoji}:${av.color}`); setShowAvatarPicker(false) }}
                                                    title={av.label}
                                                >
                                                    <div className="avatar avatar-md" style={{ background: av.color, fontSize: 22 }}>{av.emoji}</div>
                                                    <span>{av.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="avatar-upload-area">
                                            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoUpload} />
                                            <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => fileRef.current?.click()}>
                                                📁 Choose from device
                                            </button>
                                            <p className="text-sm text-muted" style={{ marginTop: 8, textAlign: 'center' }}>JPG, PNG, GIF · max 5MB</p>
                                        </div>
                                    )}
                                    <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 8 }} onClick={() => setShowAvatarPicker(false)}>Cancel</button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Action buttons */}
                    <div className="profile-actions">
                        {pendingAvatar && !editing && (
                            <span className="text-sm" style={{ color: 'var(--color-teal)', alignSelf: 'center' }}>
                                New avatar selected — save to apply
                            </span>
                        )}
                        {!editing ? (
                            <>
                                {pendingAvatar && (
                                    <button className="btn btn-primary btn-sm" onClick={handleSaveProfile} disabled={saving}>
                                        {saving ? 'Saving…' : '💾 Save Avatar'}
                                    </button>
                                )}
                                <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>✏️ Edit Profile</button>
                            </>
                        ) : (
                            <>
                                <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(false); setPendingAvatar(null) }}>Cancel</button>
                                <button className="btn btn-primary btn-sm" onClick={handleSaveProfile} disabled={saving}>
                                    {saving ? 'Saving…' : 'Save Changes'}
                                </button>
                            </>
                        )}
                    </div>

                    {/* Name & roles */}
                    <h1 className="profile-name">{user.firstName} {user.lastName}</h1>
                    <div className="profile-roles">
                        {(user.roles || []).map(r => (
                            <span key={r} className="badge badge-accent">{r.replace(/_/g, ' ')}</span>
                        ))}
                    </div>

                    {success && <div className="success-msg" style={{ margin: '10px 0' }}>{success}</div>}
                    {error && <div className="error-msg" style={{ margin: '10px 0' }}>{error}</div>}

                    {/* Edit form OR display view */}
                    {editing ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
                            <div className="input-group">
                                <label>Bio</label>
                                <textarea
                                    value={form.bio}
                                    onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                                    placeholder="Tell the world about yourself…"
                                    rows={3}
                                    maxLength={400}
                                />
                                <span className="text-sm text-muted" style={{ alignSelf: 'flex-end' }}>{form.bio.length}/400</span>
                            </div>
                            <div className="form-row">
                                <div className="input-group">
                                    <label>Location</label>
                                    <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Mumbai, India" />
                                </div>
                                <div className="input-group">
                                    <label>Website</label>
                                    <input value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} placeholder="https://yoursite.com" />
                                </div>
                            </div>
                            <div className="input-group">
                                <label>Skills <span className="text-muted">(comma-separated)</span></label>
                                <input value={form.skills} onChange={e => setForm(f => ({ ...f, skills: e.target.value }))} placeholder="Directing, Final Cut Pro, Cinematography" />
                            </div>
                        </div>
                    ) : (
                        <>
                            {user.bio && <p className="profile-bio">{user.bio}</p>}
                            <div className="profile-stats">
                                <div className="profile-stat">
                                    <div className="profile-stat-count">{user.followers?.length || 0}</div>
                                    <div className="profile-stat-label">Followers</div>
                                </div>
                                <div className="profile-stat">
                                    <div className="profile-stat-count">{user.following?.length || 0}</div>
                                    <div className="profile-stat-label">Following</div>
                                </div>
                                <div className="profile-stat">
                                    <div className="profile-stat-count">{portfolio.length}</div>
                                    <div className="profile-stat-label">Portfolio</div>
                                </div>
                                <div className="profile-stat">
                                    <div className="profile-stat-count">{user.skills?.length || 0}</div>
                                    <div className="profile-stat-label">Skills</div>
                                </div>
                            </div>

                            {(user.skills || []).length > 0 && (
                                <div style={{ marginBottom: 12 }}>
                                    <p className="text-sm text-muted" style={{ marginBottom: 8 }}>Skills</p>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {user.skills!.map(s => <span key={s} className="badge badge-muted">{s}</span>)}
                                    </div>
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13, color: 'var(--color-muted)' }}>
                                {user.location && <span>📍 {user.location}</span>}
                                {user.website && (
                                    <a href={user.website} target="_blank" rel="noreferrer"
                                        style={{ color: 'var(--color-gold)' }} onClick={e => e.stopPropagation()}>
                                        🔗 {user.website.replace(/^https?:\/\//, '')}
                                    </a>
                                )}
                                <span style={{ color: 'var(--color-muted)' }}>✉️ {user.email}</span>
                            </div>
                        </>
                    )}
                </div>
            </motion.div>

            {/* ─── Portfolio Section ──────────────────────────────────────────── */}
            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 }}
                className="card"
                style={{ marginBottom: 20 }}
            >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                    <div>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 900, letterSpacing: -0.5 }}>
                            🎞️ Portfolio
                        </h2>
                        <p className="text-muted text-sm" style={{ marginTop: 2 }}>
                            {portfolio.length} {portfolio.length === 1 ? 'item' : 'items'} · Images & photos
                        </p>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => setShowAddModal(true)}>
                        + Add Work
                    </button>
                </div>

                {portfolioLoading ? (
                    <div className="loading-wrap" style={{ padding: '40px 0' }}><div className="spinner" /></div>
                ) : portfolio.length === 0 ? (
                    /* Empty state */
                    <div
                        style={{ border: '2px dashed rgba(201,168,76,0.2)', borderRadius: 'var(--radius-lg)', padding: '60px 20px', textAlign: 'center', cursor: 'pointer', transition: 'var(--transition)' }}
                        onClick={() => setShowAddModal(true)}
                        onMouseOver={e => (e.currentTarget.style.borderColor = 'var(--color-gold)')}
                        onMouseOut={e => (e.currentTarget.style.borderColor = 'rgba(201,168,76,0.2)')}
                    >
                        <div style={{ fontSize: 48, marginBottom: 14 }}>🎬</div>
                        <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>Your portfolio is empty</h3>
                        <p className="text-muted text-sm" style={{ marginBottom: 18 }}>
                            Showcase your films, reels, and visual work to attract collaborators
                        </p>
                        <button className="btn btn-primary">+ Add First Work</button>
                    </div>
                ) : (
                    /* Grid */
                    <motion.div
                        className="portfolio-grid"
                        layout
                        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}
                    >
                        <AnimatePresence mode="popLayout">
                            {portfolio.map(item => (
                                <PortfolioCard
                                    key={item._id}
                                    item={item}
                                    onDelete={handleDeletePortfolioItem}
                                    deleting={deletingId === item._id}
                                />
                            ))}
                        </AnimatePresence>

                        {/* Add more slot */}
                        <motion.div
                            layout
                            className="portfolio-upload-slot"
                            onClick={() => setShowAddModal(true)}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                        >
                            <span style={{ fontSize: 28 }}>+</span>
                            <span>Add Work</span>
                        </motion.div>
                    </motion.div>
                )}
            </motion.div>

            {/* ─── Account Info ──────────────────────────────────────────────── */}
            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14 }}
                className="card"
            >
                <h3 style={{ marginBottom: 14, fontSize: 16, fontWeight: 600 }}>Account</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="flex items-center gap-2">
                        <span className="text-muted text-sm" style={{ width: 80 }}>Email</span>
                        <span className="text-sm">{user.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-muted text-sm" style={{ width: 80 }}>Role(s)</span>
                        <span className="text-sm">{(user.roles || []).map(r => r.replace(/_/g, ' ')).join(', ') || 'Not set'}</span>
                    </div>
                </div>
            </motion.div>

            {/* ─── Add Portfolio Modal ────────────────────────────────────────── */}
            <AnimatePresence>
                {showAddModal && (
                    <AddPortfolioModal
                        onClose={() => setShowAddModal(false)}
                        onAdded={item => setPortfolio(prev => [...prev, item])}
                    />
                )}
            </AnimatePresence>
        </div>
    )
}
