import mongoose from 'mongoose';

interface IProject extends mongoose.Document {
  title: string;
  description: string;
  thumbnail: string;
  creator: mongoose.Types.ObjectId;
  status: 'planning' | 'preproduction' | 'production' | 'postproduction' | 'completed';
  genre: string[];
  budget?: number;
  startDate?: Date;
  endDate?: Date;
  rolesNeeded: {
    role: string;
    count: number;
    description: string;
  }[];
  team: {
    userId: mongoose.Types.ObjectId;
    role: string;
    joinedAt: Date;
    status: 'pending' | 'accepted' | 'rejected';
  }[];
  tasks: mongoose.Types.ObjectId[];
  posts: mongoose.Types.ObjectId[];
  isPublic: boolean;
  projectChatId?: mongoose.Types.ObjectId; // group chat created when first member is approved
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new mongoose.Schema<IProject>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    thumbnail: { type: String, default: '' },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['planning', 'preproduction', 'production', 'postproduction', 'completed'],
      default: 'planning',
    },
    genre: [String],
    budget: Number,
    startDate: Date,
    endDate: Date,
    rolesNeeded: [
      {
        role: String,
        count: Number,
        description: String,
      },
    ],
    team: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: String,
        joinedAt: { type: Date, default: Date.now },
        status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
      },
    ],
    tasks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
    posts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
    isPublic:      { type: Boolean, default: true },
    projectChatId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat' },
  },
  { timestamps: true }
);

// Indexes for performance
projectSchema.index({ createdAt: -1 });
projectSchema.index({ creator: 1 });

export const Project = mongoose.model<IProject>('Project', projectSchema);
