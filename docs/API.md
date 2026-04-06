# API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

### Register
- **POST** `/auth/register`
- Request body:
```json
{
  "email": "filmmaker@example.com",
  "password": "securepassword123",
  "firstName": "John",
  "lastName": "Doe",
  "roles": ["director"]
}
```

### Login
- **POST** `/auth/login`
- Request body:
```json
{
  "email": "filmmaker@example.com",
  "password": "securepassword123"
}
```

### Get Current User
- **GET** `/auth/me`
- Requires: Bearer token

## Posts

### Create Post
- **POST** `/posts`
- Request body:
```json
{
  "content": "Excited to start filming!",
  "media": [
    {
      "url": "https://...",
      "type": "image"
    }
  ],
  "projectId": "optional-project-id"
}
```

### Get Feed
- **GET** `/posts/feed?page=1&limit=10`

### Get Post
- **GET** `/posts/:postId`

### Like Post
- **POST** `/posts/:postId/like`

### Add Comment
- **POST** `/posts/:postId/comments`
- Request body:
```json
{
  "content": "Great work!"
}
```

## Users

### Search Users
- **GET** `/users/search?query=John&role=director&location=Los%20Angeles`

### Follow User
- **POST** `/users/:userId/follow`

### Get Recommendations
- **GET** `/users/recommendations`

### Add Portfolio Item
- **POST** `/users/portfolio`
- Request body:
```json
{
  "title": "Short Film Demo",
  "description": "30-minute indie film",
  "mediaUrl": "https://...",
  "type": "video"
}
```

## Projects

### Create Project
- **POST** `/projects`
- Request body:
```json
{
  "title": "Summer Feature",
  "description": "Drama about...",
  "genre": ["drama", "indie"],
  "status": "planning",
  "rolesNeeded": [
    {
      "role": "cinematographer",
      "count": 1,
      "description": "Experienced with 4K"
    }
  ]
}
```

### Get User Projects
- **GET** `/projects`

### Get Project Details
- **GET** `/projects/:projectId`

### Search Projects
- **GET** `/projects/search?query=summer&genre=drama&status=production`

### Add Team Member
- **POST** `/projects/:projectId/team`
- Request body:
```json
{
  "userId": "user-id",
  "role": "cinematographer"
}
```

## Chat

### Get User Chats
- **GET** `/chats/list`

### Get or Create Direct Chat
- **GET** `/chats/:userId`

### Get Chat Messages
- **GET** `/chats/:chatId/messages?page=1&limit=30`

### Send Message
- **POST** `/chats/:chatId/messages`
- Request body:
```json
{
  "content": "How is the filming going?",
  "mediaUrl": "optional-url"
}
```

## Notifications

### Get Notifications
- **GET** `/notifications?page=1&limit=20`

### Get Unread Count
- **GET** `/notifications/unread-count`

### Mark as Read
- **POST** `/notifications/:notificationId/read`

### Mark All as Read
- **POST** `/notifications/read-all`

## Real-time Events (Socket.IO)

### Chat Events
- `join_chat` - Join a chat room
- `send_message` - Send a real-time message
- `receive_message` - Receive a real-time message

### Notification Events
- `join_user` - Join user notifications
- `notify` - Send notification
- `notification` - Receive notification

### Project Events
- `join_project` - Join project updates
- `project_update` - Send project update
- `project_update` - Receive project update
