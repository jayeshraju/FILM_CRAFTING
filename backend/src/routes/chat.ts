import { Router } from 'express';
import { authenticate } from '../middleware/auth.ts';
import {
  getOrCreateChatController,
  getChatMessagesController,
  getUserChatsController,
  sendMessageController,
  createDirectChatController,
} from '../controllers/ChatController.ts';

const router = Router();

// GET /chats — list all chats for logged-in user
router.get('/', authenticate, getUserChatsController);

// GET /chats/list — alias kept for backward compat
router.get('/list', authenticate, getUserChatsController);

// POST /chats — create or fetch direct chat with a user
router.post('/', authenticate, createDirectChatController);

// GET /chats/:chatId/messages
router.get('/:chatId/messages', authenticate, getChatMessagesController);

// POST /chats/:chatId/messages
router.post('/:chatId/messages', authenticate, sendMessageController);

// GET /chats/user/:userId — get or create chat with specific user
router.get('/user/:userId', authenticate, getOrCreateChatController);

export default router;
