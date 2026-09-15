/**
 * Input validation middleware using express-validator.
 * Provides validation chains for all API routes and a shared error handler.
 */

import { body, param, ValidationChain } from 'express-validator';
import { validationResult } from 'express-validator';
import { Request, Response, NextFunction } from 'express';

// ── Shared validation error handler ────────────────────────────────────────
export const handleValidationErrors = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e: any) => e.msg);
    return res.status(422).json({
      success: false,
      error: 'Validation failed',
      details: messages,
    });
  }
  next();
};

// ── Auth Validators ────────────────────────────────────────────────────────
export const validateRegister: (ValidationChain | any)[] = [
  body('email').isEmail().withMessage('Invalid email format'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  handleValidationErrors,
];

export const validateLogin: (ValidationChain | any)[] = [
  body('email').isEmail().withMessage('Invalid email format'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors,
];

// ── Project Validators ─────────────────────────────────────────────────────
export const validateCreateProject: (ValidationChain | any)[] = [
  body('title').trim().notEmpty().withMessage('Project title is required'),
  body('status')
    .optional()
    .isIn(['planning', 'preproduction', 'production', 'postproduction', 'completed'])
    .withMessage('Invalid project status'),
  body('genre')
    .optional()
    .isArray()
    .withMessage('Genre must be an array'),
  handleValidationErrors,
];

export const validateCollaboration: (ValidationChain | any)[] = [
  body('role').trim().notEmpty().withMessage('Role is required'),
  body('message').trim().notEmpty().withMessage('Message is required'),
  handleValidationErrors,
];

export const validateMemberAction: (ValidationChain | any)[] = [
  body('userId').notEmpty().withMessage('userId is required').isMongoId().withMessage('Invalid userId format'),
  handleValidationErrors,
];

// ── Task Validators ────────────────────────────────────────────────────────
export const validateCreateTask: (ValidationChain | any)[] = [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Priority must be low, medium, high, or urgent'),
  body('assignee')
    .optional()
    .isMongoId()
    .withMessage('Invalid assignee ID'),
  handleValidationErrors,
];

export const validateUpdateTask: (ValidationChain | any)[] = [
  body('status')
    .optional()
    .isIn(['todo', 'in-progress', 'review', 'completed'])
    .withMessage('Status must be todo, in-progress, review, or completed'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Priority must be low, medium, high, or urgent'),
  body('assignee')
    .optional()
    .isMongoId()
    .withMessage('Invalid assignee ID'),
  handleValidationErrors,
];

// ── Chat Validators ────────────────────────────────────────────────────────
export const validateSendMessage: (ValidationChain | any)[] = [
  body('content').trim().notEmpty().withMessage('Message content is required'),
  handleValidationErrors,
];

export const validateCreateChat: (ValidationChain | any)[] = [
  body('participantId')
    .optional()
    .isMongoId()
    .withMessage('Invalid participant ID'),
  handleValidationErrors,
];

// ── Post Validators ────────────────────────────────────────────────────────
export const validateAddComment: (ValidationChain | any)[] = [
  body('text')
    .optional()
    .trim(),
  body('content')
    .optional()
    .trim(),
  handleValidationErrors,
];

// ── Param Validators ───────────────────────────────────────────────────────
export const validateMongoIdParam = (paramName: string): (ValidationChain | any)[] => [
  param(paramName).isMongoId().withMessage(`Invalid ${paramName} format`),
  handleValidationErrors,
];
