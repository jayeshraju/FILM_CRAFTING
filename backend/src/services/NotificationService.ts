import { Notification } from '../models/Notification.js';

export class NotificationService {
  static async createNotification(
    recipientId: string,
    type: string,
    actorId: string,
    content: string,
    relatedId?: string
  ) {
    const notification = new Notification({
      recipient: recipientId,
      type,
      actor: actorId,
      content,
      relatedId,
    });

    await notification.save();
    await notification.populate('actor');
    return notification;
  }

  static async getUserNotifications(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    return await Notification.find({ recipient: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor');
  }

  static async markAsRead(notificationId: string) {
    return await Notification.findByIdAndUpdate(
      notificationId,
      { isRead: true },
      { new: true }
    );
  }

  static async markAllAsRead(userId: string) {
    return await Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true }
    );
  }

  static async getUnreadCount(userId: string) {
    return await Notification.countDocuments({
      recipient: userId,
      isRead: false,
    });
  }
}
