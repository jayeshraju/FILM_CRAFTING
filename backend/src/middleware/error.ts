import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const errorHandler = (err: Error | ApiError, req: AuthRequest, res: Response, next: NextFunction) => {
  const userId = req.user?.id;
  
  if (err instanceof ApiError) {
    logger.warn(`API Error: ${err.message}`, 'API_ERROR', {
      statusCode: err.statusCode,
      method: req.method,
      path: req.path,
      userId
    });
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Log unexpected errors
  logger.error(`Unexpected error: ${err.message}`, err, 'UNHANDLED_ERROR', userId);
  
  // Don't expose sensitive error details in production
  const isDev = process.env.NODE_ENV === 'development';
  res.status(500).json({
    error: isDev ? err.message : 'Internal server error',
    ...(isDev && { stack: err.stack })
  });
};

export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
