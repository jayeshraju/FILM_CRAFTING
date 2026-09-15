import { Response } from 'express';
import { AuthRequest, asyncHandler } from '../middleware/error.js';
import { PostService } from '../services/PostService.js';
import { sendError, sendSuccess } from '../utils/response.js';
import { NotificationService } from '../services/NotificationService.js';
import { Post } from '../models/Post.js';
import { logger } from '../utils/logger.js';

/**
 * Legacy JSON-only post creation.
 * Media should be sent via FormData to POST /api/posts (handled by routes/posts.ts).
 * This controller only handles text-only posts or posts with external media URLs.
 */
export const createPostController = asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body;
    const content: string = body.content || '';
    const projectId: string | undefined = body.projectId;

    logger.info(`[Post] Received text-only post: content=${!!content}`);

    // Build the final media array (external URLs only — no base64)
    let resolvedMedia: { url: string; type: string }[] = [];

    if (Array.isArray(body.media) && body.media.length > 0) {
      // Only accept external URL media, reject base64 data URLs
      resolvedMedia = body.media.filter((m: any) =>
        m.url && !m.url.startsWith('data:')
      );
      if (resolvedMedia.length < body.media.length) {
        logger.warn('[Post] Rejected base64 media in JSON body. Use FormData upload instead.');
      }
    }

    // Validate: must have either content or media
    if (!content && resolvedMedia.length === 0) {
      logger.warn(`[Post] No content or media`);
      return res.status(400).json(sendError(
        'Post must have content or media. For file uploads, use multipart/form-data.',
        400
      ));
    }

    // Create and save post
    const post = await PostService.createPost(req.user!.id, content, resolvedMedia, projectId);
    logger.info(`[Post] Created: ${post._id}`);

    res.status(201).json(sendSuccess(post, 'Post created successfully', 201));
  } catch (error: any) {
    logger.error(`[Post Controller] Error: ${error.message}`);
    console.error('[Error Stack]', error);
    res.status(500).json(sendError(`Server error: ${error.message}`, 500));
  }
});

export const getAllPostsController = asyncHandler(async (req: AuthRequest, res: Response) => {
  try {
    const posts = await Post.find()
      .populate('author', 'firstName lastName avatar roles')
      .populate('comments.author', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(sendSuccess(posts, 'Posts fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getPostController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  try {
    const post = await PostService.getPostById(postId);
    if (!post) return res.status(404).json(sendError('Post not found', 404));
    res.json(sendSuccess(post, 'Post fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const getFeedController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { page = 1, limit = 10 } = req.query;
  try {
    const feed = await PostService.getFeed(req.user!.id, Number(page), Number(limit));
    res.json(sendSuccess(feed, 'Feed fetched successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const likePostController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  try {
    const post = await PostService.likePost(postId, req.user!.id);
    // Only notify if it isn't the user's own post
    if (post && (post.author as any)._id?.toString() !== req.user!.id) {
      await NotificationService.createNotification(
        (post?.author as any)._id, 'like', req.user!.id, `liked your post`
      );
    }
    res.json(sendSuccess(post, 'Post liked successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const unlikePostController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  try {
    const post = await PostService.unlikePost(postId, req.user!.id);
    res.json(sendSuccess(post, 'Post unliked successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const addCommentController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  const { content } = req.body;
  try {
    const post = await PostService.addComment(postId, req.user!.id, content);
    // Populate the comments after adding
    await post?.populate('comments.author', 'firstName lastName avatar');
    // Only notify if it isn't the user's own post
    if (post && (post.author as any)._id?.toString() !== req.user!.id) {
      await NotificationService.createNotification(
        (post?.author as any)._id, 'comment', req.user!.id, `commented on your post`
      );
    }
    res.json(sendSuccess(post, 'Comment added successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});

export const deletePostController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  try {
    await Post.findOneAndDelete({ _id: postId, author: req.user!.id });
    res.json(sendSuccess(null, 'Post deleted successfully'));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
  }
});
