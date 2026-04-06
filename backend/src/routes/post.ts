import { Router } from 'express';
import { authenticate } from '../middleware/auth.ts';
import {
  createPostController,
  getAllPostsController,
  getPostController,
  getFeedController,
  likePostController,
  unlikePostController,
  addCommentController,
  deletePostController,
} from '../controllers/PostController.ts';

const router = Router();

router.get('/', authenticate, getAllPostsController);
router.post('/', authenticate, createPostController);
router.get('/feed', authenticate, getFeedController);
router.get('/:postId', authenticate, getPostController);
router.post('/:postId/like', authenticate, likePostController);
router.post('/:postId/unlike', authenticate, unlikePostController);
router.post('/:postId/comment', authenticate, addCommentController);
router.post('/:postId/comments', authenticate, addCommentController);
router.delete('/:postId', authenticate, deletePostController);

export default router;
