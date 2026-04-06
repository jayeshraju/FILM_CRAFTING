import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { authApi } from '../api/client'

interface User {
    id: string
    email: string
    firstName: string
    lastName: string
    roles: string[]
    avatar?: string
    bio?: string
    location?: string
    website?: string
    skills?: string[]
    followers?: string[]
    following?: string[]
}

interface AuthContextType {
    user: User | null
    token: string | null
    loading: boolean
    login: (email: string, password: string) => Promise<void>
    register: (data: { email: string; password: string; firstName: string; lastName: string; roles?: string[] }) => Promise<void>
    logout: () => void
    refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

/**
 * Strip large fields (like base64 avatar) before saving to localStorage.
 * The avatar can be several MB when it's a real uploaded photo — storing it
 * in localStorage blows the 5MB quota. We rely on refreshUser() (API call)
 * to restore the full user object including avatar on next load instead.
 */
function stripForStorage(u: User): Omit<User, 'avatar'> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { avatar, ...rest } = u as any
    return rest
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null)
    const [token, setToken] = useState<string | null>(localStorage.getItem('fc_token'))
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // Load lightweight user skeleton from localStorage (no avatar stored there)
        const savedUser = localStorage.getItem('fc_user')
        if (savedUser) {
            try { setUser(JSON.parse(savedUser)) } catch { }
        }
        if (token) {
            // Always refresh from API on load — this restores avatar and up-to-date data
            refreshUser().finally(() => setLoading(false))
        } else {
            setLoading(false)
        }
    }, [])

    const refreshUser = async () => {
        try {
            const res = await authApi.getMe()
            const u = res.data?.data || res.data
            setUser(u)
            // Save only non-binary fields to localStorage to avoid quota errors
            try {
                localStorage.setItem('fc_user', JSON.stringify(stripForStorage(u)))
            } catch (storageErr) {
                // If storage still fails (unlikely after stripping), just skip — state is fine
                console.warn('localStorage write skipped:', storageErr)
            }
        } catch {
            // Token expired or invalid
            logout()
        }
    }

    const login = async (email: string, password: string) => {
        const res = await authApi.login({ email, password })
        const { token: t, user: u } = res.data?.data || res.data
        localStorage.setItem('fc_token', t)
        // Strip avatar before storing — avatar comes back via refreshUser() API call
        try {
            localStorage.setItem('fc_user', JSON.stringify(stripForStorage(u)))
        } catch { }
        setToken(t)
        setUser(u)
        // Immediately refresh to get full profile including avatar from DB
        try { await refreshUser() } catch { }
    }

    const register = async (data: { email: string; password: string; firstName: string; lastName: string; roles?: string[] }) => {
        const res = await authApi.register(data)
        const { token: t, user: u } = res.data?.data || res.data
        localStorage.setItem('fc_token', t)
        try {
            localStorage.setItem('fc_user', JSON.stringify(stripForStorage(u)))
        } catch { }
        setToken(t)
        setUser(u)
        // After registration, update roles if provided
        if (data.roles && data.roles.length > 0) {
            try {
                const { userApi } = await import('../api/client')
                await userApi.updateProfile({ roles: data.roles })
                await refreshUser()
            } catch { }
        }
    }

    const logout = () => {
        localStorage.removeItem('fc_token')
        localStorage.removeItem('fc_user')
        setToken(null)
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used within AuthProvider')
    return ctx
}
