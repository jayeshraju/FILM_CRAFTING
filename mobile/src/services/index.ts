import apiClient from './api';

export const AuthService = {
  register: (email: string, password: string, firstName: string, lastName: string) =>
    apiClient.post('/auth/register', { email, password, firstName, lastName }),

  login: (email: string, password: string) =>
    apiClient.post('/auth/login', { email, password }),

  getMe: () => apiClient.get('/auth/me'),

  updateProfile: (data: any) => apiClient.put('/auth/profile', data),
};

export const PostService = {
  createPost: (content: string, media: any[], projectId?: string) =>
    apiClient.post('/posts', { content, media, projectId }),

  getFeed: (page: number = 1, limit: number = 10) =>
    apiClient.get('/posts/feed', { params: { page, limit } }),

  getPost: (postId: string) => apiClient.get(`/posts/${postId}`),

  likePost: (postId: string) => apiClient.post(`/posts/${postId}/like`),

  unlikePost: (postId: string) => apiClient.post(`/posts/${postId}/unlike`),

  addComment: (postId: string, content: string) =>
    apiClient.post(`/posts/${postId}/comments`, { content }),
};

export const UserService = {
  searchUsers: (query: string, role?: string, location?: string) =>
    apiClient.get('/users/search', { params: { query, role, location } }),

  getRecommendations: () => apiClient.get('/users/recommendations'),

  followUser: (userId: string) => apiClient.post(`/users/${userId}/follow`),

  unfollowUser: (userId: string) => apiClient.post(`/users/${userId}/unfollow`),

  addPortfolioItem: (title: string, description: string, mediaUrl: string, type: string) =>
    apiClient.post('/users/portfolio', { title, description, mediaUrl, type }),
};

export const ProjectService = {
  createProject: (projectData: any) => apiClient.post('/projects', projectData),

  getProjects: () => apiClient.get('/projects'),

  getProject: (projectId: string) => apiClient.get(`/projects/${projectId}`),

  searchProjects: (query: string, genre?: string, status?: string) =>
    apiClient.get('/projects/search', { params: { query, genre, status } }),

  addTeamMember: (projectId: string, userId: string, role: string) =>
    apiClient.post(`/projects/${projectId}/team`, { userId, role }),

  approveMember: (projectId: string, userId: string) =>
    apiClient.post(`/projects/${projectId}/approve`, { userId }),

  denyMember: (projectId: string, userId: string) =>
    apiClient.post(`/projects/${projectId}/deny`, { userId }),

  requestCollaboration: (projectId: string, role: string, message: string) =>
    apiClient.post(`/projects/${projectId}/collaborate`, { role, message }),

  getWorkspace: (projectId: string) =>
    apiClient.get(`/projects/${projectId}/workspace`),
};

export const ChatService = {
  getUserChats: () => apiClient.get('/chats/list'),

  getOrCreateChat: (userId: string) => apiClient.get(`/chats/${userId}`),

  getChatMessages: (chatId: string, page?: number, limit?: number) =>
    apiClient.get(`/chats/${chatId}/messages`, { params: { page, limit } }),

  sendMessage: (chatId: string, content: string, mediaUrl?: string) =>
    apiClient.post(`/chats/${chatId}/messages`, { content, mediaUrl }),
};

export const NotificationService = {
  getNotifications: (page?: number, limit?: number) =>
    apiClient.get('/notifications', { params: { page, limit } }),

  getUnreadCount: () => apiClient.get('/notifications/unread-count'),

  markAsRead: (notificationId: string) =>
    apiClient.post(`/notifications/${notificationId}/read`),

  markAllAsRead: () => apiClient.post('/notifications/read-all'),
};
