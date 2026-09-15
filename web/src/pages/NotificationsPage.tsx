import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { notifApi } from '../api/client'
import apiClient from '../api/client'
import { useNavigate } from 'react-router-dom'
import { useSocket } from '../contexts/SocketContext'

interface Notification {
    _id: string
    type: string
    content: string
    message?: string
    isRead: boolean
    read?: boolean
    createdAt: string
    actor?: { _id?: string; firstName: string; lastName: string }
    from?: { _id?: string; firstName: string; lastName: string }
    relatedId?: string
    refId?: string
}

const typeIcon: Record<string, string> = {
    follow: '👤',
    like: '❤️',
    comment: '💬',
    project_invite: '🎬',
    message: '✉️',
    task_assigned: '✅',
    collaboration_request: '🤝',
    collaboration_denied: '❌',
}

const typeLabel: Record<string, string> = {
    follow: 'New follower',
    like: 'Post liked',
    comment: 'New comment',
    project_invite: 'Project invite',
    message: 'New message',
    task_assigned: 'Task assigned',
    collaboration_request: 'Collaboration request',
    collaboration_denied: 'Request declined',
}

const typeRoute: Record<string, string> = {
    follow: '/explore',
    like: '/feed',
    comment: '/feed',
    project_invite: '/projects',
    collaboration_denied: '/projects',
    message: '/chat',
    task_assigned: '/projects',
}

