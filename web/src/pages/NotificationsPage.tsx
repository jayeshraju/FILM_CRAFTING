import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { notifApi } from '../api/client'

interface Notification {
    _id: string
    type: string
    message: string
    read: boolean
    createdAt: string
    from?: { _id?: string; firstName: string; lastName: string }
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
}

const typeLabel: Record<string, string> = {
    follow: 'New follower',
    like: 'Post liked',
    comment: 'New comment',
    project_invite: 'Project invite',
    message: 'New message',
    task_assigned: 'Task assigned',
    collaboration_request: 'Collaboration request',
}

// Map notification type → route to navigate to
const typeRoute: Record<string, string> = {
    follow: '/explore',
    like: '/feed',
    comment: '/feed',
    project_invite: '/projects',
    collaboration_request: '/projects',
    message: '/chat',
    task_assigned: '/projects',
}

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [loading, setLoading] = useState(true)
    const navigate = useNavigate()

    const fetchNotifs = async () => {
        try {
            const res = await notifApi.getAll()
            const data = res.data?.data || res.data || []
            setNotifications(Array.isArray(data) ? data : [])
        } catch { }
        setLoading(false)
    }

    useEffect(() => { fetchNotifs() }, [])

    const handleClick = async (notif: Notification) => {
        // Mark as read
        if (!notif.read) {
            try {
                await notifApi.markRead(notif._id)
                setNotifications(ns => ns.map(n => n._id === notif._id ? { ...n, read: true } : n))
            } catch { }
        }
        // Navigate to relevant page
        const route = typeRoute[notif.type]
        if (route) navigate(route)
    }

    const markAllRead = async () => {
        try {
            await notifApi.markAllRead()
            setNotifications(ns => ns.map(n => ({ ...n, read: true })))
        } catch { }
    }

    const timeAgo = (d: string) => {
        const diff = Date.now() - new Date(d).getTime()
        const mins = Math.floor(diff / 60000)
        if (mins < 1) return 'just now'
        if (mins < 60) return `${mins}m ago`
        const hrs = Math.floor(mins / 60)
        if (hrs < 24) return `${hrs}h ago`
        return `${Math.floor(hrs / 24)}d ago`
    }

    const unreadCount = notifications.filter(n => !n.read).length

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1>Notifications</h1>
                    <p>{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}</p>
                </div>
                {unreadCount > 0 && (
                    <button className="btn btn-secondary btn-sm" onClick={markAllRead}>
                        ✓ Mark all as read
                    </button>
                )}
            </div>

            {loading ? (
                <div className="loading-wrap"><div className="spinner" /> Loading notifications…</div>
            ) : notifications.length === 0 ? (
                <div className="empty-state">
                    <h3>No notifications yet</h3>
                    <p>When someone follows you, likes your posts, or sends updates, you'll see them here.</p>
                </div>
            ) : (
                <div className="notif-list">
                    {notifications.map(notif => {
                        const hasRoute = !!typeRoute[notif.type]
                        return (
                            <div
                                key={notif._id}
                                className={`notif-item ${!notif.read ? 'notif-unread' : ''} ${hasRoute ? 'notif-clickable' : ''}`}
                                onClick={() => handleClick(notif)}
                                title={hasRoute ? `Go to ${typeRoute[notif.type]}` : undefined}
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
                                </div>
                                {!notif.read && <div className="notif-dot" />}
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
