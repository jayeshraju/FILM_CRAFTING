import { Response } from 'express';
import { AuthRequest, asyncHandler } from '../middleware/error.js';
import { UserService } from '../services/UserService.js';
import { sendError, sendSuccess } from '../utils/response.js';
import { NotificationService } from '../services/NotificationService.js';
import { User } from '../models/User.js';

export const getAllUsersController = asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const users = await User.find({ isActive: true }).select('-password').limit(100);
    res.json(sendSuccess(users, 'Users fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getUserByIdController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;
  try {
    const user = await User.findById(userId).select('-password');
    if (!user) return res.status(404).json(sendError('User not found', 404));
    res.json(sendSuccess(user, 'User fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const searchUsersController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { query, role, location } = req.query;
  try {
    const users = await UserService.searchUsers(query as string, { role, location });
    res.json(sendSuccess(users, 'Users fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const updateProfileController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const allowedFields = ['bio', 'location', 'website', 'phone', 'skills', 'roles', 'avatar'];
  const updates: Record<string, any> = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }
  try {
    const user = await User.findByIdAndUpdate(req.user!.id, updates, { new: true }).select('-password');
    res.json(sendSuccess(user, 'Profile updated successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const followUserController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;
  try {
    const user = await UserService.followUser(req.user!.id, userId);
    await NotificationService.createNotification(userId, 'follow', req.user!.id, `started following you`);
    res.json(sendSuccess(user, 'User followed successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const unfollowUserController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { userId } = req.params;
  try {
    const user = await UserService.unfollowUser(req.user!.id, userId);
    res.json(sendSuccess(user, 'User unfollowed successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const addPortfolioItemController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { title, description, mediaUrl, type } = req.body;
  try {
    const user = await UserService.addPortfolioItem(req.user!.id, { title, description, mediaUrl, type });
    res.json(sendSuccess(user, 'Portfolio item added successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getRecommendationsController = asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const recommendations = await UserService.getUserRecommendations(req.user!.id);
    res.json(sendSuccess(recommendations, 'Recommendations fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});
