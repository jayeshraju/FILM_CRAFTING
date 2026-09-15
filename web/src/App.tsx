import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { SocketProvider, useSocket } from './contexts/SocketContext'
import AuthPage from './pages/AuthPage'
import FeedPage from './pages/FeedPage'
import ProfilePage from './pages/ProfilePage'
import ProjectsPage from './pages/ProjectsPage'
import ExplorePage from './pages/ExplorePage'
import ChatPage from './pages/ChatPage'
import NotificationsPage from './pages/NotificationsPage'
import WorkspacePage from './pages/WorkspacePage'
import IntroVideo from './components/IntroVideo'

// ---- SVG Icons ----
const Icons = {
    feed: (
        <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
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
    { path: '/feed',          label: 'Feed',          icon: Icons.feed },
    { path: '/explore',       label: 'Discover',      icon: Icons.explore },
    { path: '/projects',      label: 'Projects',      icon: Icons.projects },
    { path: '/chat',          label: 'Messages',      icon: Icons.chat },
    { path: '/notifications', label: 'Notifications', icon: Icons.notifications, isNotif: true },
    { path: '/profile',       label: 'My Profile',    icon: Icons.profile },
]

// Page transition variants
const pageVariants = {
    initial:  { opacity: 0, y: 14 },
    animate:  { opacity: 1, y: 0 },
    exit:     { opacity: 0, y: -10 },
}

const pageTransition = { type: 'tween' as const, duration: 0.22, ease: 'easeOut' as const }

function Sidebar() {
    const { user, logout } = useAuth()
    const { unreadCount } = useSocket()
    const navigate = useNavigate()
    const location = useLocation()
    const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase()

    return (
        <div className="sidebar">
            {/* Gold gradient logo */}
            <span className="sidebar-logo">🎬 FilmCraft</span>

            <nav className="nav-links">
                {NAV_ITEMS.map(item => (
                    <button
                        key={item.path}
                        className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
                        onClick={() => navigate(item.path)}
                    >
                        {item.icon}
                        {item.label}
                        {item.isNotif && unreadCount > 0 && (
                            <span style={{
                                marginLeft: 'auto',
                                background: '#ef4444',
                                color: '#fff',
                                fontSize: 10,
                                fontWeight: 700,
                                minWidth: 18,
                                height: 18,
                                borderRadius: 10,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '0 5px',
                                lineHeight: 1,
                            }}>
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </button>
                ))}
            </nav>

            <div className="divider" />

            {/* User info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', marginBottom: 8 }}>
                <div
                    className="avatar avatar-sm"
                    style={{ background: 'linear-gradient(135deg,#C9A84C,#2DC9A0)' }}
                >
                    {initials}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {user?.firstName} {user?.lastName}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--color-muted)' }}>
                        {user?.roles?.[0]?.replace('_', ' ') || 'Filmmaker'}
                    </div>
                </div>
            </div>

            <button className="nav-link" onClick={logout} style={{ color: 'var(--color-red)' }}>
                {Icons.logout} Sign Out
            </button>
        </div>
    )
}

function AppLayout() {
    const { user, loading } = useAuth()
    const location = useLocation()
    const isChat = location.pathname === '/chat'
    const [showIntro, setShowIntro] = useState(true)

    // Show intro every time user is loaded (fresh page load)
    useEffect(() => {
        if (user) {
            console.log('🎬 AppLayout: User logged in, showing intro video')
            setShowIntro(true)
        }
    }, [user?.id]) // Reset intro when user changes

    const handleIntroComplete = () => {
        console.log('✅ Intro complete, hiding video')
        setShowIntro(false)
    }

    if (loading) {
        return (
            <div className="loading-wrap" style={{ height: '100vh' }}>
                <div className="spinner" />
                <span style={{ color: 'var(--color-muted)', fontSize: 14 }}>Loading FilmCraft…</span>
            </div>
        )
    }

    if (!user) {
        return (
            <AnimatePresence mode="wait">
                <Routes location={location} key={location.pathname}>
                    <Route path="*" element={<AuthPage />} />
                </Routes>
            </AnimatePresence>
        )
    }

    return (
        <div className="app-layout">
            {showIntro && user && <IntroVideo onComplete={handleIntroComplete} />}
            <Sidebar />
            <main
                className="main-content"
                style={isChat ? { maxWidth: '100%', paddingRight: 0, paddingLeft: 0, paddingTop: 0 } : {}}
            >
                <AnimatePresence mode="wait">
                    <motion.div
                        key={location.pathname}
                        variants={pageVariants}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        transition={pageTransition}
                        style={{ width: '100%' }}
                    >
                        <Routes location={location}>
                            <Route path="/"             element={<Navigate to="/feed" replace />} />
                            <Route path="/feed"          element={<FeedPage />} />
                            <Route path="/explore"       element={<ExplorePage />} />
                            <Route path="/projects"      element={<ProjectsPage />} />
                            <Route path="/chat"          element={<ChatPage />} />
                            <Route path="/notifications" element={<NotificationsPage />} />
                            <Route path="/projects/:projectId/workspace" element={<WorkspacePage />} />
                            <Route path="/profile"       element={<ProfilePage />} />
                            <Route path="*"              element={<Navigate to="/feed" replace />} />
                        </Routes>
                    </motion.div>
                </AnimatePresence>
            </main>
        </div>
    )
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <SocketProvider>
                    <AppLayout />
                </SocketProvider>
            </AuthProvider>
        </BrowserRouter>
    )
}
