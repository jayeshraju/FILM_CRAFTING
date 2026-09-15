import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getAllUsersController,
  getUserByIdController,
  searchUsersController,
  toggleFollowController,
  addPortfolioItemController,
  removePortfolioItemController,
  getRecommendationsController,
  updateProfileController,
} from '../controllers/UserController.js';

const router = Router();

router.get('/', authenticate, getAllUsersController);
// These routes MUST come before /:userId to avoid matching :userId as a parameter
router.get('/search', authenticate, searchUsersController);
router.get('/recommendations', authenticate, getRecommendationsController);
router.put('/profile', authenticate, updateProfileController);
router.post('/portfolio', authenticate, addPortfolioItemController);
router.delete('/portfolio/:itemId', authenticate, removePortfolioItemController);
// GET /users/:id — fetch single user profile (put at end after other routes)
router.get('/:userId', authenticate, getUserByIdController);
// PATCH /users/:userId/follow — idempotent toggle (replaces POST follow + POST unfollow)
router.patch('/:userId/follow', authenticate, toggleFollowController);

export default router;
