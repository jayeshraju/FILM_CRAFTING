/**
 * Posts routes - CRUD operations and interactions
 * Media is stored in GridFS; thumbnail GridFS ID stored in media metadata.
 */

import { Router, Response } from 'express';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/auth.js';
import { AuthRequest } from '../middleware/error.js';
import { Post } from '../models/Post.js';
import { uploadMultiple } from '../middleware/upload.js';
import { processMedia } from '../utils/mediaProcessor.js';
import { uploadToGridFS, deleteMultipleGridFSFiles } from '../utils/gridfs.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * POST /api/posts
 * Create a new post with optional media files.
 * Uploads each file to GridFS (compressed). Thumbnails stored as a separate GridFS entry.
 * Response includes compressionLabel, originalSize, compressedSize per media item.
 */
router.post(
  '/',
  authenticate,
  uploadMultiple,
  async (req: AuthRequest, res: Response) => {
    const uploadedFileIds: any[] = [];

    try {
      const { text } = req.body;
      const files = req.files as Express.Multer.File[] | undefined;

      if (!text && (!files || files.length === 0)) {
        return res.status(400).json(sendError('Post must have text or media', 400));
      }

      const mediaArray: any[] = [];

      if (files && files.length > 0) {
        for (const file of files) {
          try {
            logger.info(`[Posts] Processing: ${file.originalname} (${(file.size / 1024 / 1024).toFixed(1)}MB)`);

            const processed = await processMedia(file.buffer, file.mimetype, file.originalname);

            // ── Upload thumbnail to GridFS (non-fatal if missing) ──────────
            let thumbnailGridfsId: any = null;
            if (processed.thumbnailBuffer) {
              try {
                thumbnailGridfsId = await uploadToGridFS(
                  processed.thumbnailBuffer,
                  `${file.originalname}_thumb.jpg`,
                  'image/jpeg',
                  { role: 'thumbnail', originalFileId: 'pending', uploadedBy: req.user?.id }
                );
                uploadedFileIds.push(thumbnailGridfsId);
              } catch (thumbErr: any) {
                logger.warn(`[Posts] Thumbnail upload failed (non-fatal): ${thumbErr.message}`);
              }
            }

            // ── Upload main file to GridFS ─────────────────────────────────
            const fileId = await uploadToGridFS(
              processed.buffer,
              file.originalname,
              processed.mimetype,
              {
                originalMimetype: file.mimetype,
                originalSize: processed.originalSize ?? file.size,
                compressedSize: processed.compressedSize,
                compressionRatio: processed.compressionRatio,
                width: processed.width,
                height: processed.height,

                thumbnailGridfsId: thumbnailGridfsId?.toString(),
                uploadedBy: req.user?.id,
              }
            );

            uploadedFileIds.push(fileId);

            const mediaType = 'image';

            mediaArray.push({
              gridfsId: fileId,
              thumbnailGridfsId,
              type: mediaType,
              mimetype: processed.mimetype,
              compressionLabel: processed.compressionLabel,
              originalSize: processed.originalSize ?? file.size,
              compressedSize: processed.compressedSize,
              compressionRatio: processed.compressionRatio,
              width: processed.width,
              height: processed.height,
              originalName: file.originalname,
              uploadedAt: new Date(),
            });

            logger.info(
              `[Posts] Processed: ${file.originalname} → ${(processed.compressedSize! / 1024 / 1024).toFixed(1)}MB (${processed.compressionRatio}% saved)`
            );
          } catch (fileErr: any) {
            logger.error(`[Posts] File processing error: ${file.originalname}: ${fileErr.message}`);
            throw fileErr;
          }
        }
      }

      const post = new Post({
        author: req.user?.id,
        content: text || '',
        media: mediaArray,
      });

      await post.save();
      await post.populate('author', 'firstName lastName avatar');

      logger.info(`[Posts] Created: ${post._id}`);

      res.status(201).json(sendSuccess(post, 'Post created successfully', 201));
    } catch (error: any) {
      if (uploadedFileIds.length > 0) {
        await deleteMultipleGridFSFiles(uploadedFileIds);
      }
      logger.error('[Posts] Create error:', error.message);
      res.status(500).json(sendError(`Failed to create post: ${error.message}`, 500));
    }
  }
);

/**
 * GET /api/posts
 * Paginated feed — media metadata returned (NOT buffers).
 * Client constructs media URL as /api/media/{gridfsId}.
 */
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(50, parseInt(req.query.limit as string) || 10));
    const skip = (page - 1) * limit;

    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'firstName lastName avatar')
      .lean()
      .exec();

    const totalPosts = await Post.countDocuments();
    const totalPages = Math.ceil(totalPosts / limit);

    logger.info(`[Posts] Fetched ${posts.length} posts (page ${page}/${totalPages})`);

    res.json(
      sendSuccess(
        {
          posts,
          pagination: { currentPage: page, totalPages, totalPosts, hasMore: page < totalPages },
        },
        'Posts fetched successfully'
      )
    );
  } catch (error: any) {
    logger.error('[Posts] Fetch error:', error.message);
    res.status(500).json(sendError(`Failed to fetch posts: ${error.message}`, 500));
  }
});

/**
 * GET /api/posts/:id
 */
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const post = await Post.findById(req.params.id).populate('author', 'firstName lastName avatar');
    if (!post) return res.status(404).json(sendError('Post not found', 404));
    res.json(sendSuccess(post, 'Post retrieved successfully'));
  } catch (error: any) {
    res.status(500).json(sendError(`Failed to fetch post: ${error.message}`, 500));
  }
});

/**
 * DELETE /api/posts/:id
 */
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json(sendError('Post not found', 404));
    if (post.author.toString() !== req.user?.id) {
      return res.status(403).json(sendError('Not authorized', 403));
    }

    // Delete main files + thumbnails from GridFS
    const fileIds = post.media.flatMap((m: any) =>
      [m.gridfsId, m.thumbnailGridfsId].filter(Boolean)
    );
    if (fileIds.length > 0) {
      await deleteMultipleGridFSFiles(fileIds);
    }

    await Post.findByIdAndDelete(req.params.id);
    logger.info(`[Posts] Deleted: ${req.params.id}`);
    res.json(sendSuccess(null, 'Post deleted successfully'));
  } catch (error: any) {
    res.status(500).json(sendError(`Failed to delete post: ${error.message}`, 500));
  }
});

/**
 * POST /api/posts/:id/like
 */
router.post('/:id/like', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json(sendError('Post not found', 404));

    const userId = new mongoose.Types.ObjectId(req.user?.id);
    const likeIndex = post.likes.findIndex((id) => id.equals(userId));

    if (likeIndex > -1) {
      post.likes.splice(likeIndex, 1);
    } else {
      post.likes.push(userId);
    }

    await post.save();
    res.json(sendSuccess({ likes: post.likes, liked: likeIndex === -1 }, 'Like toggled'));
  } catch (error: any) {
    res.status(500).json(sendError(`Failed to toggle like: ${error.message}`, 500));
  }
});

/**
 * POST /api/posts/:id/comment
 */
router.post('/:id/comment', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json(sendError('Comment text required', 400));

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json(sendError('Post not found', 404));

    const comment = { author: req.user?.id, content: text, createdAt: new Date() };
    post.comments.push(comment as any);
    await post.save();

    res.status(201).json(sendSuccess(comment, 'Comment added', 201));
  } catch (error: any) {
    res.status(500).json(sendError(`Failed to add comment: ${error.message}`, 500));
  }
});

export default router;
