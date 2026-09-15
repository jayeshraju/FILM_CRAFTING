import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { projectApi, taskApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

const TASK_STATUSES = ['todo', 'in-progress', 'review', 'completed']
const STATUS_LABELS: Record<string, string> = { 'todo': 'To Do', 'in-progress': 'In Progress', 'review': 'Review', 'completed': 'Done' }
const STATUS_COLORS: Record<string, string> = { 'todo': '#64748b', 'in-progress': '#3b82f6', 'review': '#f59e0b', 'completed': '#22c55e' }

export default function WorkspacePage() {
    const { projectId } = useParams<{ projectId: string }>()
    const navigate = useNavigate()
    const { user } = useAuth()
    const [workspace, setWorkspace] = useState<any>(null)
    const [tasks, setTasks] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [activeSection, setActiveSection] = useState<'overview' | 'crew' | 'tasks'>('overview')
    const [showTaskForm, setShowTaskForm] = useState(false)
    const [taskForm, setTaskForm] = useState({ title: '', description: '', assignee: '', priority: 'medium', dueDate: '' })
    const [creatingTask, setCreatingTask] = useState(false)

    useEffect(() => {
        const load = async () => {
            try {
                const res = await projectApi.getWorkspace(projectId!)
                setWorkspace(res.data?.data || res.data)
                const taskRes = await taskApi.getProjectTasks(projectId!)
                setTasks(taskRes.data?.data || taskRes.data || [])
            } catch (err: any) {
                const status = err?.response?.status
                setError(status === 403
                    ? '🔒 Access denied. You must be an accepted crew member to view this workspace.'
                    : 'Failed to load workspace.')
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [projectId])

    const handleCreateTask = async () => {
        if (!taskForm.title.trim()) return
        setCreatingTask(true)
        try {
            const res = await taskApi.createTask(projectId!, taskForm)
            setTasks(prev => [res.data?.data || res.data, ...prev])
            setShowTaskForm(false)
            setTaskForm({ title: '', description: '', assignee: '', priority: 'medium', dueDate: '' })
        } catch (err: any) {
            alert(err?.response?.data?.error || 'Failed to create task')
        } finally {
            setCreatingTask(false)
        }
    }

    const handleStatusChange = async (taskId: string, newStatus: string) => {
        try {
            await taskApi.updateTask(taskId, { status: newStatus })
            setTasks(prev => prev.map(t => t._id === taskId ? { ...t, status: newStatus } : t))
        } catch { }
    }

    const handleDeleteTask = async (taskId: string) => {
        if (!confirm('Delete this task?')) return
        try {
            await taskApi.deleteTask(taskId)
            setTasks(prev => prev.filter(t => t._id !== taskId))
        } catch { }
    }

    if (loading) {
        return (
            <div className="view-enter" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <div style={{ textAlign: 'center' }}>
                    <div className="spinner" style={{ marginBottom: 16 }} />
                    <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>Loading workspace…</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="view-enter" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <div style={{ textAlign: 'center', padding: 60 }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
                    <h2 style={{ color: 'var(--color-text)', marginBottom: 8 }}>{error}</h2>
                    <button onClick={() => navigate('/projects')} className="btn btn-primary" style={{ marginTop: 16 }}>
                        ← Back to Projects
                    </button>
                </div>
            </div>
        )
    }

    if (!workspace) return null

    const accepted = workspace?.team?.filter((m: any) => m.status === 'accepted') || []

    const statusColors: Record<string, string> = {
        planning: '#C9A84C', preproduction: '#9b59b6', production: '#2DC9A0',
        postproduction: '#3498db', completed: '#27ae60',
    }

    const sections = [
        { id: 'overview' as const, label: '📋 Overview' },
        { id: 'crew' as const, label: '👥 Crew' },
        { id: 'tasks' as const, label: '✅ Tasks' },
    ]

    return (
        <div className="view-enter">
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <div>
                    <button onClick={() => navigate('/projects')}
                        style={{ background: 'none', border: 'none', color: 'var(--color-muted)', cursor: 'pointer', fontSize: 13, fontWeight: 600, marginBottom: 8, display: 'block' }}>
                        ← Back to Projects
                    </button>
                    <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>{workspace?.title}</h1>
                    <p style={{ margin: '4px 0 0', color: 'var(--color-muted)', fontSize: 14 }}>
                        {Array.isArray(workspace?.genre) ? workspace.genre.join(', ') : workspace?.genre} · {workspace?.status}
                    </p>
                </div>
                <span style={{
                    padding: '6px 16px', borderRadius: 20, fontSize: 12, fontWeight: 700, textTransform: 'uppercase',
                    background: `${statusColors[workspace?.status] || '#C9A84C'}20`,
                    color: statusColors[workspace?.status] || '#C9A84C',
                    border: `1px solid ${statusColors[workspace?.status] || '#C9A84C'}40`,
                }}>
                    🎬 Workspace
                </span>
            </div>

            {/* Section Tabs */}
            <div style={{ display: 'flex', gap: 4, borderBottom: '2px solid var(--border, rgba(255,255,255,0.08))', marginBottom: 24 }}>
                {sections.map(s => (
                    <button key={s.id} onClick={() => setActiveSection(s.id)}
                        style={{
                            padding: '8px 20px', fontWeight: 600, fontSize: 14, border: 'none',
                            background: 'none', cursor: 'pointer',
                            borderBottom: activeSection === s.id ? '2px solid var(--color-gold, #C9A84C)' : '2px solid transparent',
                            color: activeSection === s.id ? 'var(--color-gold, #C9A84C)' : 'var(--color-muted, #888)',
                            marginBottom: -2, transition: 'all 0.2s',
                        }}>
                        {s.label}
                    </button>
                ))}
            </div>

            {/* Overview */}
            {activeSection === 'overview' && (
                <div className="card card-shadow" style={{ padding: 28 }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, marginBottom: 12 }}>{workspace?.title}</h2>
                    <p style={{ color: 'var(--color-muted)', fontSize: 15, lineHeight: 1.7, marginBottom: 20 }}>
                        {workspace?.description || 'No description provided.'}
                    </p>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                        {Array.isArray(workspace?.genre) && workspace.genre.map((g: string) => (
                            <span key={g} className="badge badge-muted">{g}</span>
                        ))}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 20 }}>
                        {[
                            { label: 'Creator', value: `${workspace?.creator?.firstName} ${workspace?.creator?.lastName}` },
                            { label: 'Crew Members', value: accepted.length },
                            { label: 'Tasks', value: tasks.length },
                        ].map(stat => (
                            <div key={stat.label} style={{
                                background: 'var(--color-surface2, rgba(255,255,255,0.04))',
                                borderRadius: 10, padding: 16, textAlign: 'center',
                                border: '1px solid var(--border, rgba(255,255,255,0.08))',
                            }}>
                                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--color-gold, #C9A84C)' }}>{stat.value}</div>
                                <div style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 4 }}>{stat.label}</div>
                            </div>
                        ))}
                    </div>

                    {workspace?.createdAt && (
                        <div style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 16 }}>
                            Project created: {new Date(workspace.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </div>
                    )}
                </div>
            )}

            {/* Crew */}
            {activeSection === 'crew' && (
                <div className="card card-shadow" style={{ padding: 28 }}>
                    <h3 style={{ marginTop: 0, fontFamily: 'var(--font-display)' }}>👑 Director / Creator</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, padding: '12px 0', borderBottom: '1px solid var(--border, rgba(255,255,255,0.08))' }}>
                        <div className="avatar avatar-md" style={{ background: 'linear-gradient(135deg,#C9A84C,#F0CC6E)' }}>
                            {workspace?.creator?.firstName?.[0]}
                        </div>
                        <div>
                            <div style={{ fontWeight: 600 }}>{workspace?.creator?.firstName} {workspace?.creator?.lastName}</div>
                            <div style={{ fontSize: 13, color: 'var(--color-muted)' }}>Project Creator</div>
                        </div>
                        <span style={{ marginLeft: 'auto', fontSize: 12, color: '#C9A84C', fontWeight: 600 }}>👑 Creator</span>
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-display)' }}>✅ Accepted Crew ({accepted.length})</h3>
                    {accepted.length === 0 ? (
                        <p style={{ color: 'var(--color-muted)' }}>No crew members yet.</p>
                    ) : accepted.map((m: any) => (
                        <div key={m._id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border, rgba(255,255,255,0.08))' }}>
                            <div className="avatar avatar-sm" style={{ background: 'linear-gradient(135deg,#2DC9A0,#1abc9c)' }}>
                                {m.userId?.firstName?.[0]}
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 600 }}>{m.userId?.firstName} {m.userId?.lastName}</div>
                                <div style={{ fontSize: 13, color: 'var(--color-muted)' }}>{m.role}</div>
                            </div>
                            <span style={{ color: '#22c55e', fontSize: 13, fontWeight: 700 }}>✓ Crew</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Tasks */}
            {activeSection === 'tasks' && (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h3 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>Project Tasks ({tasks.length})</h3>
                        <button onClick={() => setShowTaskForm(v => !v)}
                            className="btn btn-primary" style={{ fontSize: 13 }}>
                            {showTaskForm ? '✕ Cancel' : '+ New Task'}
                        </button>
                    </div>

                    {showTaskForm && (
                        <div className="card card-shadow" style={{ padding: 20, marginBottom: 20 }}>
                            <h4 style={{ margin: '0 0 12px', fontFamily: 'var(--font-display)' }}>Create Task</h4>
                            <div className="input-group" style={{ marginBottom: 10 }}>
                                <input placeholder="Task title *" value={taskForm.title}
                                    onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} />
                            </div>
                            <div className="input-group" style={{ marginBottom: 10 }}>
                                <textarea placeholder="Description" value={taskForm.description}
                                    onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))}
                                    rows={3} />
                            </div>
                            <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                                <div className="input-group" style={{ flex: 1 }}>
                                    <label style={{ fontSize: 12 }}>Priority</label>
                                    <select value={taskForm.priority}
                                        onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value }))}>
                                        {['low', 'medium', 'high', 'urgent'].map(p => <option key={p} value={p}>{p}</option>)}
                                    </select>
                                </div>
                                <div className="input-group" style={{ flex: 2 }}>
                                    <label style={{ fontSize: 12 }}>Assign to</label>
                                    <select value={taskForm.assignee}
                                        onChange={e => setTaskForm(f => ({ ...f, assignee: e.target.value }))}>
                                        <option value="">Unassigned</option>
                                        {accepted.map((m: any) => (
                                            <option key={m.userId?._id} value={m.userId?._id}>
                                                {m.userId?.firstName} {m.userId?.lastName}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="input-group" style={{ flex: 1 }}>
                                    <label style={{ fontSize: 12 }}>Due date</label>
                                    <input type="date" value={taskForm.dueDate}
                                        onChange={e => setTaskForm(f => ({ ...f, dueDate: e.target.value }))} />
                                </div>
                            </div>
                            <button onClick={handleCreateTask} disabled={creatingTask || !taskForm.title.trim()}
                                className="btn btn-primary" style={{ width: '100%' }}>
                                {creatingTask ? 'Creating…' : '🎬 Create Task'}
                            </button>
                        </div>
                    )}

                    {/* Kanban columns */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                        {TASK_STATUSES.map(status => (
                            <div key={status} style={{
                                background: 'var(--color-surface2, rgba(255,255,255,0.03))',
                                borderRadius: 12, padding: 14,
                                border: '1px solid var(--border, rgba(255,255,255,0.08))',
                                minHeight: 200,
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLORS[status] }} />
                                    <span style={{ fontWeight: 700, fontSize: 13 }}>{STATUS_LABELS[status]}</span>
                                    <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--color-muted)', background: 'var(--color-surface2, rgba(255,255,255,0.06))', borderRadius: 10, padding: '1px 8px' }}>
                                        {tasks.filter(t => t.status === status).length}
                                    </span>
                                </div>
                                {tasks.filter(t => t.status === status).map(task => {
                                    const priorityColors: Record<string, string> = {
                                        urgent: '#ef4444', high: '#f59e0b', medium: '#3b82f6', low: '#64748b'
                                    }
                                    return (
                                        <div key={task._id} style={{
                                            background: 'var(--color-surface, rgba(255,255,255,0.04))',
                                            borderRadius: 8, padding: 12, marginBottom: 10,
                                            border: '1px solid var(--border, rgba(255,255,255,0.06))',
                                            transition: 'transform 0.15s, box-shadow 0.15s',
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                                                <div style={{ fontWeight: 600, fontSize: 14, flex: 1 }}>{task.title}</div>
                                                <button onClick={() => handleDeleteTask(task._id)}
                                                    style={{ background: 'none', border: 'none', color: 'var(--color-muted)', cursor: 'pointer', fontSize: 14, padding: '0 0 0 8px', opacity: 0.5 }}
                                                    title="Delete task">✕</button>
                                            </div>
                                            {task.description && (
                                                <div style={{ fontSize: 12, color: 'var(--color-muted)', marginBottom: 6, lineHeight: 1.4 }}>
                                                    {task.description.length > 60 ? task.description.slice(0, 60) + '…' : task.description}
                                                </div>
                                            )}
                                            {task.assignee && (
                                                <div style={{ fontSize: 12, color: 'var(--color-muted)', marginBottom: 6 }}>
                                                    👤 {task.assignee?.firstName} {task.assignee?.lastName}
                                                </div>
                                            )}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                                {task.priority && (
                                                    <span style={{
                                                        fontSize: 10, fontWeight: 700, padding: '2px 6px',
                                                        borderRadius: 4, textTransform: 'uppercase',
                                                        background: `${priorityColors[task.priority] || '#64748b'}20`,
                                                        color: priorityColors[task.priority] || '#64748b',
                                                    }}>{task.priority}</span>
                                                )}
                                                {task.dueDate && (
                                                    <span style={{ fontSize: 10, color: 'var(--color-muted)' }}>
                                                        📅 {new Date(task.dueDate).toLocaleDateString()}
                                                    </span>
                                                )}
                                            </div>
                                            <select value={task.status} onChange={e => handleStatusChange(task._id, e.target.value)}
                                                style={{
                                                    width: '100%', fontSize: 11, padding: '4px 6px', borderRadius: 6,
                                                    border: '1px solid var(--border, rgba(255,255,255,0.08))',
                                                    background: 'var(--color-surface2, rgba(255,255,255,0.04))',
                                                    color: 'var(--color-text)', cursor: 'pointer',
                                                }}>
                                                {TASK_STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                                            </select>
                                        </div>
                                    )
                                })}
                                {tasks.filter(t => t.status === status).length === 0 && (
                                    <div style={{ padding: 16, textAlign: 'center', color: 'var(--color-muted)', fontSize: 12, opacity: 0.5 }}>
                                        No tasks
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
