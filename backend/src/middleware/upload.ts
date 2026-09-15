/**
 * Multer upload middleware configuration
 * Uses memory storage with no file size limits
 */

import multer from 'multer';
import type { Request } from 'express';

const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  // No limits field - accepts any file size
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    // Accept all file types - we'll validate on the backend
    cb(null, true);
  },
});

export const uploadSingle = upload.single('media');
export const uploadMultiple = upload.array('media', 10);

export default upload;
