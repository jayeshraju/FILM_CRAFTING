import { useState, useEffect } from 'react'
import { projectApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

interface Project {
    _id: string
    title: string
    description: string
    genre: string | string[]           // backend returns string[]
    status: string
    rolesNeeded?: { role: string; count: number; description: string }[] | string[]  // objects from DB
    roles?: string[]
    creator: { _id?: string; firstName: string; lastName: string }
    createdAt: string
}

const COLLAB_ROLES = [
    'Director', 'Producer', 'Cinematographer', 'Editor', 'Screenwriter',
    'Actor', 'Sound Designer', 'Colorist', 'VFX Artist', 'Production Designer',
    'Costume Designer', 'Composer', 'Other'
]

export default function ProjectsPage() {
    const { user } = useAuth()
    const [projects, setProjects] = useState<Project[]>([])
    const [loading, setLoading] = useState(true)
    const [showCreate, setShowCreate] = useState(false)
    const [error, setError] = useState('')
    const [form, setForm] = useState({ title: '', description: '', genre: '', status: 'planning', roles: '' })
    const [creating, setCreating] = useState(false)

    // Collab modal state
    const [collabProject, setCollabProject] = useState<Project | null>(null)
    const [collabForm, setCollabForm] = useState({ role: '', message: '' })
    const [collabSending, setCollabSending] = useState(false)
    const [collabSuccess, setCollabSuccess] = useState('')
    const [collabError, setCollabError] = useState('')

    const fetchProjects = async () => {
        try {
            const res = await projectApi.getAll()
            const data = res.data?.data || res.data || []
            setProjects(Array.isArray(data) ? data : [])
        } catch {
            setError('Failed to load projects.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchProjects() }, [])

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault()
        setCreating(true)
        try {
            await projectApi.create({
                title: form.title,
                description: form.description,
                genre: form.genre,
                status: form.status,
                rolesNeeded: form.roles.split(',').map(r => r.trim()).filter(Boolean),
            })
            setShowCreate(false)
            setForm({ title: '', description: '', genre: '', status: 'planning', roles: '' })
            await fetchProjects()
        } catch (err: any) {
            setError(err?.response?.data?.error || 'Failed to create project')
        } finally {
            setCreating(false)
        }
    }

    const openCollabModal = (project: Project) => {
        setCollabProject(project)
        setCollabForm({ role: '', message: '' })
        setCollabSuccess('')
        setCollabError('')
    }

    const handleCollabSubmit = async () => {
        if (!collabForm.role) { setCollabError('Please select your role.'); return }
        if (!collabForm.message.trim()) { setCollabError('Please add a message.'); return }
        setCollabSending(true)
        setCollabError('')
        try {
            await projectApi.requestCollaboration(
                collabProject!._id,
                collabForm.role,
                collabForm.message
            )
            setCollabSuccess('Collaboration request sent! The project creator has been notified.')
            setTimeout(() => { setCollabProject(null); setCollabSuccess('') }, 2500)
        } catch (err: any) {
            setCollabError(err?.response?.data?.error || 'Failed to send request. Please try again.')
        } finally {
            setCollabSending(false)
        }
    }

    const statusClass: Record<string, string> = {
        active: 'status-active',
        planning: 'status-planning',
        completed: 'status-completed',
    }

    const isMyProject = (p: Project) => p.creator?._id === user?.id

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1>Projects</h1>
                    <p>Discover film projects and collaborations</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
                    {showCreate ? '✕ Cancel' : '+ New Project'}
                </button>
            </div>

            {showCreate && (
                <div className="card card-shadow" style={{ marginBottom: 24 }}>
                    <h3 style={{ marginBottom: 16, fontFamily: 'var(--font-display)', fontSize: 18 }}>Create Project</h3>
                    {error && <div className="error-msg mb-4">{error}</div>}
                    <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div className="input-group">
                            <label>Project Title *</label>
                            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                                placeholder="My Short Film" required />
                        </div>
                        <div className="input-group">
                            <label>Description</label>
                            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                                placeholder="What's this project about?" rows={3} />
                        </div>
                        <div className="form-row">
                            <div className="input-group">
                                <label>Genre</label>
                                <input value={form.genre} onChange={e => setForm(f => ({ ...f, genre: e.target.value }))}
                                    placeholder="Drama, Thriller, Comedy…" />
                            </div>
                            <div className="input-group">
                                <label>Status</label>
                                <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                                    <option value="planning">Planning</option>
                                    <option value="active">Active</option>
                                    <option value="completed">Completed</option>
                                </select>
                            </div>
                        </div>
                        <div className="input-group">
                            <label>Roles Needed (comma-separated)</label>
                            <input value={form.roles} onChange={e => setForm(f => ({ ...f, roles: e.target.value }))}
                                placeholder="Director, Cinematographer, Editor" />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
                            <button type="submit" className="btn btn-primary" disabled={creating}>
                                {creating ? 'Creating…' : '🎬 Create Project'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {error && !showCreate && <div className="error-msg mb-4">{error}</div>}

            {loading ? (
                <div className="loading-wrap"><div className="spinner" />Loading projects…</div>
            ) : projects.length === 0 ? (
                <div className="empty-state">
                    <h3>No projects yet</h3>
                    <p>Be the first to post a film project and find collaborators!</p>
                </div>
            ) : (
                <div className="projects-grid">
                    {projects.map(p => (
                        <div key={p._id} className="project-card">
                            <h3>{p.title}</h3>
                            <p>{p.description || 'No description provided.'}</p>
                            {/* Genre — may be string or string[] from backend */}
                            <div className="project-meta">
                                {Array.isArray(p.genre)
                                    ? p.genre.map(g => <span key={g} className="badge badge-muted">{g}</span>)
                                    : p.genre && <span className="badge badge-muted">{p.genre}</span>
                                }
                                <span className={`project-status ${statusClass[p.status] || 'status-planning'}`}>{p.status}</span>
                            </div>
                            {/* Roles needed — from DB as { role, count, description }[] */}
                            {(p.rolesNeeded && p.rolesNeeded.length > 0) && (
                                <div style={{ marginTop: 10, display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                    <span className="text-sm text-muted">Needs: </span>
                                    {p.rolesNeeded.map((r: any, i: number) => {
                                        const label = typeof r === 'string' ? r : (r?.role || '')
                                        return label ? <span key={i} className="badge badge-accent">{label.replace('_', ' ')}</span> : null
                                    })}
                                </div>
                            )}
                            <div className="divider" />
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <p className="text-sm text-muted">by {p.creator?.firstName} {p.creator?.lastName}</p>
                                {!isMyProject(p) && (
                                    <button
                                        className="btn btn-sm btn-collab"
                                        onClick={() => openCollabModal(p)}
                                    >
                                        🤝 Collaborate
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Collaboration Modal */}
            {collabProject && (
                <div className="modal-overlay" onClick={() => setCollabProject(null)}>
                    <div className="modal-box" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Request to Collaborate</h2>
                            <button className="modal-close" onClick={() => setCollabProject(null)}>✕</button>
                        </div>
                        <p className="text-muted text-sm" style={{ marginBottom: 16 }}>
                            Project: <strong style={{ color: 'var(--text-primary)' }}>{collabProject.title}</strong>
                        </p>

                        {collabSuccess ? (
                            <div className="success-msg" style={{ textAlign: 'center', padding: 24 }}>
                                🎉 {collabSuccess}
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                <div className="input-group">
                                    <label>Your Role *</label>
                                    <select value={collabForm.role}
                                        onChange={e => setCollabForm(f => ({ ...f, role: e.target.value }))}>
                                        <option value="">Select your role…</option>
                                        {COLLAB_ROLES.map(r => (
                                            <option key={r} value={r}>{r}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="input-group">
                                    <label>Why do you want to join? *</label>
                                    <textarea
                                        rows={4}
                                        placeholder="Describe your experience and what you can bring to the project…"
                                        value={collabForm.message}
                                        onChange={e => setCollabForm(f => ({ ...f, message: e.target.value }))}
                                    />
                                </div>
                                {collabError && <div className="error-msg">{collabError}</div>}
                                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                    <button className="btn btn-ghost" onClick={() => setCollabProject(null)}>Cancel</button>
                                    <button className="btn btn-primary" onClick={handleCollabSubmit} disabled={collabSending}>
                                        {collabSending ? 'Sending…' : '🤝 Send Request'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
