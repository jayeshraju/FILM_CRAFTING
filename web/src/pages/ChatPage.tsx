import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { chatApi, userApi } from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import { useLocation } from 'react-router-dom'
import { io, Socket } from 'socket.io-client'

interface Chat {
    _id: string
    type?: 'direct' | 'group'
    name?: string   // set for group/project chats
    participants: { _id: string; firstName: string; lastName: string }[]
    lastMessage?: { content?: string } | string
    updatedAt: string
}

interface Message {
    _id: string
    sender: { _id: string; firstName: string; lastName: string }
    content: string
    mediaUrl?: string
    createdAt: string
}

const EMOJIS = [
    '😀','😂','😍','🥰','😎','🤩','😢','😡','🤔','😴',
    '👍','👎','❤️','🔥','✨','🎉','🎬','🎥','📽️','🎭',
    '🎞️','📷','🎙️','🎵','🌟','💡','🚀','💯','🙌','👏',
    '🤝','💪','🙏','✌️','👋','🤜','😮','🥳','🤗','😆',
    '🌈','⚡','💥','🎯','🏆','🎖️','🎪','🌙','☀️','🌊',
]

let socket: Socket | null = null

const GRAD_POOL = [
    'linear-gradient(135deg,#C9A84C,#F0CC6E)',
    'linear-gradient(135deg,#2DC9A0,#1abc9c)',
    'linear-gradient(135deg,#9b59b6,#8e44ad)',
]

function getGrad(name: string): string {
    const h = (name.charCodeAt(0) || 0) + (name.charCodeAt(name.length - 1) || 0)
    return GRAD_POOL[h % GRAD_POOL.length]
}

