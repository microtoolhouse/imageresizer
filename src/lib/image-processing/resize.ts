import { canvasToBlob, renderHighQualityCanvas } from './core';
import type { ResizeOptions, ResizeResult } from './types';

export async function resizeImage(
  img: HTMLImageElement,
  options: ResizeOptions
): Promise<ResizeResult> {
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;

  let targetW = Math.max(1, Math.round(options.width));
  let targetH = Math.max(1, Math.round(options.height));

  if (options.maintainAspectRatio) {
    const ratio = origW / origH;
    if (targetW / targetH > ratio) {
      targetW = Math.max(1, Math.round(targetH * ratio));
    } else {
      targetH = Math.max(1, Math.round(targetW / ratio));
    }
  }

  // Handle format background for transparent images converted to JPEG
  const bgColor = options.format === 'image/jpeg' ? (options.backgroundColor || '#ffffff') : undefined;

  const canvas = renderHighQualityCanvas(
    img,
    origW,
    origH,
    targetW,
    targetH,
    bgColor
  );

  const blob = await canvasToBlob(canvas, options.format, options.quality);
  const url = URL.createObjectURL(blob);

  return {
    blob,
    url,
    width: targetW,
    height: targetH,
    size: blob.size,
    format: options.format,
  };
}
