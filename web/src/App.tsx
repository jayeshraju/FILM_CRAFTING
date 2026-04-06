import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import AuthPage from './pages/AuthPage'
import FeedPage from './pages/FeedPage'
import ProfilePage from './pages/ProfilePage'
import ProjectsPage from './pages/ProjectsPage'
import ExplorePage from './pages/ExplorePage'
import ChatPage from './pages/ChatPage'
import NotificationsPage from './pages/NotificationsPage'

// Icons
const Icons = {
    feed: (
        <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
        </svg>
    ),
    explore: (
        <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
    ),
    projects: (
        <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" />
        </svg>
    ),
    chat: (
        <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
    ),
    notifications: (
        <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" />
        </svg>
    ),
    profile: (
        <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
        </svg>
    ),
    logout: (
        <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
    ),
}

const NAV_ITEMS = [
    { path: '/feed', label: 'Feed', icon: Icons.feed },
    { path: '/explore', label: 'Explore', icon: Icons.explore },
    { path: '/projects', label: 'Projects', icon: Icons.projects },
    { path: '/chat', label: 'Messages', icon: Icons.chat },
    { path: '/notifications', label: 'Notifications', icon: Icons.notifications },
    { path: '/profile', label: 'My Profile', icon: Icons.profile },
]

function Sidebar() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase()

    return (
        <div className="sidebar">
            <div className="sidebar-logo">🎬 FilmCraft</div>
            <nav className="nav-links">
                {NAV_ITEMS.map(item => (
                    <button
                        key={item.path}
                        className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                        onClick={() => navigate(item.path)}
                    >
                        {item.icon}
                        {item.label}
                    </button>
                ))}
            </nav>
            <div className="divider" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', marginBottom: 8 }}>
                <div className="avatar avatar-sm">{initials}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {user?.firstName} {user?.lastName}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {user?.roles?.[0]?.replace('_', ' ') || 'Filmmaker'}
                    </div>
                </div>
            </div>
            <button className="nav-link" onClick={logout}>
                {Icons.logout} Sign Out
            </button>
        </div>
    )
}

function AppLayout() {
    const { user, loading } = useAuth()
    const location = useLocation()
    const isChat = location.pathname === '/chat'

    if (loading) {
        return (
            <div className="loading-wrap" style={{ height: '100vh' }}>
                <div className="spinner" />
                <span>Loading FilmCraft…</span>
            </div>
        )
    }

    if (!user) {
        return (
            <Routes>
                <Route path="*" element={<AuthPage />} />
            </Routes>
        )
    }

    return (
        <div className="app-layout">
            <Sidebar />
            <main className="main-content" style={isChat ? { maxWidth: '100%', paddingRight: 0 } : {}}>
                <Routes>
                    <Route path="/" element={<Navigate to="/feed" replace />} />
                    <Route path="/feed" element={<FeedPage />} />
                    <Route path="/explore" element={<ExplorePage />} />
                    <Route path="/projects" element={<ProjectsPage />} />
                    <Route path="/chat" element={<ChatPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="*" element={<Navigate to="/feed" replace />} />
                </Routes>
            </main>
        </div>
    )
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppLayout />
            </AuthProvider>
        </BrowserRouter>
    )
}
