import axios from 'axios'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api',
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
})

// Attach JWT on every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('fc_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// Handle 401 — clear tokens and reject; AuthContext.refreshUser() has a catch that calls logout()
api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            // Only clear storage — do NOT redirect via window.location (causes infinite reload loop).
            // AuthContext.refreshUser() will catch this rejection and call logout(),
            // which sets user=null and the router renders the login page.
            localStorage.removeItem('fc_token')
            localStorage.removeItem('fc_user')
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
    // Single PATCH endpoint — server determines follow or unfollow atomically
    toggleFollow: (id: string) => api.patch(`/users/${id}/follow`),
    searchUsers: (q: string) => api.get(`/users/search?query=${encodeURIComponent(q)}`),
    getAllUsers: () => api.get('/users'),
}

// ---- Posts ----
export const postApi = {
    getFeed: () => api.get('/posts/feed'),
    getAllPosts: () => api.get('/posts'),
    createPost: (data: { content: string; mediaUrl?: string; mediaType?: string } | FormData) => {
        // FormData: Let axios auto-detect and set boundaries correctly
        // JSON: Send with default application/json header
        return api.post('/posts', data)
    },
    likePost: (id: string) => api.post(`/posts/${id}/like`),
    addComment: (id: string, content: string) => api.post(`/posts/${id}/comment`, { text: content }),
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
    // Host accepts or rejects a pending request
    respondToRequest: (projectId: string, userId: string, action: 'accept' | 'reject') =>
        api.patch(`/projects/${projectId}/team/${userId}/respond`, { action }),
    // Get the project group chat (for accepted members + creator)
    getProjectChat: (projectId: string) => api.get(`/projects/${projectId}/chat`),
    // Get pending collaboration requests (creator only)
    getPendingRequests: (projectId: string) =>
        api.get(`/projects/${projectId}/requests`),
    // Approve a pending member (creator only)
    approveMember: (projectId: string, userId: string) =>
        api.post(`/projects/${projectId}/approve`, { userId }),
    // Deny a pending member (creator only)
    denyMember: (projectId: string, userId: string) =>
        api.post(`/projects/${projectId}/deny`, { userId }),
    // Get workspace data (creator or accepted member only)
    getWorkspace: (projectId: string) =>
        api.get(`/projects/${projectId}/workspace`),
    // Get current user's projects
    getMyProjects: () =>
        api.get('/projects/mine'),
}

// ---- Tasks ----
export const taskApi = {
    getProjectTasks: (projectId: string) => api.get(`/projects/${projectId}/tasks`),
    createTask: (projectId: string, data: Record<string, any>) => api.post(`/projects/${projectId}/tasks`, data),
    updateTask: (taskId: string, data: Record<string, any>) => api.patch(`/tasks/${taskId}`, data),
    deleteTask: (taskId: string) => api.delete(`/tasks/${taskId}`),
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
    unreadCount: () => api.get('/notifications/unread-count'),
}

// ---- Portfolio ----
export const portfolioApi = {
    // Fetch portfolio items (they live on the user object)
    getMyPortfolio: () => api.get('/auth/me'),
    // Add a portfolio item: { title, description, mediaUrl (base64 or URL), type }
    addItem: (data: { title: string; description?: string; mediaUrl: string; type: 'image' | 'video' | 'reel' }) =>
        api.post('/users/portfolio', data),
    // Delete a portfolio item by its MongoDB _id
    deleteItem: (itemId: string) => api.delete(`/users/portfolio/${itemId}`),
}
