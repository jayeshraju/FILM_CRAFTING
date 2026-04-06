import { Response } from 'express';
import { AuthRequest, asyncHandler } from '../middleware/error.js';
import { PostService } from '../services/PostService.js';
import { sendError, sendSuccess } from '../utils/response.js';
import { NotificationService } from '../services/NotificationService.js';
import { Post } from '../models/Post.js';

export const createPostController = asyncHandler(async (req: AuthRequest, res: Response) => {
  const body = req.body;
  const content: string = body.content || '';
  const mediaUrl: string | undefined = body.mediaUrl;
  const mediaType: string | undefined = body.mediaType;
  const projectId: string | undefined = body.projectId;

  // Build the final media array — support both incoming formats:
  //   Format A (from web frontend): { mediaUrl, mediaType }
  //   Format B (direct/legacy):     { media: [{ url, type }] }
  let resolvedMedia: { url: string; type: string }[] = [];

  if (Array.isArray(body.media) && body.media.length > 0) {
    // Format B: media array already provided
    resolvedMedia = body.media;
  } else if (mediaUrl) {
    // Format A: flat fields from frontend, convert to array
    resolvedMedia = [{ url: mediaUrl, type: mediaType || 'image' }];
  }

  // Validate: must have either content or media
  if (!content && resolvedMedia.length === 0) {
    return res.status(400).json(sendError('Post must have content or media', 400));
  }

  try {
    const post = await PostService.createPost(req.user!.id, content, resolvedMedia, projectId);
    res.status(201).json(sendSuccess(post, 'Post created successfully', 201));
  } catch (error: any) {
    res.status(400).json(sendError(error.message, 400));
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
