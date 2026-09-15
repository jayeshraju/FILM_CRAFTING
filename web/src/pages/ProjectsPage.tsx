import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { projectApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

interface TeamMember {
    _id: string
    userId: { _id: string; firstName: string; lastName: string } | string
    role: string
    status: 'pending' | 'accepted' | 'rejected'
    joinedAt: string
}

interface Project {
    _id: string
    title: string
    description: string
    genre: string | string[]
    status: string
    rolesNeeded?: { role: string; count: number; description: string }[] | string[]
    creator: { _id?: string; firstName: string; lastName: string }
    team: TeamMember[]
    projectChatId?: string
    createdAt: string
}

const COLLAB_ROLES = [
    'Director', 'Producer', 'Cinematographer', 'Editor', 'Screenwriter',
    'Actor', 'Sound Designer', 'Colorist', 'VFX Artist', 'Production Designer',
    'Costume Designer', 'Composer', 'Other'
]

function statusProgress(status: string): number {
    const map: Record<string, number> = {
        planning: 15, preproduction: 30, production: 55, postproduction: 80, completed: 100, active: 60,
    }
    return map[status] ?? 20
}

function ProjectProgressBar({ status }: { status: string }) {
    const barRef = useRef<HTMLDivElement>(null)
    const progress = statusProgress(status)
    useEffect(() => {
        if (!barRef.current) return
        const t = requestAnimationFrame(() => { if (barRef.current) barRef.current.style.width = `${progress}%` })
        return () => cancelAnimationFrame(t)
    }, [progress])
    return (
        <div className="project-progress-bar">
            <div ref={barRef} className="project-progress-fill"
                style={{ width: 0, transition: 'width 1.2s cubic-bezier(0.34,1.56,0.64,1)' }} />
        </div>
    )
}

const GRAD_POOL = [
    'linear-gradient(135deg,#C9A84C,#F0CC6E)',
    'linear-gradient(135deg,#2DC9A0,#1abc9c)',
    'linear-gradient(135deg,#9b59b6,#8e44ad)',
]

// ── Pending Requests Panel (shown to project creator) ─────────────────────
function PendingRequestsPanel({ project, onResponse }: {
    project: Project
    onResponse: (projectId: string, userId: string, action: 'accept' | 'reject') => Promise<void>
}) {
    const pending = project.team.filter(m => m.status === 'pending')
    const [busy, setBusy] = useState<string | null>(null)
    const [expanded, setExpanded] = useState(true)

    if (pending.length === 0) return null

    const handleAction = async (userId: string, action: 'accept' | 'reject') => {
        setBusy(userId + action)
        await onResponse(project._id, userId, action)
        setBusy(null)
    }

    return (
        <div style={{
            marginTop: 12,
            background: 'rgba(201,168,76,0.06)',
            border: '1px solid rgba(201,168,76,0.25)',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
        }}>
            <button
                onClick={() => setExpanded(e => !e)}
                style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '8px 14px', background: 'none', border: 'none',
                    color: 'var(--color-gold)', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                }}
            >
                <span>🔔 Pending Requests ({pending.length})</span>
                <span style={{ transition: 'transform 0.2s', transform: expanded ? 'rotate(180deg)' : 'none' }}>▾</span>
            </button>

            <AnimatePresence>
                {expanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        style={{ overflow: 'hidden' }}
                    >
                        {pending.map(m => {
                            const u = typeof m.userId === 'object' ? m.userId : null
                            const userId = u ? u._id : (m.userId as string)
                            const name = u ? `${u.firstName} ${u.lastName}` : 'Unknown User'
                            const isAccepting = busy === userId + 'accept'
                            const isRejecting = busy === userId + 'reject'

                            return (
                                <div key={m._id} style={{
                                    display: 'flex', alignItems: 'center', gap: 10,
                                    padding: '8px 14px', borderTop: '1px solid rgba(201,168,76,0.12)',
                                }}>
                                    <div className="avatar avatar-xs" style={{ background: GRAD_POOL[name.charCodeAt(0) % GRAD_POOL.length], flexShrink: 0 }}>
                                        {name[0]}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {name}
                                        </div>
                                        <div style={{ fontSize: 11, color: 'var(--color-muted)' }}>
                                            wants to join as <strong style={{ color: 'var(--color-gold)' }}>{m.role}</strong>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleAction(userId, 'accept')}
                                        disabled={!!busy}
                                        style={{
                                            padding: '4px 10px', fontSize: 11, fontWeight: 700,
                                            background: 'rgba(45,201,160,0.15)', border: '1px solid var(--color-teal)',
                                            color: 'var(--color-teal)', borderRadius: 'var(--radius-full)',
                                            cursor: busy ? 'not-allowed' : 'pointer', opacity: busy && !isAccepting ? 0.5 : 1,
                                            transition: 'all 0.15s',
                                        }}
                                    >
                                        {isAccepting ? '…' : '✓ Accept'}
                                    </button>
                                    <button
                                        onClick={() => handleAction(userId, 'reject')}
                                        disabled={!!busy}
                                        style={{
                                            padding: '4px 10px', fontSize: 11, fontWeight: 700,
                                            background: 'rgba(232,64,64,0.1)', border: '1px solid rgba(232,64,64,0.4)',
                                            color: 'var(--color-red, #E84040)', borderRadius: 'var(--radius-full)',
                                            cursor: busy ? 'not-allowed' : 'pointer', opacity: busy && !isRejecting ? 0.5 : 1,
                                            transition: 'all 0.15s',
                                        }}
                                    >
                                        {isRejecting ? '…' : '✗ Decline'}
                                    </button>
                                </div>
                            )
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

export default function ProjectsPage() {
    const { user } = useAuth()
    const navigate = useNavigate()
    const [projects, setProjects] = useState<Project[]>([])
    const [loading, setLoading] = useState(true)
    const [showCreate, setShowCreate] = useState(false)
    const [error, setError] = useState('')
    const [form, setForm] = useState({ title: '', description: '', genre: '', status: 'planning', roles: '' })
    const [activeTab, setActiveTab] = useState<'browse' | 'mine'>('browse')
    const [expandedRequests, setExpandedRequests] = useState<Record<string, boolean>>({})
    const [pendingRequests, setPendingRequests] = useState<Record<string, any[]>>({})
    const [requestsLoading, setRequestsLoading] = useState<Record<string, boolean>>({})
    const [requestAction, setRequestAction] = useState<Record<string, 'accepting' | 'denying' | null>>({})
    const [creating, setCreating] = useState(false)

    const [collabProject, setCollabProject] = useState<Project | null>(null)
    const [collabForm, setCollabForm] = useState({ role: '', message: '' })
    const [collabSending, setCollabSending] = useState(false)
    const [collabSuccess, setCollabSuccess] = useState('')
    const [collabError, setCollabError] = useState('')

    const [openingChat, setOpeningChat] = useState<string | null>(null)
    const [toastMsg, setToastMsg] = useState('')

    const showToast = (msg: string, duration = 3000) => {
        setToastMsg(msg)
        setTimeout(() => setToastMsg(''), duration)
    }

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
        setError('')
        try {
            await projectApi.create({
                title: form.title,
                description: form.description,
                genre: form.genre.split(',').map(g => g.trim()).filter(Boolean),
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
            await projectApi.requestCollaboration(collabProject!._id, collabForm.role, collabForm.message)
            setCollabSuccess('Collaboration request sent! The project creator has been notified.')
            setTimeout(() => { setCollabProject(null); setCollabSuccess('') }, 2500)
        } catch (err: any) {
            setCollabError(err?.response?.data?.error || 'Failed to send request. Please try again.')
        } finally {
            setCollabSending(false)
        }
    }

    // Host responds to a collab request
    const handleRespond = async (projectId: string, userId: string, action: 'accept' | 'reject') => {
        try {
            const res = await projectApi.respondToRequest(projectId, userId, action)
            const msg = action === 'accept'
                ? '✓ Request accepted — project chat is ready!'
                : '✗ Request declined.'
            showToast(msg)
            // Update local state optimistically
            setProjects(prev => prev.map(p => {
                if (p._id !== projectId) return p
                const responseData = res.data?.data
                return {
                    ...p,
                    projectChatId: responseData?.projectChatId?.toString() || p.projectChatId,
                    team: p.team.map(m => {
                        const mId = typeof m.userId === 'object' ? m.userId._id : m.userId
                        return mId === userId ? { ...m, status: action === 'accept' ? 'accepted' : 'rejected' } : m
                    }),
                }
            }))
        } catch (err: any) {
            showToast(err?.response?.data?.error || 'Failed to respond to request.')
        }
    }

    // Open project group chat
    const handleOpenProjectChat = async (project: Project) => {
        setOpeningChat(project._id)
        try {
            const res = await projectApi.getProjectChat(project._id)
            const chat = res.data?.data || res.data
            if (chat?._id) {
                navigate('/chat', { state: { openChatId: chat._id, chatName: chat.name } })
            }
        } catch (err: any) {
            showToast(err?.response?.data?.error || 'Could not open project chat.')
        } finally {
            setOpeningChat(null)
        }
    }

    const isMyProject = (p: Project) => p.creator?._id === user?.id

    const isMember = (p: Project) => {
        if (isMyProject(p)) return true
        return p.team?.some(m => {
            const mId = typeof m.userId === 'object' ? m.userId._id : m.userId
            return mId === user?.id && m.status === 'accepted'
        })
    }

    const hasProjectChat = (p: Project) => !!p.projectChatId

    // ── My Projects: fetch pending requests ──
    const fetchPendingRequests = async (projectId: string) => {
        setRequestsLoading(prev => ({ ...prev, [projectId]: true }))
        try {
            const res = await projectApi.getPendingRequests(projectId)
            const data = res.data?.data?.team || res.data?.data || []
            setPendingRequests(prev => ({ ...prev, [projectId]: Array.isArray(data) ? data : [] }))
        } catch { }
        setRequestsLoading(prev => ({ ...prev, [projectId]: false }))
    }

    const toggleRequests = (projectId: string) => {
        if (expandedRequests[projectId]) {
            setExpandedRequests(prev => ({ ...prev, [projectId]: false }))
        } else {
            setExpandedRequests(prev => ({ ...prev, [projectId]: true }))
            fetchPendingRequests(projectId)
        }
    }

    const handleApproveRequest = async (projectId: string, userId: string) => {
        setRequestAction(prev => ({ ...prev, [userId]: 'accepting' }))
        try {
            await projectApi.approveMember(projectId, userId)
            setPendingRequests(prev => ({
                ...prev, [projectId]: (prev[projectId] || []).filter(r => r.userId?._id !== userId)
            }))
            showToast('✓ Member approved!')
        } catch (err: any) {
            showToast(err?.response?.data?.error || 'Failed to approve')
        }
        setRequestAction(prev => ({ ...prev, [userId]: null }))
    }

    const handleDenyRequest = async (projectId: string, userId: string) => {
        setRequestAction(prev => ({ ...prev, [userId]: 'denying' }))
        try {
            await projectApi.denyMember(projectId, userId)
            setPendingRequests(prev => ({
                ...prev, [projectId]: (prev[projectId] || []).filter(r => r.userId?._id !== userId)
            }))
            showToast('✗ Request denied.')
        } catch (err: any) {
            showToast(err?.response?.data?.error || 'Failed to deny')
        }
        setRequestAction(prev => ({ ...prev, [userId]: null }))
    }

    const hasPendingRequest = (p: Project) => {
        if (!p.team) return false
        return p.team.some(m => {
            const mId = typeof m.userId === 'object' ? m.userId._id : m.userId
            return mId === user?.id && m.status === 'pending'
        })
    }

    const statusClass: Record<string, string> = {
        active: 'status-active', planning: 'status-planning', completed: 'status-completed',
    }

    return (
        <div className="view-enter">
            {/* ── Toast ── */}
            <AnimatePresence>
                {toastMsg && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        style={{
                            position: 'fixed', top: 80, left: '50%', transform: 'translateX(-50%)',
                            background: 'var(--color-surface2)', border: '1px solid rgba(201,168,76,0.3)',
                            color: 'var(--color-text)', padding: '10px 20px', borderRadius: 'var(--radius-full)',
                            fontSize: 13, fontWeight: 600, boxShadow: 'var(--shadow-lg)',
                            zIndex: 9999, whiteSpace: 'nowrap',
                        }}
                    >
                        {toastMsg}
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1>Projects</h1>
                    <p>Discover film projects and find collaborators</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
                    {showCreate ? '✕ Cancel' : '+ New Project'}
                </button>
            </div>

            {/* Tab Bar */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '2px solid var(--border, rgba(255,255,255,0.08))', paddingBottom: 0 }}>
                {(['browse', 'mine'] as const).map(tab => (
                    <button key={tab}
                        onClick={() => setActiveTab(tab)}
                        style={{
                            padding: '8px 20px', fontWeight: 600, fontSize: 14, border: 'none',
                            background: 'none', cursor: 'pointer',
                            borderBottom: activeTab === tab ? '2px solid var(--color-gold, #C9A84C)' : '2px solid transparent',
                            color: activeTab === tab ? 'var(--color-gold, #C9A84C)' : 'var(--color-muted, #888)',
                            marginBottom: -2, transition: 'all 0.2s',
                        }}>
                        {tab === 'browse' ? '🔍 Browse Projects' : '🎬 My Projects'}
                    </button>
                ))}
            </div>

            {/* Create form */}
            {showCreate && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="card card-shadow"
                    style={{ marginBottom: 24, overflow: 'hidden' }}
                >
                    <h3 style={{ marginBottom: 16, fontFamily: 'var(--font-display)', fontSize: 20 }}>Create Project</h3>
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
                                    <option value="preproduction">Pre-production</option>
                                    <option value="production">Production</option>
                                    <option value="postproduction">Post-production</option>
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
                </motion.div>
            )}

            {error && !showCreate && <div className="error-msg mb-4">{error}</div>}

            {loading ? (
                <div className="loading-wrap"><div className="spinner" />Loading projects…</div>
            ) : activeTab === 'browse' ? (
                /* ── BROWSE TAB ── */
                projects.length === 0 ? (
                    <div className="empty-state">
                        <h3>No projects yet</h3>
                        <p>Be the first to post a film project and find collaborators!</p>
                    </div>
                ) : (
                    <div className="projects-grid">
                        {projects.map((p, idx) => {
                            const pendingCount = p.team?.filter(m => m.status === 'pending').length || 0
                            const acceptedCount = p.team?.filter(m => m.status === 'accepted').length || 0
                            const canOpenChat = isMember(p) && hasProjectChat(p)
                            const alreadyApplied = hasPendingRequest(p)

                            return (
                                <motion.div
                                    key={p._id}
                                    className="project-card"
                                    initial={{ opacity: 0, y: 24 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.06, type: 'spring', stiffness: 220, damping: 22 }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                                        <h3 style={{ margin: 0 }}>{p.title}</h3>
                                        <span className={`project-status ${statusClass[p.status] || 'status-planning'}`}>{p.status}</span>
                                    </div>
                                    <p>{p.description || 'No description provided.'}</p>
                                    <ProjectProgressBar status={p.status} />
                                    <div style={{ fontSize: 11, color: 'var(--color-muted)', marginBottom: 8 }}>{statusProgress(p.status)}% complete</div>
                                    <div className="project-meta">
                                        {Array.isArray(p.genre)
                                            ? p.genre.map(g => <span key={g} className="badge badge-muted">{g}</span>)
                                            : p.genre && <span className="badge badge-muted">{p.genre}</span>}
                                    </div>
                                    {p.rolesNeeded && p.rolesNeeded.length > 0 && (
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
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <div className="team-avatars">
                                                <div className="avatar avatar-xs" style={{ background: GRAD_POOL[idx % GRAD_POOL.length] }}>
                                                    {p.creator?.firstName?.[0]}{p.creator?.lastName?.[0]}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-sm text-muted">{p.creator?.firstName} {p.creator?.lastName}</div>
                                                {acceptedCount > 0 && (
                                                    <div style={{ fontSize: 10, color: 'var(--color-teal)', marginTop: 1 }}>👥 {acceptedCount} member{acceptedCount !== 1 ? 's' : ''}</div>
                                                )}
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                            {canOpenChat && (
                                                <button className="btn btn-sm" onClick={() => handleOpenProjectChat(p)} disabled={openingChat === p._id}
                                                    style={{ background: 'linear-gradient(135deg,rgba(45,201,160,0.15),rgba(45,201,160,0.05))', border: '1px solid var(--color-teal)', color: 'var(--color-teal)', fontSize: 12 }}>
                                                    {openingChat === p._id ? '…' : '💬 Project Chat'}
                                                </button>
                                            )}
                                            {!isMyProject(p) && !alreadyApplied && !isMember(p) && (
                                                <button className="btn btn-sm btn-collab" onClick={() => openCollabModal(p)}>🤝 Collaborate</button>
                                            )}
                                            {!isMyProject(p) && alreadyApplied && (
                                                <span style={{ fontSize: 11, color: 'var(--color-gold)', fontWeight: 600 }}>⏳ Request Pending</span>
                                            )}
                                            {!isMyProject(p) && isMember(p) && !canOpenChat && (
                                                <span style={{ fontSize: 11, color: 'var(--color-teal)', fontWeight: 600 }}>✓ Member</span>
                                            )}
                                        </div>
                                    </div>
                                    {isMyProject(p) && pendingCount > 0 && (
                                        <PendingRequestsPanel project={p} onResponse={handleRespond} />
                                    )}
                                </motion.div>
                            )
                        })}
                    </div>
                )
            ) : (
                /* ── MY PROJECTS TAB ── */
                (() => {
                    const myProjects = projects.filter(p => isMyProject(p))
                    if (myProjects.length === 0) return (
                        <div className="empty-state">
                            <h3>No projects yet</h3>
                            <p>Create your first project to start collaborating!</p>
                        </div>
                    )
                    return (
                        <div className="projects-grid">
                            {myProjects.map((p, idx) => {
                                const reqs = pendingRequests[p._id] || []
                                const isExpanded = expandedRequests[p._id]
                                const isLoadingReqs = requestsLoading[p._id]
                                return (
                                    <motion.div key={p._id} className="project-card"
                                        initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.06, type: 'spring', stiffness: 220, damping: 22 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                                            <h3 style={{ margin: 0 }}>{p.title}</h3>
                                            <span className={`project-status ${statusClass[p.status] || 'status-planning'}`}>{p.status}</span>
                                        </div>
                                        <p>{p.description || 'No description provided.'}</p>
                                        <ProjectProgressBar status={p.status} />

                                        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                                            <button onClick={() => toggleRequests(p._id)}
                                                style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.3)', color: 'var(--color-gold, #C9A84C)', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
                                                👥 {isExpanded ? 'Hide' : 'View'} Requests
                                            </button>
                                            <button onClick={() => navigate(`/projects/${p._id}/workspace`)}
                                                style={{ background: 'var(--color-gold, #C9A84C)', color: '#000', border: 'none', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                                                🚀 Open Workspace
                                            </button>
                                        </div>

                                        {isExpanded && (
                                            <div style={{ marginTop: 12 }}>
                                                {isLoadingReqs ? (
                                                    <div style={{ padding: 12, textAlign: 'center' }}><div className="spinner" style={{ width: 20, height: 20 }} /></div>
                                                ) : reqs.length === 0 ? (
                                                    <div style={{ padding: 12, color: 'var(--color-muted)', fontSize: 13 }}>No pending requests</div>
                                                ) : reqs.map((req: any) => (
                                                    <div key={req._id || req.userId?._id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border, rgba(255,255,255,0.08))' }}>
                                                        <div className="avatar avatar-sm" style={{ background: GRAD_POOL[(req.userId?.firstName?.charCodeAt(0) || 0) % GRAD_POOL.length], flexShrink: 0 }}>
                                                            {req.userId?.firstName?.[0]}
                                                        </div>
                                                        <div style={{ flex: 1 }}>
                                                            <div style={{ fontWeight: 600, fontSize: 14 }}>{req.userId?.firstName} {req.userId?.lastName}</div>
                                                            <div style={{ fontSize: 12, color: 'var(--color-muted)' }}>Wants to join as: <strong style={{ color: 'var(--color-gold)' }}>{req.role}</strong></div>
                                                        </div>
                                                        <button onClick={() => handleApproveRequest(p._id, req.userId?._id)}
                                                            disabled={requestAction[req.userId?._id] === 'accepting'}
                                                            style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: 8, padding: '5px 14px', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
                                                            {requestAction[req.userId?._id] === 'accepting' ? '…' : '✓ Accept'}
                                                        </button>
                                                        <button onClick={() => handleDenyRequest(p._id, req.userId?._id)}
                                                            disabled={requestAction[req.userId?._id] === 'denying'}
                                                            style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: 8, padding: '5px 14px', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
                                                            {requestAction[req.userId?._id] === 'denying' ? '…' : '✕ Deny'}
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </motion.div>
                                )
                            })}
                        </div>
                    )
                })()
            )}

            {/* Collaboration Request Modal */}
            {collabProject && (
                <div className="modal-overlay" onClick={() => setCollabProject(null)}>
                    <div className="modal-box" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Request to Collaborate</h2>
                            <button className="modal-close" onClick={() => setCollabProject(null)}>✕</button>
                        </div>
                        <p className="text-muted text-sm" style={{ marginBottom: 16 }}>
                            Project: <strong style={{ color: 'var(--color-text)' }}>{collabProject.title}</strong>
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
                                        {COLLAB_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                                    </select>
                                </div>
                                <div className="input-group">
                                    <label>Why do you want to join? *</label>
                                    <textarea
                                        rows={4}
                                        placeholder="Describe your experience and what you can bring…"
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
