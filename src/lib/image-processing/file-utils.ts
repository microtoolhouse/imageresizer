/**
 * Utilities for formatting file sizes, handling blob downloads,
 * detecting alpha channels, and managing object URLs.
 */

export function formatBytes(bytes: number, decimals: number = 1): string {
  if (bytes === 0) return '0 Bytes';
  if (bytes < 1024) return `${bytes} B`;
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function revokeUrlSafe(url?: string): void {
  if (url && url.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    }
  }
}

export function getExtensionForFormat(format: string): string {
  switch (format) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}

export function replaceExtension(filename: string, newExt: string): string {
  const dotIndex = filename.lastIndexOf('.');
  const baseName = dotIndex !== -1 ? filename.substring(0, dotIndex) : filename;
  return `${baseName}.${newExt.replace(/^\./, '')}`;
}

/**
 * Checks if an image has any non-opaque pixels by sampling canvas data.
 */
export function checkHasTransparency(img: HTMLImageElement): boolean {
  try {
    const canvas = document.createElement('canvas');
    // Sample a small downscaled version to keep it very fast
    const sampleW = Math.min(img.naturalWidth || img.width, 100);
    const sampleH = Math.min(img.naturalHeight || img.height, 100);
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;

    ctx.drawImage(img, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

    // Check alpha channel (every 4th byte)
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 254) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}
