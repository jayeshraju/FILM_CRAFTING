/**
 * GridFS utility for storing and retrieving large files in MongoDB
 */

import { GridFSBucket, ObjectId } from 'mongodb';
import mongoose from 'mongoose';
import { Readable } from 'stream';

let gridFSBucket: GridFSBucket | undefined;

// Initialize GridFS bucket when MongoDB connection is established
export const initializeGridFS = (): GridFSBucket | undefined => {
  if (mongoose.connection.readyState === 1 && !gridFSBucket) {
    gridFSBucket = new GridFSBucket(mongoose.connection.db!);
  }
  return gridFSBucket;
};

/**
 * Upload a file to GridFS
 * @param buffer - The file buffer to upload
 * @param filename - The filename to store
 * @param mimetype - MIME type of the file
 * @param metadata - Additional metadata
 * @returns The GridFS file ID
 */
export const uploadToGridFS = async (
  buffer: Buffer,
  filename: string,
  mimetype: string,
  metadata: Record<string, any> = {}
): Promise<ObjectId> => {
  try {
    const bucket = gridFSBucket || initializeGridFS();
    
    if (!bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    return new Promise<ObjectId>((resolve, reject) => {
      const uploadStream = bucket.openUploadStream(filename, {
        metadata: {
          ...metadata,
          contentType: mimetype,
          uploadedAt: new Date(),
        },
      });

      uploadStream.on('finish', () => {
        resolve(uploadStream.id as ObjectId);
      });

      uploadStream.on('error', (error: Error) => {
        reject(error);
      });

      uploadStream.end(buffer);
    });
  } catch (error: any) {
    console.error('[GridFS Upload Error]', error.message);
    throw error;
  }
};

/**
 * Get a download stream for a file from GridFS
 * @param fileId - The GridFS file ID
 * @returns A readable stream of the file
 */
export const getGridFSStream = async (fileId: ObjectId | string): Promise<Readable> => {
  try {
    const bucket = gridFSBucket || initializeGridFS();
    
    if (!bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    // Convert string to ObjectId if necessary
    const objectId = typeof fileId === 'string' ? new ObjectId(fileId) : fileId;

    const downloadStream = bucket.openDownloadStream(objectId);
    return downloadStream;
  } catch (error: any) {
    console.error('[GridFS Download Error]', error.message);
    throw error;
  }
};

/**
 * Get file metadata from GridFS
 * @param fileId - The GridFS file ID
 * @returns File metadata
 */
export const getGridFSFileInfo = async (fileId: ObjectId | string): Promise<any> => {
  try {
    const bucket = gridFSBucket || initializeGridFS();
    
    if (!bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    const objectId = typeof fileId === 'string' ? new ObjectId(fileId) : fileId;
    
    // Query the fs.files collection directly
    const fileInfo = await mongoose.connection.db!
      .collection('fs.files')
      .findOne({ _id: objectId });

    return fileInfo;
  } catch (error: any) {
    console.error('[GridFS File Info Error]', error.message);
    throw error;
  }
};

/**
 * Delete a file from GridFS
 * @param fileId - The GridFS file ID to delete
 */
export const deleteGridFSFile = async (fileId: ObjectId | string): Promise<void> => {
  try {
    const bucket = gridFSBucket || initializeGridFS();
    
    if (!bucket) {
      throw new Error('GridFS bucket not initialized');
    }

    const objectId = typeof fileId === 'string' ? new ObjectId(fileId) : fileId;
    
    await bucket.delete(objectId);
  } catch (error: any) {
    console.error('[GridFS Delete Error]', error.message);
    throw error;
  }
};

/**
 * Delete multiple files from GridFS (for cleanup)
 * @param fileIds - Array of GridFS file IDs to delete
 */
export const deleteMultipleGridFSFiles = async (fileIds: (ObjectId | string)[]): Promise<void> => {
  if (!fileIds || fileIds.length === 0) {
    return;
  }

  const deletePromises = fileIds.map((fileId) =>
    deleteGridFSFile(fileId).catch((err: any) => {
      console.error(`[GridFS Cleanup] Failed to delete ${fileId}:`, err.message);
    })
  );

  await Promise.allSettled(deletePromises);
};

export default {
  initializeGridFS,
  uploadToGridFS,
  getGridFSStream,
  getGridFSFileInfo,
  deleteGridFSFile,
  deleteMultipleGridFSFiles,
};
