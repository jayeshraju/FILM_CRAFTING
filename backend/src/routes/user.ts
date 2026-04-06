import { Router } from 'express';
import { authenticate } from '../middleware/auth.ts';
import {
  getAllUsersController,
  getUserByIdController,
  searchUsersController,
  followUserController,
  unfollowUserController,
  addPortfolioItemController,
  getRecommendationsController,
  updateProfileController,
} from '../controllers/UserController.ts';

const router = Router();

router.get('/', authenticate, getAllUsersController);
// These routes MUST come before /:userId to avoid matching :userId as a parameter
router.get('/search', authenticate, searchUsersController);
router.get('/recommendations', authenticate, getRecommendationsController);
router.put('/profile', authenticate, updateProfileController);
router.post('/portfolio', authenticate, addPortfolioItemController);
// GET /users/:id — fetch single user profile (put at end after other routes)
router.get('/:userId', authenticate, getUserByIdController);
router.post('/:userId/follow', authenticate, followUserController);
router.post('/:userId/unfollow', authenticate, unfollowUserController);

export default router;
