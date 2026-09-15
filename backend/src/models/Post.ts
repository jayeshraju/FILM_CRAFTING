import mongoose from 'mongoose';

interface IPost extends mongoose.Document {
  author: mongoose.Types.ObjectId;
  content: string;
  media: {
    gridfsId?: mongoose.Types.ObjectId;
    thumbnailGridfsId?: mongoose.Types.ObjectId;   // separate GridFS entry for JPEG thumb
    type: 'image';
    mimetype: string;
    compressionLabel?: string;
    originalSize?: number;       // bytes before compression
    compressedSize?: number;     // bytes after compression
    compressionRatio?: number;   // percentage saved (0-100)
    width?: number;
    height?: number;
    originalName: string;
    uploadedAt: Date;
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
        gridfsId:          { type: mongoose.Schema.Types.ObjectId },
        thumbnailGridfsId: { type: mongoose.Schema.Types.ObjectId },
        type:              { type: String, enum: ['image'], required: true },
        mimetype:          { type: String, required: true },
        compressionLabel:  String,
        originalSize:      Number,
        compressedSize:    Number,
        compressionRatio:  Number,
        width:             Number,
        height:            Number,
        originalName:      { type: String, required: true },
        uploadedAt:        { type: Date, default: Date.now },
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
