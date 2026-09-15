/**
 * Media processing utility for image compression.
 * Uses Sharp for images.
 */

import sharp from 'sharp';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

// ── Types ──────────────────────────────────────────────────────────────────

export interface ProcessedMedia {
  buffer: Buffer;
  mimetype: string;
  compressionLabel?: string;
  originalSize?: number;
  compressedSize?: number;
  compressionRatio?: number;       // percentage saved (e.g. 85 = 85% smaller)
  thumbnailBuffer?: Buffer;        // JPEG thumbnail
  width?: number;
  height?: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Generate a thumbnail image for an image file using sharp.
 * Returns a JPEG Buffer at max 480px wide, quality 75.
 */
const generateImageThumbnail = async (buffer: Buffer): Promise<Buffer | null> => {
  try {
    return await sharp(buffer)
      .resize(480, undefined, { withoutEnlargement: true, fit: 'inside' })
      .jpeg({ quality: 75 })
      .toBuffer();
  } catch {
    return null;
  }
};

// ── Image processing ───────────────────────────────────────────────────────

export const processImage = async (
  buffer: Buffer,
  originalName: string
): Promise<ProcessedMedia> => {
  const originalSize = buffer.length;

  try {
    const sizeInMB = originalSize / (1024 * 1024);

    // Get source dimensions
    const metadata = await sharp(buffer).metadata();

    let transform = sharp(buffer);

    if (sizeInMB >= 0.5) {
      // Resize only if wider than 1920px
      if ((metadata.width ?? 0) > 1920) {
        transform = transform.resize(1920, undefined, {
          withoutEnlargement: true,
          fit: 'inside',
        });
      }
      transform = transform.webp({ quality: 75 });
    } else {
      // Small file — lighter compression
      transform = transform.webp({ quality: 80 });
    }

    const outputBuffer = await transform.toBuffer();
    const compressedSize = outputBuffer.length;
    const compressionRatio = Math.round((1 - compressedSize / originalSize) * 100);

    // Dimensions of output
    const outMeta = await sharp(outputBuffer).metadata();
    const width = outMeta.width ?? metadata.width;
    const height = outMeta.height ?? metadata.height;

    // Generate thumbnail
    const thumbnailBuffer = await generateImageThumbnail(outputBuffer);

    const compressionLabel = compressionRatio > 0
      ? `Compressed ${compressionRatio}%`
      : 'Image optimised';

    console.log(
      `[MediaProcessor] Image: ${sizeInMB.toFixed(1)}MB → ${(compressedSize / 1024 / 1024).toFixed(1)}MB (${compressionRatio}% saved)`
    );

    return {
      buffer: outputBuffer,
      mimetype: 'image/webp',
      compressionLabel,
      originalSize,
      compressedSize,
      compressionRatio,
      thumbnailBuffer: thumbnailBuffer ?? undefined,
      width,
      height,
    };
  } catch (error: any) {
    console.error('[MediaProcessor] Image processing failed:', error.message);
    throw error;
  }
};

// ── Dispatcher ─────────────────────────────────────────────────────────────

export const processMedia = async (
  buffer: Buffer,
  mimetype: string,
  originalName: string
): Promise<ProcessedMedia> => {
  if (mimetype.startsWith('image/')) {
    return processImage(buffer, originalName);
  }
  throw new Error(`Unsupported media type: ${mimetype}. Only images are supported.`);
};

export default { processImage, processMedia };
