import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/error.ts';
import { AuthService } from '../services/AuthService.ts';
import { sendError, sendSuccess } from '../utils/response.ts';
import { body, validationResult } from 'express-validator';

export const registerController = async (req: AuthRequest, res: Response, next?: NextFunction) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, error: errors.array()[0]?.msg || 'Validation failed' });
    }

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ success: false, error: 'All fields are required' });
    }

    const result = await AuthService.register(email, password, firstName, lastName);
    res.status(201).json(sendSuccess(result, 'User registered successfully', 201));
  } catch (error: any) {
    res.status(400).json(sendError(error.message || 'Registration failed', 400));
  }
};

export const loginController = async (req: AuthRequest, res: Response, next?: NextFunction) => {
  try {
    const { email, password } = req.body;

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, error: errors.array()[0]?.msg || 'Validation failed' });
    }

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    const result = await AuthService.login(email, password);
    res.json(sendSuccess(result, 'Login successful'));
  } catch (error: any) {
    res.status(401).json(sendError(error.message || 'Login failed', 401));
  }
};

export const getMeController = async (req: AuthRequest, res: Response, next?: NextFunction) => {
  try {
    const user = await AuthService.getUserById(req.user!.id);
    res.json(sendSuccess(user, 'User fetched successfully'));
  } catch (error: any) {
    res.status(404).json(sendError(error.message || 'User not found', 404));
  }
};

export const updateProfileController = async (req: AuthRequest, res: Response, next?: NextFunction) => {
  try {
    const user = await AuthService.updateProfile(req.user!.id, req.body);
    res.json(sendSuccess(user, 'Profile updated successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message || 'Update failed', 400));
  }
};
