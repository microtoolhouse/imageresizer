import { canvasToBlob, renderHighQualityCanvas } from './core';
import type { ExactKBOptions, ExactKBResult, SupportedFormat } from './types';

/**
 * Iterative binary search engine that compresses an image to strictly fit under targetKB.
 * Iteratively tunes compression quality (0.05 - 0.98) and, if allowed and required,
 * proportionally reduces dimensions until output size <= targetKB * 1024.
 */
export async function compressToTargetKB(
  img: HTMLImageElement,
  options: ExactKBOptions
): Promise<ExactKBResult> {
  const targetBytes = Math.floor(options.targetKB * 1024);
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;

  const effectiveFormat: SupportedFormat = options.format;

  // For JPEG, flatten transparency to clean white; for PNG and WebP, retain alpha
  const bgColor = effectiveFormat === 'image/jpeg' ? '#ffffff' : undefined;

  let currentScale = 1.0;
  let currentW = origW;
  let currentH = origH;
  let totalIterations = 0;
  let bestBlob: Blob | null = null;
  let bestW = currentW;
  let bestH = currentH;
  let dimensionReduced = false;

  const maxDimensionAttempts = options.allowDimensionReduction ? 8 : 1;

  for (let dimAttempt = 0; dimAttempt < maxDimensionAttempts; dimAttempt++) {
    currentW = Math.max(20, Math.round(origW * currentScale));
    currentH = Math.max(20, Math.round(origH * currentScale));

    const canvas = renderHighQualityCanvas(
      img,
      origW,
      origH,
      currentW,
      currentH,
      bgColor
    );

    // Binary search on quality between minQ and maxQ
    let minQ = 0.05;
    let maxQ = 0.98;
    let localBestBlob: Blob | null = null;

    // 8 binary search steps gives precision to ~0.003
    for (let step = 0; step < 8; step++) {
      totalIterations++;
      const testQ = (minQ + maxQ) / 2;
      const testBlob = await canvasToBlob(canvas, effectiveFormat, testQ);

      if (testBlob.size <= targetBytes) {
        // Meets constraint! Try higher quality for better fidelity
        localBestBlob = testBlob;
        minQ = testQ;
      } else {
        // Too large, decrease quality
        maxQ = testQ;
      }

      // Yield briefly to main thread halfway to keep UI/INP completely fluid
      if (step === 3) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }

    // Check boundary at absolute minimum quality (0.05) if no valid blob was found
    if (!localBestBlob) {
      totalIterations++;
      const minBlob = await canvasToBlob(canvas, effectiveFormat, 0.05);
      if (minBlob.size <= targetBytes) {
        localBestBlob = minBlob;
      } else {
        // Even at 0.05 quality, it's too large for these dimensions
        if (!options.allowDimensionReduction) {
          // Cannot reduce dimensions, so return this closest result with failure flag
          bestBlob = minBlob;
          bestW = currentW;
          bestH = currentH;
          break;
        }

        // Calculate aggressive downscale factor based on byte ratio
        const sizeRatio = targetBytes / minBlob.size;
        // Area scales with square of linear dimensions, use sqrt with margin
        const nextScaleStep = Math.max(0.2, Math.sqrt(sizeRatio) * 0.90);
        currentScale = Math.min(currentScale * 0.85, currentScale * nextScaleStep);
        dimensionReduced = true;
        await new Promise((resolve) => setTimeout(resolve, 0));
        continue;
      }
    }

    if (localBestBlob && localBestBlob.size <= targetBytes) {
      bestBlob = localBestBlob;
      bestW = currentW;
      bestH = currentH;
      break;
    }
  }

  // Safety fallback if no blob met criteria
  if (!bestBlob) {
    const finalCanvas = renderHighQualityCanvas(
      img,
      origW,
      origH,
      Math.max(20, Math.round(origW * currentScale)),
      Math.max(20, Math.round(origH * currentScale)),
      bgColor
    );
    bestBlob = await canvasToBlob(finalCanvas, effectiveFormat, 0.05);
    bestW = finalCanvas.width;
    bestH = finalCanvas.height;
  }

  const targetReached = bestBlob.size <= targetBytes;
  let message: string | undefined;

  if (!targetReached) {
    message = options.allowDimensionReduction
      ? `Could not reach ${options.targetKB} KB without reducing dimensions past minimum limits. Closest size achieved: ${(bestBlob.size / 1024).toFixed(1)} KB.`
      : `Cannot reach ${options.targetKB} KB while preserving original resolution (${origW}x${origH}). Enable "Allow dimension reduction" to fit under ${options.targetKB} KB.`;
  } else if (dimensionReduced) {
    message = `Target reached by reducing resolution to ${bestW}x${bestH} to preserve image clarity at ${options.targetKB} KB.`;
  }

  return {
    blob: bestBlob,
    url: URL.createObjectURL(bestBlob),
    width: bestW,
    height: bestH,
    size: bestBlob.size,
    sizeBytes: bestBlob.size,
    format: effectiveFormat,
    targetReached,
    iterations: totalIterations,
    dimensionReduced,
    message,
  };
}
