import { Router } from 'express';
import { authenticate } from '../middleware/auth.ts';
import {
  registerController,
  loginController,
  getMeController,
  updateProfileController,
} from '../controllers/AuthController.ts';
import { body } from 'express-validator';

const router = Router();

router.post(
  '/register',
  [
    body('email').isEmail().withMessage('Invalid email format'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('firstName').notEmpty().withMessage('First name is required'),
    body('lastName').notEmpty().withMessage('Last name is required'),
  ],
  registerController
);

router.post(
  '/login',
  [body('email').isEmail(), body('password').notEmpty()],
  loginController
);

router.get('/me', authenticate, getMeController);
router.put('/profile', authenticate, updateProfileController);

export default router;
