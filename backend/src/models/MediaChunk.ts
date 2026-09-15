/**
 * MediaChunk — temporary storage for chunked file uploads.
 * 
 * When a client splits a large file into 2MB chunks and POSTs each one,
 * chunks are stored here. On the final chunk, the route assembles them,
 * compresses the full file, and saves it to GridFS.
 *
 * TTL index automatically deletes stuck chunks after 1 hour.
 */

import mongoose from 'mongoose';

interface IMediaChunk extends mongoose.Document {
  uploadId: string;          // client-generated UUID, shared by all chunks of a file
  chunkIndex: number;        // 0-based
  totalChunks: number;
  fileName: string;
  mimeType: string;
  data: Buffer;
  createdAt: Date;
}

const mediaChunkSchema = new mongoose.Schema<IMediaChunk>({
  uploadId:    { type: String, required: true, index: true },
  chunkIndex:  { type: Number, required: true },
  totalChunks: { type: Number, required: true },
  fileName:    { type: String, required: true },
  mimeType:    { type: String, required: true },
  data:        { type: Buffer, required: true },
  createdAt:   { type: Date, default: Date.now },
});

// Compound index for fast assembly query
mediaChunkSchema.index({ uploadId: 1, chunkIndex: 1 }, { unique: true });

// TTL: auto-delete unfinished uploads after 1 hour to prevent storage leak
mediaChunkSchema.index({ createdAt: 1 }, { expireAfterSeconds: 3600 });

export const MediaChunk = mongoose.model<IMediaChunk>('MediaChunk', mediaChunkSchema);
