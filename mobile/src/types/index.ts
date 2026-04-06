export interface User {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  avatar: string;
  bio: string;
  location: string;
  followers: string[];
  following: string[];
  portfolio: PortfolioItem[];
}

export interface PortfolioItem {
  title: string;
  description: string;
  mediaUrl: string;
  type: 'image' | 'video' | 'reel';
}

export interface Post {
  _id: string;
  author: User;
  content: string;
  media: Media[];
  likes: string[];
  comments: Comment[];
  createdAt: string;
  updatedAt: string;
}

export interface Media {
  url: string;
  type: 'image' | 'video' | 'reel';
  duration?: number;
}

export interface Comment {
  author: User;
  content: string;
  createdAt: string;
}

export interface Project {
  _id: string;
  title: string;
  description: string;
  creator: User;
  status: 'planning' | 'preproduction' | 'production' | 'postproduction' | 'completed';
  genre: string[];
  team: TeamMember[];
  tasks: Task[];
}

export interface TeamMember {
  userId: User;
  role: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  assignee: User;
  status: 'todo' | 'in-progress' | 'review' | 'completed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate: string;
}

export interface Chat {
  _id: string;
  type: 'direct' | 'group';
  participants: User[];
  lastMessage?: Message;
}

export interface Message {
  _id: string;
  sender: User;
  content: string;
  createdAt: string;
}

export interface Notification {
  _id: string;
  type: string;
  actor: User;
  content: string;
  isRead: boolean;
  createdAt: string;
}