function timeAgo(d: string): string {
    const diff = Date.now() - new Date(d).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
}

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [loading, setLoading] = useState(true)
    const navigate = useNavigate()
    const { resetUnread, latestNotification } = useSocket()

    const [actionLoading, setActionLoading] = useState<Record<string, 'accepting' | 'denying' | null>>({})
    const [actionResult, setActionResult] = useState<Record<string, 'accepted' | 'denied' | null>>({})

    const fetchNotifs = async () => {
        try {
            const res = await notifApi.getAll()
            const raw = res.data?.data || res.data || []
            // Normalize backend fields to consistent names
            const data = (Array.isArray(raw) ? raw : []).map((n: any) => ({
                ...n,
                message: n.message || n.content || '',
                read: n.read ?? n.isRead ?? false,
                from: n.from || n.actor || null,
                refId: n.refId || n.relatedId || null,
            }))
            setNotifications(data)
        } catch { }
        setLoading(false)
    }

    useEffect(() => { fetchNotifs() }, [])

    // Reset sidebar unread badge when visiting this page
    useEffect(() => { resetUnread() }, [])

    // Prepend live notifications from socket
    useEffect(() => {
        if (!latestNotification) return
        setNotifications(prev => {
            // Avoid duplicates
            if (prev.some(n => n._id === latestNotification._id)) return prev
            const normalized = {
                ...latestNotification,
                message: latestNotification.message || latestNotification.content || '',
                read: false,
                from: latestNotification.from || latestNotification.actor || null,
                refId: latestNotification.refId || latestNotification.relatedId || null,
            }
            return [normalized, ...prev]
        })
    }, [latestNotification])

    const handleClick = async (notif: Notification) => {
        // Don't navigate for collaboration_request — those have inline buttons
        if (notif.type === 'collaboration_request') return

        if (!notif.read && !notif.isRead) {
            try {
                await notifApi.markRead(notif._id)
                setNotifications(ns => ns.map(n => n._id === notif._id ? { ...n, read: true, isRead: true } : n))
            } catch { }
        }
        const route = typeRoute[notif.type]
        if (route) navigate(route)
    }

    const handleApprove = async (notif: Notification) => {
        setActionLoading(prev => ({ ...prev, [notif._id]: 'accepting' }))
        try {
            await apiClient.post(`/projects/${notif.refId}/approve`, { userId: notif.from?._id })
            setActionResult(prev => ({ ...prev, [notif._id]: 'accepted' }))
            // Mark as read
            if (!notif.read) {
                try {
                    await notifApi.markRead(notif._id)
                    setNotifications(ns => ns.map(n => n._id === notif._id ? { ...n, read: true } : n))
                } catch { }
            }
        } catch (err: any) {
            alert(err?.response?.data?.error || 'Failed to approve')
        } finally {
            setActionLoading(prev => ({ ...prev, [notif._id]: null }))
        }
    }

    const handleDeny = async (notif: Notification) => {
        setActionLoading(prev => ({ ...prev, [notif._id]: 'denying' }))
        try {
            await apiClient.post(`/projects/${notif.refId}/deny`, { userId: notif.from?._id })
            setActionResult(prev => ({ ...prev, [notif._id]: 'denied' }))
            // Mark as read
            if (!notif.read) {
                try {
                    await notifApi.markRead(notif._id)
                    setNotifications(ns => ns.map(n => n._id === notif._id ? { ...n, read: true } : n))
                } catch { }
            }
        } catch (err: any) {
            alert(err?.response?.data?.error || 'Failed to deny')
        } finally {
            setActionLoading(prev => ({ ...prev, [notif._id]: null }))
        }
    }

    const markAllRead = async () => {
        try {
            await notifApi.markAllRead()
            setNotifications(ns => ns.map(n => ({ ...n, read: true })))
        } catch { }
    }

    const unreadCount = notifications.filter(n => !n.read).length

    return (
        <div className="view-enter">
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1>Notifications</h1>
                    <p>{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}</p>
                </div>
                {unreadCount > 0 && (
                    <button className="btn btn-secondary btn-sm" onClick={markAllRead}>
                        ✓ Mark all read
                    </button>
                )}
            </div>

            {loading ? (
                <div className="loading-wrap"><div className="spinner" />Loading notifications…</div>
            ) : notifications.length === 0 ? (
                <div className="empty-state">
                    <h3>No notifications yet</h3>
                    <p>When someone follows you, likes your posts, or sends updates, you'll see them here.</p>
                </div>
            ) : (
                <div className="notif-list">
                    <AnimatePresence>
                        {notifications.map((notif, i) => {
                            const isCollabRequest = notif.type === 'collaboration_request'
                            const hasRoute = !isCollabRequest && !!typeRoute[notif.type]
                            return (
                                <motion.div
                                    key={notif._id}
                                    initial={{ opacity: 0, x: -16 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                    className={`notif-item ${!notif.read ? 'notif-unread' : ''} ${hasRoute ? 'notif-clickable' : ''}`}
                                    onClick={() => handleClick(notif)}
                                >
                                    <div className="notif-icon">
                                        {typeIcon[notif.type] || '🔔'}
                                    </div>
                                    <div className="notif-body">
                                        <div className="notif-text">
                                            {notif.from && (
                                                <strong>{notif.from.firstName} {notif.from.lastName} </strong>
                                            )}
                                            {notif.message}
                                        </div>
                                        <div className="notif-meta">
                                            <span className="notif-type-label">{typeLabel[notif.type] || notif.type}</span>
                                            <span>·</span>
                                            <span>{timeAgo(notif.createdAt)}</span>
                                            {hasRoute && <span className="notif-goto">→ View</span>}
                                        </div>

                                        {/* Inline Accept/Deny for collaboration requests */}
                                        {isCollabRequest && (
                                            <div style={{ marginTop: 10 }}>
                                                {actionResult[notif._id] === 'accepted' ? (
                                                    <span style={{
                                                        display: 'inline-block', padding: '4px 14px',
                                                        background: 'rgba(34,197,94,0.15)', color: '#22c55e',
                                                        borderRadius: 8, fontSize: 13, fontWeight: 600,
                                                    }}>✓ Accepted</span>
                                                ) : actionResult[notif._id] === 'denied' ? (
                                                    <span style={{
                                                        display: 'inline-block', padding: '4px 14px',
                                                        background: 'rgba(239,68,68,0.15)', color: '#ef4444',
                                                        borderRadius: 8, fontSize: 13, fontWeight: 600,
                                                    }}>✕ Denied</span>
                                                ) : (
                                                    <div style={{ display: 'flex', gap: 8 }}>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleApprove(notif) }}
                                                            disabled={!!actionLoading[notif._id]}
                                                            style={{
                                                                background: '#22c55e', color: '#fff', border: 'none',
                                                                borderRadius: 8, padding: '6px 16px', cursor: 'pointer',
                                                                fontWeight: 600, fontSize: 13,
                                                                opacity: actionLoading[notif._id] ? 0.7 : 1,
                                                            }}
                                                        >
                                                            {actionLoading[notif._id] === 'accepting' ? 'Accepting…' : '✓ Accept'}
                                                        </button>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleDeny(notif) }}
                                                            disabled={!!actionLoading[notif._id]}
                                                            style={{
                                                                background: '#ef4444', color: '#fff', border: 'none',
                                                                borderRadius: 8, padding: '6px 16px', cursor: 'pointer',
                                                                fontWeight: 600, fontSize: 13,
                                                                opacity: actionLoading[notif._id] ? 0.7 : 1,
                                                            }}
                                                        >
                                                            {actionLoading[notif._id] === 'denying' ? 'Denying…' : '✕ Deny'}
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    {!notif.read && <div className="notif-dot" />}
                                </motion.div>
                            )
                        })}
                    </AnimatePresence>
                </div>
            )}
        </div>
    )
}
