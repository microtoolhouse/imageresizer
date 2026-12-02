import type { ImageInfo, SupportedFormat } from './types';

/**
 * Loads a File into an HTMLImageElement and extracts its metadata.
 */
export function loadImage(file: File): Promise<{ info: ImageInfo; img: HTMLImageElement }> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error(`Invalid file type: ${file.type || 'unknown'}. Please upload a JPG, PNG, or WebP image.`));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const info: ImageInfo = {
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        dataUrl: objectUrl,
      };
      resolve({ info, img });
    };

    img.onerror = () => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // Ignore
      }
      reject(new Error('Failed to load image. The file may be corrupted.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Helper to convert an HTMLCanvasElement to a Blob with fallback.
 */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: SupportedFormat = 'image/jpeg',
  quality: number = 0.85
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Canvas to Blob conversion failed.'));
        }
      },
      format,
      // For PNG quality is ignored by browser, for JPEG/WebP it is 0..1
      format === 'image/png' ? undefined : quality
    );
  });
}

/**
 * High-quality stepped downsampling.
 * When shrinking by more than 50%, stepping down by halves prevents aliasing and produces sharp, clean results.
 */
export function renderHighQualityCanvas(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  backgroundColor?: string
): HTMLCanvasElement {
  // If target is larger or equal to half source dimensions, render directly
  let currentWidth = sourceWidth;
  let currentHeight = sourceHeight;

  // Multi-step downsampling loop
  let currentCanvas: HTMLCanvasElement = document.createElement('canvas');
  currentCanvas.width = currentWidth;
  currentCanvas.height = currentHeight;
  let currentCtx = currentCanvas.getContext('2d');
  if (!currentCtx) throw new Error('Could not get 2d context');

  currentCtx.imageSmoothingEnabled = true;
  currentCtx.imageSmoothingQuality = 'high';

  if (backgroundColor) {
    currentCtx.fillStyle = backgroundColor;
    currentCtx.fillRect(0, 0, currentWidth, currentHeight);
  }
  currentCtx.drawImage(source, 0, 0, currentWidth, currentHeight);

  // Halving steps
  while (currentWidth * 0.5 > targetWidth && currentHeight * 0.5 > targetHeight) {
    const nextWidth = Math.floor(currentWidth * 0.5);
    const nextHeight = Math.floor(currentHeight * 0.5);

    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = nextWidth;
    stepCanvas.height = nextHeight;
    const stepCtx = stepCanvas.getContext('2d');
    if (!stepCtx) break;

    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = 'high';
    stepCtx.drawImage(currentCanvas, 0, 0, nextWidth, nextHeight);

    currentCanvas = stepCanvas;
    currentWidth = nextWidth;
    currentHeight = nextHeight;
  }

  // Final scale to exact target width and height
  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = targetWidth;
  finalCanvas.height = targetHeight;
  const finalCtx = finalCanvas.getContext('2d');
  if (!finalCtx) throw new Error('Could not get final 2d context');

  finalCtx.imageSmoothingEnabled = true;
  finalCtx.imageSmoothingQuality = 'high';

  if (backgroundColor) {
    finalCtx.fillStyle = backgroundColor;
    finalCtx.fillRect(0, 0, targetWidth, targetHeight);
  }

  finalCtx.drawImage(currentCanvas, 0, 0, targetWidth, targetHeight);
  return finalCanvas;
}
