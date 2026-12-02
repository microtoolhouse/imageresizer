import { canvasToBlob } from './core';
import type { InstagramPreset, InstagramProcessOptions, ResizeResult } from './types';

export const INSTAGRAM_PRESETS: InstagramPreset[] = [
  {
    id: 'square',
    name: 'Square Post',
    width: 1080,
    height: 1080,
    aspectLabel: '1:1',
    description: 'Standard Instagram feed square post. Best for portraits, quotes, and products.',
  },
  {
    id: 'portrait',
    name: 'Portrait Post',
    width: 1080,
    height: 1350,
    aspectLabel: '4:5',
    description: 'Optimal Instagram feed post. Takes up maximal screen real estate on mobile feeds.',
  },
  {
    id: 'story',
    name: 'Story / Reel',
    width: 1080,
    height: 1920,
    aspectLabel: '9:16',
    description: 'Full-screen vertical format for Instagram Stories, Reels, and Highlights.',
  },
  {
    id: 'landscape',
    name: 'Landscape Post',
    width: 1080,
    height: 566,
    aspectLabel: '1.91:1',
    description: 'Horizontal banner format for landscapes, wide photography, and group shots.',
  },
];

export async function processInstagramImage(
  img: HTMLImageElement,
  options: InstagramProcessOptions
): Promise<ResizeResult> {
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;
  const targetW = options.preset.width;
  const targetH = options.preset.height;

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get 2d context for Instagram processing');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Fill background if specified (especially important for contain / letterboxing)
  ctx.fillStyle = options.backgroundColor || '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);

  if (options.fitMode === 'cover') {
    // Smart center crop
    const scale = Math.max(targetW / origW, targetH / origH);
    const scaledW = origW * scale;
    const scaledH = origH * scale;
    const offsetX = (targetW - scaledW) / 2;
    const offsetY = (targetH - scaledH) / 2;
    ctx.drawImage(img, offsetX, offsetY, scaledW, scaledH);
  } else if (options.fitMode === 'contain') {
    // Letterbox / pillarbox (no cropping, full image preserved)
    const scale = Math.min(targetW / origW, targetH / origH);
    const scaledW = origW * scale;
    const scaledH = origH * scale;
    const offsetX = (targetW - scaledW) / 2;
    const offsetY = (targetH - scaledH) / 2;
    ctx.drawImage(img, offsetX, offsetY, scaledW, scaledH);
  } else {
    // Stretch
    ctx.drawImage(img, 0, 0, targetW, targetH);
  }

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
