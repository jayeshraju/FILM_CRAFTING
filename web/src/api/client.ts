import axios from 'axios'

const api = axios.create({
    baseURL: '/api',
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
})

// Attach JWT on every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('fc_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// Handle 401
api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            localStorage.removeItem('fc_token')
            localStorage.removeItem('fc_user')
            window.location.href = '/'
        }
        // Always reject to maintain error handling in calling code
        return Promise.reject(err)
    }
)

export default api

// ---- Auth ----
export const authApi = {
    register: (data: { email: string; password: string; firstName: string; lastName: string; roles?: string[] }) =>
        api.post('/auth/register', data),
    login: (data: { email: string; password: string }) =>
        api.post('/auth/login', data),
    getMe: () => api.get('/auth/me'),
}

// ---- Users ----
export const userApi = {
    getProfile: (id: string) => api.get(`/users/${id}`),
    updateProfile: (data: Record<string, any>) => api.put('/users/profile', data),
    followUser: (id: string) => api.post(`/users/${id}/follow`),
    unfollowUser: (id: string) => api.post(`/users/${id}/unfollow`),
    searchUsers: (q: string) => api.get(`/users/search?q=${encodeURIComponent(q)}`),
    getAllUsers: () => api.get('/users'),
}

// ---- Posts ----
export const postApi = {
    getFeed: () => api.get('/posts/feed'),
    getAllPosts: () => api.get('/posts'),
    createPost: (data: { content: string; mediaUrl?: string }) => api.post('/posts', data),
    likePost: (id: string) => api.post(`/posts/${id}/like`),
    addComment: (id: string, content: string) => api.post(`/posts/${id}/comment`, { content }),
    deletePost: (id: string) => api.delete(`/posts/${id}`),
}

// ---- Projects ----
export const projectApi = {
    getAll: () => api.get('/projects'),
    getById: (id: string) => api.get(`/projects/${id}`),
    create: (data: Record<string, any>) => api.post('/projects', data),
    update: (id: string, data: Record<string, any>) => api.put(`/projects/${id}`, data),
    delete: (id: string) => api.delete(`/projects/${id}`),
    // Collaboration request: the current user asks to join a project
    requestCollaboration: (projectId: string, role: string, message: string) =>
        api.post(`/projects/${projectId}/collaborate`, { role, message }),
}

// ---- Chat ----
export const chatApi = {
    // GET /chats — list all user's chats
    getMyChats: () => api.get('/chats'),
    // GET /chats/:chatId/messages
    getMessages: (chatId: string) => api.get(`/chats/${chatId}/messages`),
    // POST /chats/:chatId/messages
    sendMessage: (chatId: string, content: string) =>
        api.post(`/chats/${chatId}/messages`, { content }),
    // POST /chats — create or get direct chat
    createChat: (participantId: string) => api.post('/chats', { participantId }),
    // GET /chats/user/:userId — get or create chat with a user
    getChatWithUser: (userId: string) => api.get(`/chats/user/${userId}`),
}

// ---- Notifications ----
export const notifApi = {
    getAll: () => api.get('/notifications'),
    markRead: (id: string) => api.patch(`/notifications/${id}/read`),
    markAllRead: () => api.patch('/notifications/read-all'),
}
