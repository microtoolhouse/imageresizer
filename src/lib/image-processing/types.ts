export type SupportedFormat = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ImageInfo {
  file: File;
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  dataUrl: string;
}

export interface ResizeOptions {
  width: number;
  height: number;
  maintainAspectRatio: boolean;
  format: SupportedFormat;
  quality: number; // 0.01 to 1.00
  backgroundColor?: string; // e.g. '#ffffff' for transparent PNG -> JPEG conversion
}

export interface ResizeResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  size: number;
  format: SupportedFormat;
}

export interface ExactKBOptions {
  targetKB: number;
  allowDimensionReduction: boolean;
  format: SupportedFormat;
  preserveTransparency?: boolean;
}

export interface ExactKBResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  size: number;
  sizeBytes: number;
  format: SupportedFormat;
  targetReached: boolean;
  iterations: number;
  dimensionReduced: boolean;
  message?: string;
}

export type InstagramPresetId = 'square' | 'portrait' | 'landscape' | 'story';
export type FitMode = 'cover' | 'contain' | 'stretch';

export interface InstagramPreset {
  id: InstagramPresetId;
  name: string;
  width: number;
  height: number;
  aspectLabel: string;
  description: string;
}

export interface InstagramProcessOptions {
  preset: InstagramPreset;
  fitMode: FitMode;
  backgroundColor: string; // for contain letterboxing
  format: SupportedFormat;
  quality: number;
}

export interface BatchItem {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  originalWidth: number;
  originalHeight: number;
  thumbnail: string;
  status: 'idle' | 'processing' | 'done' | 'error';
  progress?: number;
  resultBlob?: Blob;
  resultUrl?: string;
  resultWidth?: number;
  resultHeight?: number;
  resultSize?: number;
  error?: string;
}
