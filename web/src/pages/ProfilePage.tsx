import { useState, useEffect, useRef } from 'react'
import { userApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

const ROLE_OPTIONS = ['director', 'producer', 'cinematographer', 'editor', 'screenwriter', 'actor', 'sound_designer', 'colorist', 'vfx_artist']

// Cinema-themed default avatars
const CINEMA_AVATARS = [
    { id: 'director',       emoji: '🎬', label: 'Director',         color: 'linear-gradient(135deg,#e8612a,#f0843d)' },
    { id: 'cinematographer',emoji: '📷', label: 'Cinematographer',   color: 'linear-gradient(135deg,#1abc9c,#16a085)' },
    { id: 'producer',       emoji: '🎥', label: 'Producer',          color: 'linear-gradient(135deg,#9b59b6,#8e44ad)' },
    { id: 'editor',         emoji: '✂️', label: 'Editor',            color: 'linear-gradient(135deg,#3498db,#2980b9)' },
    { id: 'screenwriter',   emoji: '📝', label: 'Screenwriter',      color: 'linear-gradient(135deg,#e74c3c,#c0392b)' },
    { id: 'actor',          emoji: '🎭', label: 'Actor',             color: 'linear-gradient(135deg,#f39c12,#d68910)' },
    { id: 'sounddesigner',  emoji: '🎧', label: 'Sound Designer',    color: 'linear-gradient(135deg,#27ae60,#1e8449)' },
    { id: 'colorist',       emoji: '🎨', label: 'Colorist',          color: 'linear-gradient(135deg,#e91e63,#c2185b)' },
    { id: 'vfx',            emoji: '✨', label: 'VFX Artist',         color: 'linear-gradient(135deg,#00bcd4,#0097a7)' },
]

export default function ProfilePage() {
    const { user, refreshUser } = useAuth()
    const [editing, setEditing] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [showAvatarPicker, setShowAvatarPicker] = useState(false)
    const [avatarTab, setAvatarTab] = useState<'cinema' | 'upload'>('cinema')
    const [pendingAvatar, setPendingAvatar] = useState<string | null>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const [form, setForm] = useState({
        bio: '', location: '', website: '', skills: '', phone: ''
    })

    useEffect(() => {
        if (user) {
            setForm({
                bio: user.bio || '',
                location: user.location || '',
                website: user.website || '',
                skills: (user.skills || []).join(', '),
                phone: '',
            })
        }
    }, [user])

    const handleSave = async () => {
        setLoading(true); setError(''); setSuccess('')
        try {
            const payload: any = {
                bio: form.bio,
                location: form.location,
                website: form.website,
                skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
            }
            if (pendingAvatar) payload.avatar = pendingAvatar
            await userApi.updateProfile(payload)
            await refreshUser()
            setEditing(false)
            setPendingAvatar(null)
            setShowAvatarPicker(false)
            setSuccess('Profile updated successfully!')
            setTimeout(() => setSuccess(''), 3000)
        } catch (err: any) {
            setError(err?.response?.data?.error || 'Failed to update profile')
        } finally {
            setLoading(false)
        }
    }

    const handleCinemaAvatar = (avatar: typeof CINEMA_AVATARS[0]) => {
        // Store as a special identifier "cinema:id:emoji"
        setPendingAvatar(`cinema:${avatar.id}:${avatar.emoji}:${avatar.color}`)
        setShowAvatarPicker(false)
    }

    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = () => {
            setPendingAvatar(reader.result as string)
            setShowAvatarPicker(false)
        }
        reader.readAsDataURL(file)
        e.target.value = ''
    }

    const renderAvatar = (avatarUrl: string | undefined, initials: string, size = 'xl') => {
        const av = pendingAvatar || avatarUrl
        if (av?.startsWith('cinema:')) {
            const parts = av.split(':')
            const emoji = parts[2]
            const color = av.substring(av.indexOf(':', av.indexOf(':', av.indexOf(':') + 1) + 1) + 1)
            return (
                <div className={`avatar avatar-${size}`} style={{ background: color, fontSize: size === 'xl' ? 38 : 22 }}>
                    {emoji}
                </div>
            )
        }
        if (av?.startsWith('data:') || (av && av.startsWith('http'))) {
            return <img src={av} className={`avatar avatar-${size}`} alt="avatar" style={{ objectFit: 'cover' }} />
        }
        return <div className={`avatar avatar-${size}`}>{initials}</div>
    }

    if (!user) return <div className="loading-wrap"><div className="spinner" /></div>

    const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()

    return (
        <div>
            <div className="card card-shadow" style={{ overflow: 'hidden', padding: 0, marginBottom: 20 }}>
                <div className="profile-banner" />
                <div className="profile-info">
                    <div className="profile-avatar-wrap">
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                            {renderAvatar(user.avatar, initials)}
                            <button
                                className="avatar-edit-btn"
                                onClick={() => setShowAvatarPicker(s => !s)}
                                title="Change profile picture"
                            >
                                📷
                            </button>
                        </div>

                        {/* Avatar Picker Panel */}
                        {showAvatarPicker && (
                            <div className="avatar-picker">
                                <div className="avatar-picker-tabs">
                                    <button
                                        className={`avatar-tab ${avatarTab === 'cinema' ? 'active' : ''}`}
                                        onClick={() => setAvatarTab('cinema')}
                                    >🎬 Cinema Avatars</button>
                                    <button
                                        className={`avatar-tab ${avatarTab === 'upload' ? 'active' : ''}`}
                                        onClick={() => setAvatarTab('upload')}
                                    >📤 Upload Photo</button>
                                </div>

                                {avatarTab === 'cinema' ? (
                                    <div className="avatar-cinema-grid">
                                        {CINEMA_AVATARS.map(av => (
                                            <button
                                                key={av.id}
                                                className="avatar-cinema-item"
                                                onClick={() => handleCinemaAvatar(av)}
                                                title={av.label}
                                            >
                                                <div className="avatar avatar-md" style={{ background: av.color, fontSize: 22 }}>
                                                    {av.emoji}
                                                </div>
                                                <span>{av.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="avatar-upload-area">
                                        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
                                            onChange={handlePhotoUpload} />
                                        <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}
                                            style={{ width: '100%' }}>
                                            📁 Choose from device
                                        </button>
                                        <p className="text-sm text-muted" style={{ marginTop: 8, textAlign: 'center' }}>
                                            Supports JPG, PNG, GIF (max 5MB)
                                        </p>
                                    </div>
                                )}

                                <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 8 }}
                                    onClick={() => setShowAvatarPicker(false)}>
                                    Cancel
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="profile-actions">
                        {pendingAvatar && !editing && (
                            <span className="text-sm" style={{ color: 'var(--accent-secondary)', alignSelf: 'center' }}>
                                New avatar selected — save to apply
                            </span>
                        )}
                        {!editing ? (
                            <>
                                {pendingAvatar && (
                                    <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={loading}>
                                        {loading ? 'Saving…' : '💾 Save Avatar'}
                                    </button>
                                )}
                                <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>✏️ Edit Profile</button>
                            </>
                        ) : (
                            <>
                                <button className="btn btn-ghost btn-sm" onClick={() => { setEditing(false); setPendingAvatar(null) }}>Cancel</button>
                                <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={loading}>
                                    {loading ? 'Saving…' : 'Save Changes'}
                                </button>
                            </>
                        )}
                    </div>

                    <div className="profile-name">{user.firstName} {user.lastName}</div>
                    <div className="profile-roles">
                        {(user.roles || []).map(r => (
                            <span key={r} className="badge badge-accent">{r.replace('_', ' ')}</span>
                        ))}
                    </div>

                    {success && <div className="success-msg" style={{ margin: '10px 0' }}>{success}</div>}
                    {error && <div className="error-msg" style={{ margin: '10px 0' }}>{error}</div>}

                    {editing ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
                            <div className="input-group">
                                <label>Bio</label>
                                <textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                                    placeholder="Tell the world about yourself..." rows={3} />
                            </div>
                            <div className="form-row">
                                <div className="input-group">
                                    <label>Location</label>
                                    <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                                        placeholder="Mumbai, India" />
                                </div>
                                <div className="input-group">
                                    <label>Website</label>
                                    <input value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
                                        placeholder="https://yoursite.com" />
                                </div>
                            </div>
                            <div className="input-group">
                                <label>Skills (comma-separated)</label>
                                <input value={form.skills} onChange={e => setForm(f => ({ ...f, skills: e.target.value }))}
                                    placeholder="Directing, Cinematography, Final Cut Pro" />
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
                                    <div className="profile-stat-count">{user.skills?.length || 0}</div>
                                    <div className="profile-stat-label">Skills</div>
                                </div>
                            </div>
                            {(user.skills || []).length > 0 && (
                                <div>
                                    <p className="text-sm text-muted" style={{ marginBottom: 8 }}>Skills</p>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {user.skills!.map(s => <span key={s} className="badge badge-muted">{s}</span>)}
                                    </div>
                                </div>
                            )}
                            {user.location && (
                                <p className="text-sm text-muted" style={{ marginTop: 12 }}>📍 {user.location}</p>
                            )}
                            {user.website && (
                                <p className="text-sm" style={{ marginTop: 4 }}>
                                    🔗 <a href={user.website} target="_blank" rel="noreferrer"
                                        style={{ color: 'var(--accent-secondary)' }}>{user.website}</a>
                                </p>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Account Info */}
            <div className="card">
                <h3 style={{ marginBottom: 14, fontSize: 16, fontWeight: 600 }}>Account</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="flex items-center gap-2">
                        <span className="text-muted text-sm" style={{ width: 80 }}>Email</span>
                        <span className="text-sm">{user.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-muted text-sm" style={{ width: 80 }}>Roles</span>
                        <span className="text-sm">{(user.roles || []).join(', ') || 'Not set'}</span>
                    </div>
                </div>
            </div>
        </div>
    )
}
