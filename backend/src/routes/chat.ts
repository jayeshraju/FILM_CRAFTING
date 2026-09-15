import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getOrCreateChatController,
  getChatMessagesController,
  getUserChatsController,
  sendMessageController,
  createDirectChatController,
} from '../controllers/ChatController.js';
import { validateSendMessage, validateCreateChat } from '../middleware/validators.js';

const router = Router();

// GET /chats — list all chats for logged-in user
router.get('/', authenticate, getUserChatsController);

// GET /chats/list — alias kept for backward compat
router.get('/list', authenticate, getUserChatsController);

// POST /chats — create or fetch direct chat with a user
router.post('/', authenticate, ...validateCreateChat, createDirectChatController);

// GET /chats/:chatId/messages
router.get('/:chatId/messages', authenticate, getChatMessagesController);

// POST /chats/:chatId/messages
router.post('/:chatId/messages', authenticate, ...validateSendMessage, sendMessageController);

// GET /chats/user/:userId — get or create chat with specific user
router.get('/user/:userId', authenticate, getOrCreateChatController);

export default router;
