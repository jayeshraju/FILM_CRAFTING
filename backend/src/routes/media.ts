/**
 * Media routes
 *  GET /api/media/:fileId          — stream compressed media from GridFS
 *  GET /api/media/:fileId/thumbnail — stream thumbnail JPEG from GridFS
 *  POST /api/media/upload-chunk    — receive one chunk of a large file upload
 */

import { Router, Response } from 'express';
import multer from 'multer';
import { ObjectId } from 'mongodb';
import { authenticate } from '../middleware/auth.js';
import { AuthRequest } from '../middleware/error.js';
import { getGridFSStream, getGridFSFileInfo, uploadToGridFS } from '../utils/gridfs.js';
import { processMedia } from '../utils/mediaProcessor.js';
import { MediaChunk } from '../models/MediaChunk.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logger } from '../utils/logger.js';

const router = Router();

// Multer for chunk uploads (2MB + safety headroom)
const chunkUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },  // 4MB headroom over 2MB chunk
});

// ── Helper: stream a GridFS file to response ──────────────────────────────
async function streamGridFSFile(fileId: string, res: Response, contentType?: string) {
  if (!ObjectId.isValid(fileId)) {
    return res.status(400).json({ error: 'Invalid file ID' });
  }

  let fileInfo: any;
  try {
    fileInfo = await getGridFSFileInfo(fileId);
  } catch (err: any) {
    logger.error('[Media] File info error:', err.message);
  }

  if (!fileInfo) {
    return res.status(404).json({ error: 'Media file not found' });
  }

  const mime = contentType || fileInfo.metadata?.mimetype || fileInfo.contentType || 'application/octet-stream';
  res.setHeader('Content-Type', mime);
  res.setHeader('Content-Length', fileInfo.length);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Content-Disposition', `inline; filename="${fileInfo.filename}"`);

  const stream = await getGridFSStream(fileId);
  stream.on('error', (err: any) => {
    logger.error('[Media] Stream error:', err.message);
    if (!res.headersSent) res.status(500).json({ error: 'Stream failed' });
  });
  stream.pipe(res);
}

// ── GET /api/media/:fileId — stream full media ────────────────────────────
router.get('/:fileId', async (req, res: Response) => {
  try {
    await streamGridFSFile(req.params.fileId, res);
  } catch (err: any) {
    logger.error('[Media] GET error:', err.message);
    res.status(500).json({ error: 'Failed to retrieve media' });
  }
});

// ── GET /api/media/:fileId/thumbnail — stream thumbnail ───────────────────
router.get('/:fileId/thumbnail', async (req, res: Response) => {
  try {
    const { fileId } = req.params;
    if (!ObjectId.isValid(fileId)) {
      return res.status(400).json({ error: 'Invalid file ID' });
    }

    // The thumbnail GridFS ID is stored in the main file's metadata
    const fileInfo = await getGridFSFileInfo(fileId).catch(() => null);
    const thumbId: string | undefined = fileInfo?.metadata?.thumbnailGridfsId;

    if (thumbId && ObjectId.isValid(thumbId)) {
      // Serve pre-generated thumbnail
      await streamGridFSFile(thumbId, res, 'image/jpeg');
    } else {
      // No thumbnail — return 404 so client falls back gracefully
      res.status(404).json({ error: 'Thumbnail not available' });
    }
  } catch (err: any) {
    logger.error('[Media] Thumbnail error:', err.message);
    res.status(500).json({ error: 'Failed to retrieve thumbnail' });
  }
});

// ── POST /api/media/upload-chunk ──────────────────────────────────────────
/**
 * Chunked upload protocol:
 *   Client POSTs each 2MB slice with: uploadId, chunkIndex, totalChunks, fileName, mimeType
 *   Server stores each chunk in MongoDB (MediaChunk collection).
 *   On final chunk: assemble → compress → upload to GridFS → delete chunks.
 *
 * Response:
 *   { done: false, received: chunkIndex }     — intermediate
 *   { done: true, gridfsId, compressionLabel } — final chunk processed
 */
router.post(
  '/upload-chunk',
  authenticate,
  chunkUpload.single('chunk'),
  async (req: AuthRequest, res: Response) => {
    try {
      const { uploadId, fileName, mimeType } = req.body;
      const chunkIndex = parseInt(req.body.chunkIndex, 10);
      const totalChunks = parseInt(req.body.totalChunks, 10);
      const chunkData = req.file?.buffer;

      if (!uploadId || !fileName || !mimeType || isNaN(chunkIndex) || isNaN(totalChunks) || !chunkData) {
        return res.status(400).json(sendError('Missing required chunk fields', 400));
      }

      // Validate mime type
      const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowed.includes(mimeType)) {
        return res.status(400).json(sendError(`Unsupported file type: ${mimeType}`, 400));
      }

      // Store chunk (upsert to handle retries)
      await MediaChunk.findOneAndUpdate(
        { uploadId, chunkIndex },
        { uploadId, chunkIndex, totalChunks, fileName, mimeType, data: chunkData, createdAt: new Date() },
        { upsert: true, new: true }
      );

      logger.info(`[Media] Chunk ${chunkIndex + 1}/${totalChunks} received for uploadId=${uploadId}`);

      // Check if all chunks arrived
      const receivedCount = await MediaChunk.countDocuments({ uploadId });
      if (receivedCount < totalChunks) {
        return res.json(sendSuccess({ done: false, received: chunkIndex }, `Chunk ${chunkIndex + 1}/${totalChunks} received`));
      }

      // ── All chunks received — assemble ──────────────────────────────────
      logger.info(`[Media] Assembling ${totalChunks} chunks for uploadId=${uploadId}`);

      const chunks = await MediaChunk.find({ uploadId })
        .sort({ chunkIndex: 1 })
        .select('data')
        .lean();

      const assembled = Buffer.concat(chunks.map((c: any) => c.data));

      // Compress
      const processed = await processMedia(assembled, mimeType, fileName);

      // Upload thumbnail to GridFS (if present)
      let thumbnailGridfsId: any = null;
      if (processed.thumbnailBuffer) {
        try {
          thumbnailGridfsId = await uploadToGridFS(
            processed.thumbnailBuffer,
            `${fileName}_thumb.jpg`,
            'image/jpeg',
            { role: 'thumbnail', uploadedBy: req.user?.id }
          );
        } catch { /* non-fatal */ }
      }

      // Upload main file to GridFS
      const gridfsId = await uploadToGridFS(
        processed.buffer,
        fileName,
        processed.mimetype,
        {
          originalMimetype: mimeType,
          originalSize: processed.originalSize,
          compressedSize: processed.compressedSize,
          compressionRatio: processed.compressionRatio,
          width: processed.width,
          height: processed.height,

          thumbnailGridfsId: thumbnailGridfsId?.toString(),
          uploadedBy: req.user?.id,
        }
      );

      // Clean up all chunks
      await MediaChunk.deleteMany({ uploadId });

      logger.info(`[Media] Chunked upload complete: ${gridfsId} (${processed.compressionRatio}% saved)`);

      res.json(
        sendSuccess(
          {
            done: true,
            gridfsId: gridfsId.toString(),
            compressionLabel: processed.compressionLabel,
            originalSize: processed.originalSize,
            compressedSize: processed.compressedSize,
            compressionRatio: processed.compressionRatio,
            width: processed.width,
            height: processed.height,

          },
          'Upload complete'
        )
      );
    } catch (err: any) {
      logger.error('[Media] Chunk upload error:', err.message);
      res.status(500).json(sendError(`Chunk upload failed: ${err.message}`, 500));
    }
  }
);

export default router;
