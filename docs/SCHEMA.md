# Database Schema

## Collections

### Users
```typescript
{
  _id: ObjectId,
  email: String (unique),
  firstName: String,
  lastName: String,
  password: String (hashed),
  roles: [String], // director, producer, cinematographer, etc.
  bio: String,
  avatar: String (URL),
  location: String,
  website: String,
  phone: String,
  followers: [ObjectId],
  following: [ObjectId],
  skills: [String],
  portfolio: [{
    title: String,
    description: String,
    mediaUrl: String,
    type: String, // image, video, reel
    createdAt: Date
  }],
  firebaseUID: String,
  isVerified: Boolean,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Posts
```typescript
{
  _id: ObjectId,
  author: ObjectId (ref: User),
  content: String,
  media: [{
    url: String,
    type: String, // image, video, reel
    duration: Number (optional)
  }],
  project: ObjectId (ref: Project, optional),
  likes: [ObjectId],
  comments: [{
    author: ObjectId (ref: User),
    content: String,
    createdAt: Date
  }],
  visibility: String, // public, private, followers
  createdAt: Date,
  updatedAt: Date
}
```

### Projects
```typescript
{
  _id: ObjectId,
  title: String,
  description: String,
  thumbnail: String,
  creator: ObjectId (ref: User),
  status: String, // planning, preproduction, production, postproduction, completed
  genre: [String],
  budget: Number,
  startDate: Date,
  endDate: Date,
  rolesNeeded: [{
    role: String,
    count: Number,
    description: String
  }],
  team: [{
    userId: ObjectId (ref: User),
    role: String,
    joinedAt: Date,
    status: String // pending, accepted, rejected
  }],
  tasks: [ObjectId] (ref: Task),
  posts: [ObjectId] (ref: Post),
  isPublic: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### Tasks
```typescript
{
  _id: ObjectId,
  title: String,
  description: String,
  project: ObjectId (ref: Project),
  assignee: ObjectId (ref: User),
  status: String, // todo, in-progress, review, completed
  priority: String, // low, medium, high, urgent
  dueDate: Date,
  createdBy: ObjectId (ref: User),
  createdAt: Date,
  updatedAt: Date
}
```

### Chats
```typescript
{
  _id: ObjectId,
  type: String, // direct, group
  participants: [ObjectId] (ref: User),
  name: String,
  description: String,
  avatar: String,
  admin: ObjectId (ref: User),
  messages: [ObjectId] (ref: Message),
  lastMessage: ObjectId (ref: Message),
  createdAt: Date,
  updatedAt: Date
}
```

### Messages
```typescript
{
  _id: ObjectId,
  sender: ObjectId (ref: User),
  content: String,
  chatId: ObjectId (ref: Chat),
  mediaUrl: String,
  mediaType: String, // image, video, audio
  readBy: [ObjectId] (ref: User),
  createdAt: Date,
  updatedAt: Date
}
```

### Notifications
```typescript
{
  _id: ObjectId,
  recipient: ObjectId (ref: User),
  type: String, // follow, like, comment, project_invite, message, task_assigned, post
  actor: ObjectId (ref: User),
  content: String,
  relatedId: ObjectId,
  isRead: Boolean,
  createdAt: Date
}
```

## Indexes

- Users: `email`, `firstName`, `lastName`
- Posts: `author`, `createdAt`, `project`
- Projects: `creator`, `status`, `createdAt`
- Messages: `chatId`, `sender`, `createdAt`
- Notifications: `recipient`, `isRead`, `createdAt`
