import mongoose from 'mongoose';

interface IChat extends mongoose.Document {
  type: 'direct' | 'group';
  participants: mongoose.Types.ObjectId[];
  name?: string;
  description?: string;
  avatar?: string;
  admin?: mongoose.Types.ObjectId;
  messages: mongoose.Types.ObjectId[];
  lastMessage?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const chatSchema = new mongoose.Schema<IChat>(
  {
    type: { type: String, enum: ['direct', 'group'], default: 'direct' },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    name: String,
    description: String,
    avatar: String,
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    messages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Message' }],
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  },
  { timestamps: true }
);

export const Chat = mongoose.model<IChat>('Chat', chatSchema);
