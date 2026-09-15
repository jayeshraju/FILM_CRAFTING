import mongoose from 'mongoose';

interface INotification extends mongoose.Document {
  recipient: mongoose.Types.ObjectId;
  type: 'follow' | 'like' | 'comment' | 'project_invite' | 'collaboration_request' | 'collaboration_denied' | 'message' | 'task_assigned' | 'post';
  actor: mongoose.Types.ObjectId;
  content: string;
  relatedId?: mongoose.Types.ObjectId;
  isRead: boolean;
  createdAt: Date;
}

const notificationSchema = new mongoose.Schema<INotification>(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['follow', 'like', 'comment', 'project_invite', 'collaboration_request', 'collaboration_denied', 'message', 'task_assigned', 'post'],
      required: true,
    },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true },
    relatedId: mongoose.Schema.Types.ObjectId,
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
