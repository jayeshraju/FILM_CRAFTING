import { Response } from 'express';
import { AuthRequest, asyncHandler } from '../middleware/error.js';
import { ChatService } from '../services/ChatService.js';
import { sendError, sendSuccess } from '../utils/response.js';

export const getOrCreateChatController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;

  try {
    const chat = await ChatService.getOrCreateDirectChat(req.user!.id, userId);
    res.json(sendSuccess(chat, 'Chat fetched/created successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

// POST /chats — create direct chat (body: { participantId })
export const createDirectChatController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { participantId, participants } = req.body;
  // Support both participantId (single) and participants array
  const otherUserId = participantId || (Array.isArray(participants) ? participants[0] : null);

  if (!otherUserId) {
    return res.status(400).json(sendError('participantId is required', 400));
  }

  try {
    const chat = await ChatService.getOrCreateDirectChat(req.user!.id, otherUserId);
    res.json(sendSuccess(chat, 'Chat created/fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getChatMessagesController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { chatId } = req.params;
  const pageStr = Array.isArray(req.query.page) ? req.query.page[0] : req.query.page;
  const limitStr = Array.isArray(req.query.limit) ? req.query.limit[0] : req.query.limit;
  const page = Number(pageStr) || 1;
  const limit = Number(limitStr) || 30;

  try {
    const messages = await ChatService.getChatMessages(chatId, page, limit);
    res.json(sendSuccess(messages, 'Messages fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getUserChatsController = asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const chats = await ChatService.getUserChats(req.user!.id);
    res.json(sendSuccess(chats, 'Chats fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const sendMessageController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { chatId } = req.params;
  const { content, mediaUrl } = req.body;

  try {
    const message = await ChatService.sendMessage(req.user!.id, chatId, content, mediaUrl);
    res.status(201).json(sendSuccess(message, 'Message sent successfully', 201));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});
