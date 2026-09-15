import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuth } from './AuthContext'
import { notifApi } from '../api/client'

interface SocketContextType {
    socket: Socket | null
    unreadCount: number
    resetUnread: () => void
    latestNotification: any | null
}

const SocketContext = createContext<SocketContextType>({
    socket: null,
    unreadCount: 0,
    resetUnread: () => {},
    latestNotification: null,
})

export const useSocket = () => useContext(SocketContext)

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
    const { user, token } = useAuth()
    const socketRef = useRef<Socket | null>(null)
    const [unreadCount, setUnreadCount] = useState(0)
    const [latestNotification, setLatestNotification] = useState<any>(null)

    // Fetch initial unread count from API
    const fetchUnreadCount = useCallback(async () => {
        try {
            const res = await notifApi.unreadCount()
            const count = res.data?.data?.count ?? res.data?.data ?? res.data?.count ?? 0
            setUnreadCount(typeof count === 'number' ? count : 0)
        } catch {
            // Silently fail — sidebar just won't show badge
        }
    }, [])

    useEffect(() => {
        if (!user || !token) {
            // Not logged in — disconnect any existing socket
            if (socketRef.current) {
                socketRef.current.disconnect()
                socketRef.current = null
            }
            setUnreadCount(0)
            return
        }

        // Fetch initial count
        fetchUnreadCount()

        // Connect socket
        const socket = io('/', {
            transports: ['websocket', 'polling'],
            path: '/socket.io',
            auth: { token },
        })

        socketRef.current = socket

        socket.on('connect', () => {
            console.log('[Socket] Connected:', socket.id)
            // Join personal notification room
            socket.emit('join_user', user.id)
        })

        socket.on('notification', (notification: any) => {
            console.log('[Socket] Received notification:', notification)
            setUnreadCount(prev => prev + 1)
            setLatestNotification(notification)
        })

        socket.on('disconnect', () => {
            console.log('[Socket] Disconnected')
        })

        return () => {
            socket.disconnect()
            socketRef.current = null
        }
    }, [user?.id, token])

    const resetUnread = useCallback(() => {
        setUnreadCount(0)
    }, [])

    return (
        <SocketContext.Provider value={{
            socket: socketRef.current,
            unreadCount,
            resetUnread,
            latestNotification,
        }}>
            {children}
        </SocketContext.Provider>
    )
}
