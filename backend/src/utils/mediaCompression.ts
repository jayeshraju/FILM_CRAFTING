/**
 * Media Compression Utility
 * Automatically compresses any image files to ensure they fit within limits
 */

import sharp from 'sharp';

const TARGET_SIZE = 45 * 1024 * 1024; // Target 45MB (safety margin)
const AGGRESSIVE_COMPRESSION_THRESHOLD = 25 * 1024 * 1024; // Aggressive compression for files > 25MB

export interface CompressionResult {
  data: Buffer;
  format: string;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  wasCompressed: boolean;
}

/**
 * Compress image from base64 string
 * Automatically applies aggressive compression if file exceeds 25MB
 */
export async function compressImageFromBase64(
  base64Data: string
): Promise<CompressionResult> {
  try {
    // Extract MIME type and data
    const matches = base64Data.match(/^data:image\/([a-z]+);base64,(.+)$/);
    if (!matches) {
      throw new Error('Invalid base64 image format');
    }

    const format = matches[1];
    const buffer = Buffer.from(matches[2], 'base64');
    const originalSize = buffer.length;

    // If under threshold, return as-is with light compression
    if (originalSize <= AGGRESSIVE_COMPRESSION_THRESHOLD) {
      try {
        let image = sharp(buffer);
        let metadata = await image.metadata();

        // Slight dimension optimization
        if (metadata.width! > 2560) {
          const scale = 2560 / metadata.width!;
          image = image.resize(Math.round(2560), Math.round(metadata.height! * scale));
        }

        const compressed = await image
          .jpeg({ quality: 80, progressive: true })
          .toBuffer();

        const compressedSize = compressed.length;
        
        console.log(`[MediaCompression] Image: ${(originalSize / 1024 / 1024).toFixed(2)}MB → ${(compressedSize / 1024 / 1024).toFixed(2)}MB`);

        return {
          data: compressed,
          format: 'jpeg',
          originalSize,
          compressedSize,
          compressionRatio: originalSize / compressedSize,
          wasCompressed: compressedSize < originalSize,
        };
      } catch (innerError) {
        // If compression fails, return original
        return {
          data: buffer,
          format,
          originalSize,
          compressedSize: originalSize,
          compressionRatio: 1,
          wasCompressed: false,
        };
      }
    }

    // Aggressive compression for files > 25MB
    console.log(`[MediaCompression] Large image detected: ${(originalSize / 1024 / 1024).toFixed(2)}MB - applying aggressive compression`);

    let image = sharp(buffer);
    let metadata = await image.metadata();

    // Reduce dimensions significantly
    const scaleFactor = originalSize > 40 * 1024 * 1024 ? 0.5 : 0.65;
    const newWidth = Math.round(metadata.width! * scaleFactor);
    const newHeight = Math.round(metadata.height! * scaleFactor);
    
    image = image.resize(newWidth, newHeight);

    // Try progressive quality reduction
    let compressed: Buffer;
    let quality = 65;
    compressed = await image
      .jpeg({ quality, progressive: true })
      .toBuffer();

    let compressedSize = compressed.length;

    // Further reduce quality if still too large
    while (compressedSize > TARGET_SIZE && quality > 25) {
      quality -= 10;
      compressed = await image
        .jpeg({ quality, progressive: true })
        .toBuffer();
      compressedSize = compressed.length;
    }

    const compressionRatio = originalSize / compressedSize;
    
    console.log(
      `[MediaCompression] Image compressed: ${(originalSize / 1024 / 1024).toFixed(2)}MB → ${(compressedSize / 1024 / 1024).toFixed(2)}MB (quality: ${quality}%, ratio: ${compressionRatio.toFixed(2)}x)`
    );

    return {
      data: compressed,
      format: 'jpeg',
      originalSize,
      compressedSize,
      compressionRatio,
      wasCompressed: true,
    };
  } catch (error) {
    console.error('[MediaCompression] Image compression failed:', error);
    throw error;
  }
}

/**
 * Process media from base64 string
 * Returns compressed buffer ready for storage
 */
export async function processMediaFromBase64(
  mediaBase64: string,
  mediaType: 'image'
): Promise<CompressionResult> {
  if (mediaType === 'image') {
    return compressImageFromBase64(mediaBase64);
  }
  
  throw new Error(`Unsupported media type: ${mediaType}`);
}

/**
 * Convert buffer back to base64 data URL
 */
export function bufferToBase64DataUrl(
  buffer: Buffer,
  mimeType: string
): string {
  const base64 = buffer.toString('base64');
  return `data:${mimeType};base64,${base64}`;
}