export default function ChatPage() {
    const { user, token } = useAuth()
    const location = useLocation()
    const [chats, setChats] = useState<Chat[]>([])
    const [activeChat, setActiveChat] = useState<Chat | null>(null)
    const [messages, setMessages] = useState<Message[]>([])
    const [newMsg, setNewMsg] = useState('')
    const [loading, setLoading] = useState(true)
    const [sending, setSending] = useState(false)
    const [allUsers, setAllUsers] = useState<{ _id: string; firstName: string; lastName: string }[]>([])
    const [showNewChat, setShowNewChat] = useState(false)
    const [showEmoji, setShowEmoji] = useState(false)
    const [imagePreview, setImagePreview] = useState<string | null>(null)

    const messagesEndRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const emojiRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        socket = io('/', {
            auth: { token },
            transports: ['websocket', 'polling'],
            path: '/socket.io',
        })
        socket.on('receive_message', (msg: Message) => setMessages(msgs => [...msgs, msg]))
        fetchChats()
        return () => { socket?.disconnect(); socket = null }
    }, [])

    // Auto-open chat if navigated from ProjectsPage with a chatId
    useEffect(() => {
        const state = location.state as { openChatId?: string } | null
        if (!state?.openChatId || chats.length === 0) return
        const target = chats.find(c => c._id === state.openChatId)
        if (target) openChat(target)
    }, [chats, location.state])

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) setShowEmoji(false)
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [])

    const fetchChats = async () => {
        try {
            const res = await chatApi.getMyChats()
            const data = res.data?.data || res.data || []
            setChats(Array.isArray(data) ? data : [])
        } catch { }
        setLoading(false)
    }

    const fetchUsers = async () => {
        try {
            const res = await userApi.getAllUsers()
            const data = res.data?.data || res.data || []
            setAllUsers((Array.isArray(data) ? data : []).filter((u: any) => u._id !== user?.id))
        } catch { }
    }

    const openChat = async (chat: Chat) => {
        setActiveChat(chat)
        setShowEmoji(false)
        setImagePreview(null)
        socket?.emit('join_chat', chat._id)
        try {
            const res = await chatApi.getMessages(chat._id)
            const raw = res.data?.data || res.data || []
            const data = Array.isArray(raw) ? raw : []
            setMessages(data.slice().reverse())
        } catch { setMessages([]) }
    }

    const startChatWithUser = async (userId: string) => {
        try {
            const res = await chatApi.createChat(userId)
            const chat = res.data?.data || res.data
            setShowNewChat(false)
            await fetchChats()
            if (chat?._id) openChat(chat)
        } catch { }
    }

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = () => setImagePreview(reader.result as string)
        reader.readAsDataURL(file)
        e.target.value = ''
    }

    const sendMessage = async () => {
        if ((!newMsg.trim() && !imagePreview) || !activeChat) return
        setSending(true)
        const content = newMsg.trim()
        const imgUrl = imagePreview
        setNewMsg('')
        setImagePreview(null)
        setShowEmoji(false)
        try {
            const res = await chatApi.sendMessage(activeChat._id, content || '📷 Image')
            const msg = { ...(res.data?.data || res.data), mediaUrl: imgUrl }
            setMessages(m => [...m, msg])
            socket?.emit('send_message', { chatId: activeChat._id, message: msg })
        } catch { }
        setSending(false)
    }

    // For group chats use the chat name; for direct chats use the other participant
    const getChatDisplayName = (chat: Chat) => {
        if (chat.type === 'group' && chat.name) return chat.name
        const other = chat.participants?.find(p => p._id !== user?.id) || chat.participants?.[0]
        return other ? `${other.firstName} ${other.lastName}` : 'Unknown'
    }

    const getChatIcon = (chat: Chat) => chat.type === 'group' ? '🎬' : null

    const getOtherUser = (chat: Chat) =>
        chat.participants?.find(p => p._id !== user?.id) || chat.participants?.[0]

    const formatTime = (d: string) =>
        new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    const getLastMessageText = (chat: Chat) => {
        if (!chat.lastMessage) return 'Start a conversation'
        if (typeof chat.lastMessage === 'string') return chat.lastMessage
        return chat.lastMessage.content || 'Start a conversation'
    }

    return (
        <div className="view-enter">
            <div className="chat-layout">
                {/* ── Sidebar ── */}
                <div className="chat-list">
                    <div className="chat-list-header">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>💬 Messages</span>
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={() => { setShowNewChat(!showNewChat); fetchUsers() }}
                                style={{ padding: '5px 10px', fontSize: 12 }}
                            >
                                + New
                            </button>
                        </div>
                    </div>

                    <AnimatePresence>
                        {showNewChat && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'var(--color-surface)', overflow: 'hidden' }}
                            >
                                <p className="text-sm text-muted" style={{ marginBottom: 8 }}>Start a conversation:</p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                                    {allUsers.map(u => (
                                        <button
                                            key={u._id}
                                            className="btn btn-secondary btn-sm"
                                            style={{ width: '100%', justifyContent: 'flex-start' }}
                                            onClick={() => startChatWithUser(u._id)}
                                        >
                                            {u.firstName} {u.lastName}
                                        </button>
                                    ))}
                                    {allUsers.length === 0 && <p className="text-sm text-muted">No other users found.</p>}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {loading ? (
                        <div className="loading-wrap" style={{ padding: 30 }}><div className="spinner" /></div>
                    ) : chats.length === 0 ? (
                        <div className="empty-state" style={{ padding: 30 }}>
                            <p>No conversations yet.</p>
                            <p className="text-sm text-muted" style={{ marginTop: 8 }}>Click + New to start one.</p>
                        </div>
                    ) : (
                        chats.map(chat => {
                            const displayName = getChatDisplayName(chat)
                            const icon = getChatIcon(chat)
                            return (
                                <div
                                    key={chat._id}
                                    className={`chat-item ${activeChat?._id === chat._id ? 'active' : ''}`}
                                    onClick={() => openChat(chat)}
                                >
                                    <div
                                        className="avatar avatar-sm"
                                        style={{ background: getGrad(displayName) }}
                                    >
                                        {icon || displayName[0]}
                                    </div>
                                    <div className="chat-item-info">
                                        <div className="chat-item-name">
                                            {icon && <span style={{ marginRight: 4 }}></span>}
                                            {displayName}
                                        </div>
                                        <div className="chat-item-preview">{getLastMessageText(chat)}</div>
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>

                {/* ── Main ── */}
                <div className="chat-main">
                    {!activeChat ? (
                        <div className="empty-state" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%' }}>
                            <h3>🎬 Select a conversation</h3>
                            <p>Choose from your existing chats or start a new one.</p>
                        </div>
                    ) : (
                        <>
                            {/* Chat header */}
                            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, background: 'var(--color-surface)' }}>
                                <div
                                    className="avatar avatar-sm"
                                    style={{ background: getGrad(getChatDisplayName(activeChat)) }}
                                >
                                    {getChatIcon(activeChat) || getChatDisplayName(activeChat)[0]}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <strong>{getChatDisplayName(activeChat)}</strong>
                                    {activeChat.type === 'group' && (
                                        <div style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 1 }}>
                                            🎬 Project Chat · {activeChat.participants?.length || 0} members
                                        </div>
                                    )}
                                </div>
                            </div>



                            {/* Messages */}
                            <div className="chat-messages">
                                {messages.length === 0 ? (
                                    <div className="empty-state">
                                        <p>No messages yet. Say hello! 👋</p>
                                    </div>
                                ) : (
                                    messages.map(msg => {
                                        const mine = msg.sender?._id === user?.id
                                        return (
                                            <motion.div
                                                key={msg._id}
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                style={{ display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start' }}
                                            >
                                                <div className={`message-bubble ${mine ? 'message-mine' : 'message-other'}`}>
                                                    {msg.mediaUrl && <img src={msg.mediaUrl} alt="shared" className="chat-image" />}
                                                    {msg.content && msg.content !== '📷 Image' && <span>{msg.content}</span>}
                                                </div>
                                                <span className="text-sm text-muted" style={{ marginTop: 4, fontSize: 11 }}>
                                                    {formatTime(msg.createdAt)}
                                                </span>
                                            </motion.div>
                                        )
                                    })
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Image preview */}
                            {imagePreview && (
                                <div className="chat-image-preview">
                                    <img src={imagePreview} alt="preview" />
                                    <button onClick={() => setImagePreview(null)}>✕</button>
                                </div>
                            )}

                            {/* Input row */}
                            <div className="chat-input-row">
                                {showEmoji && (
                                    <div className="emoji-picker" ref={emojiRef}>
                                        <div className="emoji-grid">
                                            {EMOJIS.map(e => (
                                                <button key={e} className="emoji-btn" onClick={() => { setNewMsg(m => m + e); setShowEmoji(false) }}>
                                                    {e}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageSelect} />

                                <button className="chat-tool-btn" title="Attach image" onClick={() => fileInputRef.current?.click()}>📷</button>
                                <button className="chat-tool-btn" title="Emoji" onClick={() => setShowEmoji(s => !s)}>😊</button>

                                <input
                                    placeholder="Type a message…"
                                    value={newMsg}
                                    onChange={e => setNewMsg(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                                    style={{ flex: 1 }}
                                />
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={sendMessage}
                                    disabled={sending || (!newMsg.trim() && !imagePreview)}
                                >
                                    {sending ? '…' : '➤ Send'}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
