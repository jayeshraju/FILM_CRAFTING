import { Response } from 'express';
import { AuthRequest, asyncHandler } from '../middleware/error.js';
import { NotificationService } from '../services/NotificationService.js';
import { sendError, sendSuccess } from '../utils/response.js';

export const getNotificationsController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { page = 1, limit = 20 } = req.query;

  try {
    const notifications = await NotificationService.getUserNotifications(
      req.user!.id,
      Number(page),
      Number(limit)
    );
    res.json(sendSuccess(notifications, 'Notifications fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const markAsReadController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { notificationId } = req.params;

  try {
    const notification = await NotificationService.markAsRead(notificationId);
    res.json(sendSuccess(notification, 'Notification marked as read'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const markAllAsReadController = asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    await NotificationService.markAllAsRead(req.user!.id);
    res.json(sendSuccess(null, 'All notifications marked as read'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getUnreadCountController = asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const count = await NotificationService.getUnreadCount(req.user!.id);
    res.json(sendSuccess({ count }, 'Unread count fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});
