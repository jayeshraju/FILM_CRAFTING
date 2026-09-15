import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getNotificationsController,
  markAsReadController,
  markAllAsReadController,
  getUnreadCountController,
} from '../controllers/NotificationController.js';

const router = Router();

router.get('/', authenticate, getNotificationsController);
router.get('/unread-count', authenticate, getUnreadCountController);
// Support both POST and PATCH for mark-read actions
router.post('/:notificationId/read', authenticate, markAsReadController);
router.patch('/:notificationId/read', authenticate, markAsReadController);
router.post('/read-all', authenticate, markAllAsReadController);
router.patch('/read-all', authenticate, markAllAsReadController);

export default router;
