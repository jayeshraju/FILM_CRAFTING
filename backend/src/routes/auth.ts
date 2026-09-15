import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  registerController,
  loginController,
  getMeController,
  updateProfileController,
} from '../controllers/AuthController.js';
import { validateRegister, validateLogin } from '../middleware/validators.js';

const router = Router();

router.post('/register', ...validateRegister, registerController);
router.post('/login', ...validateLogin, loginController);
router.get('/me', authenticate, getMeController);
router.put('/profile', authenticate, updateProfileController);

export default router;
