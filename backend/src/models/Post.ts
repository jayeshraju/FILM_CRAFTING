import mongoose from 'mongoose';

interface IPost extends mongoose.Document {
  author: mongoose.Types.ObjectId;
  content: string;
  media: {
    url: string;
    type: 'image' | 'video' | 'reel';
    duration?: number;
  }[];
  project?: mongoose.Types.ObjectId;
  likes: mongoose.Types.ObjectId[];
  comments: {
    author: mongoose.Types.ObjectId;
    content: string;
    createdAt: Date;
  }[];
  visibility: 'public' | 'private' | 'followers';
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new mongoose.Schema<IPost>(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, default: '' },
    media: [
      {
        url: String,
        type: { type: String, enum: ['image', 'video', 'reel'] },
        duration: Number,
      },
    ],
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    comments: [
      {
        author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        content: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    visibility: { type: String, enum: ['public', 'private', 'followers'], default: 'public' },
  },
  { timestamps: true }
);

// Indexes for performance
postSchema.index({ createdAt: -1 });
postSchema.index({ author: 1 });

export const Post = mongoose.model<IPost>('Post', postSchema);
