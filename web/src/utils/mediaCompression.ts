/**
 * Frontend Media Compression Utility - OPTIMIZED FOR SPEED
 * Compresses images and videos to safe upload size
 */

const TARGET_SIZE = 8 * 1024 * 1024; // 8MB target

export interface CompressionResult {
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  wasCompressed: boolean;
  mimeType: string;
  dataUrl: string;
}

/**
 * Compress image using Canvas API - FAST VERSION
 * Skip compression for small images, do single-pass for large ones
 */
export async function compressImage(
  dataUrl: string
): Promise<CompressionResult> {
  const originalSize = Math.round((dataUrl.length * 3) / 4);

  // Skip compression for small images (< 5MB)
  if (originalSize < 5 * 1024 * 1024) {
    console.log(`[Image] Small enough, skipping compression (${(originalSize / 1024 / 1024).toFixed(2)}MB)`);
    return {
      originalSize,
      compressedSize: originalSize,
      compressionRatio: 1,
      wasCompressed: false,
      mimeType: 'image/jpeg',
      dataUrl,
    };
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        
        // Scale down large images
        if (width > 1280) {
          const scale = 1280 / width;
          width = 1280;
          height = Math.round(height * scale);
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Failed to get canvas context');

        ctx.drawImage(img, 0, 0, width, height);

        // Single compression pass at medium quality for speed
        const quality = 0.6;
        const compressed = canvas.toDataURL('image/jpeg', quality);
        const compressedSize = Math.round((compressed.length * 3) / 4);

        const ratio = originalSize > 0 ? originalSize / compressedSize : 1;
        console.log(`[Image] ${(originalSize / 1024 / 1024).toFixed(2)}MB → ${(compressedSize / 1024 / 1024).toFixed(2)}MB (${ratio.toFixed(1)}x)`);

        resolve({
          originalSize,
          compressedSize,
          compressionRatio: ratio,
          wasCompressed: true,
          mimeType: 'image/jpeg',
          dataUrl: compressed,
        });
      } catch (error) {
        reject(error);
      }
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
}



export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

export function getRecommendedQuality(fileSize: number): number {
  if (fileSize > 20 * 1024 * 1024) return 0.4;
  if (fileSize > 10 * 1024 * 1024) return 0.5;
  if (fileSize > 5 * 1024 * 1024) return 0.65;
  return 0.75;
}
