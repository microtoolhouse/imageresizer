import JSZip from 'jszip';
import { loadImage } from './core';
import { getExtensionForFormat, replaceExtension } from './file-utils';
import { resizeImage } from './resize';
import type { BatchItem, ResizeOptions } from './types';

export interface BatchSettings {
  width: number;
  height: number;
  maintainAspectRatio: boolean;
  format: ResizeOptions['format'];
  quality: number;
}

export async function processBatchItem(
  item: BatchItem,
  settings: BatchSettings,
  onProgress?: (progressPercent: number) => void
): Promise<BatchItem> {
  try {
    onProgress?.(25);
    const { img } = await loadImage(item.file);
    onProgress?.(50);

    const result = await resizeImage(img, {
      width: settings.width,
      height: settings.height,
      maintainAspectRatio: settings.maintainAspectRatio,
      format: settings.format,
      quality: settings.quality,
    });

    onProgress?.(100);

    return {
      ...item,
      status: 'done',
      progress: 100,
      resultBlob: result.blob,
      resultUrl: result.url,
      resultWidth: result.width,
      resultHeight: result.height,
      resultSize: result.size,
    };
  } catch (err) {
    return {
      ...item,
      status: 'error',
      error: err instanceof Error ? err.message : 'Processing failed',
    };
  }
}

/**
 * Creates a ZIP file containing all successfully processed images in the batch.
 */
export async function createBatchZip(items: BatchItem[], targetFormat: string): Promise<Blob> {
  const zip = new JSZip();
  const ext = getExtensionForFormat(targetFormat);

  const doneItems = items.filter((item) => item.status === 'done' && item.resultBlob);
  if (doneItems.length === 0) {
    throw new Error('No successfully processed images to package in ZIP.');
  }

  doneItems.forEach((item, index) => {
    const rawName = item.name || `image_${index + 1}`;
    const outputFilename = replaceExtension(rawName, ext);
    // Avoid duplicate filenames in zip
    const finalName = `${index + 1}_${outputFilename}`;
    if (item.resultBlob) {
      zip.file(finalName, item.resultBlob);
    }
  });

  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
