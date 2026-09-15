import { Chat } from '../models/Chat.js';
import { Message } from '../models/Message.js';

export class ChatService {
  static async getOrCreateDirectChat(userId1: string, userId2: string) {
    let chat = await Chat.findOne({
      type: 'direct',
      participants: { $all: [userId1, userId2] },
    }).populate('participants');

    if (!chat) {
      chat = new Chat({
        type: 'direct',
        participants: [userId1, userId2],
      });
      await chat.save();
      await chat.populate('participants');
    }

    return chat;
  }

  static async getChatMessages(chatId: string, page: number = 1, limit: number = 30) {
    const skip = (page - 1) * limit;
    return await Message.find({ chatId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('sender');
  }

  static async sendMessage(sender: string, chatId: string, content: string, mediaUrl?: string) {
    const message = new Message({
      sender,
      chatId,
      content,
      mediaUrl,
    });

    await message.save();
    await message.populate('sender');

    // Update last message in chat
    await Chat.findByIdAndUpdate(chatId, { lastMessage: message._id });

    return message;
  }

  static async getUserChats(userId: string) {
    return await Chat.find({
      participants: userId,
    })
      .populate('participants')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });
  }

  static async markAsRead(messageId: string, userId: string) {
    return await Message.findByIdAndUpdate(
      messageId,
      { $addToSet: { readBy: userId } },
      { new: true }
    );
  }
}
