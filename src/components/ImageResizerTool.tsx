import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Download,
  RotateCcw,
  Lock,
  Unlock,
  AlertTriangle,
  Info,
  FileImage
} from 'lucide-react';
import {
  loadImage,
  resizeImage,
  compressToTargetKB,
  formatBytes,
  downloadBlob,
  revokeUrlSafe,
  checkHasTransparency,
  replaceExtension,
  getExtensionForFormat,
  type ImageInfo,
  type SupportedFormat,
  type ResizeResult,
  type ExactKBResult
} from '../lib/image-processing';

interface Props {
  initialMode?: 'general' | 'exact-kb';
  initialTargetKB?: number;
  title?: string;
  badge?: string;
}

export const ImageResizerTool: React.FC<Props> = ({
  initialMode = 'exact-kb',
  initialTargetKB = 50,
  title = 'Image Resizer & Compressor',
  badge = 'Fast & In-Browser'
}) => {
  const [mode, setMode] = useState<'general' | 'exact-kb'>(initialMode);
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);
  const [hasAlpha, setHasAlpha] = useState<boolean>(false);

  // General Resizer Controls
  const [width, setWidth] = useState<number>(0);
  const [height, setHeight] = useState<number>(0);
  const [maintainAspectRatio, setMaintainAspectRatio] = useState<boolean>(true);
  const [format, setFormat] = useState<SupportedFormat>('image/jpeg');
  const [quality, setQuality] = useState<number>(0.85);

  // Exact KB Compressor Controls
  const [targetKB, setTargetKB] = useState<number>(initialTargetKB);
  const [customKBInput, setCustomKBInput] = useState<string>(String(initialTargetKB));
  const [allowDimensionReduction, setAllowDimensionReduction] = useState<boolean>(true);

  // Processing & State
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [result, setResult] = useState<ResizeResult | ExactKBResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  // Clean up object URLs on unmount or new result / image change
  useEffect(() => {
    return () => {
      if (result?.url) revokeUrlSafe(result.url);
    };
  }, [result]);

  useEffect(() => {
    return () => {
      if (imageInfo?.dataUrl) revokeUrlSafe(imageInfo.dataUrl);
    };
  }, [imageInfo]);

  const handleFile = async (file: File) => {
    setError(null);
    setStatusMessage(null);
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    try {
      setIsProcessing(true);
      if (imageInfo?.dataUrl) revokeUrlSafe(imageInfo.dataUrl);
      if (result?.url) revokeUrlSafe(result.url);
      const { info, img } = await loadImage(file);
      setImageInfo(info);
      setImgElement(img);
      setWidth(info.width);
      setHeight(info.height);

      const alpha = checkHasTransparency(img);
      setHasAlpha(alpha);

      // Match format to input unless exact KB requires jpeg/webp
      if (file.type === 'image/png') {
        setFormat(alpha ? 'image/webp' : 'image/jpeg');
      } else if (file.type === 'image/webp') {
        setFormat('image/webp');
      } else {
        setFormat('image/jpeg');
      }

      // Initial process
      if (mode === 'exact-kb') {
        await runExactKB(img, targetKB, allowDimensionReduction, alpha ? 'image/webp' : 'image/jpeg');
      } else {
        await runGeneralResize(img, info.width, info.height, true, 'image/jpeg', 0.85);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading image.');
    } finally {
      setIsProcessing(false);
    }
  };

  const runGeneralResize = async (
    img: HTMLImageElement,
    w: number,
    h: number,
    lockRatio: boolean,
    fmt: SupportedFormat,
    q: number
  ) => {
    setIsProcessing(true);
    setError(null);
    try {
      const res = await resizeImage(img, {
        width: w,
        height: h,
        maintainAspectRatio: lockRatio,
        format: fmt,
        quality: q,
      });
      setResult(res);
      setStatusMessage(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resize failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const runExactKB = async (
    img: HTMLImageElement,
    kb: number,
    allowDim: boolean,
    fmt: SupportedFormat
  ) => {
    setIsProcessing(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await compressToTargetKB(img, {
        targetKB: kb,
        allowDimensionReduction: allowDim,
        format: fmt,
        preserveTransparency: hasAlpha,
      });
      setResult(res);
      if (res.message) {
        setStatusMessage(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compression failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Re-process on control changes
  const triggerProcess = useCallback(() => {
    if (!imgElement) return;
    if (mode === 'exact-kb') {
      runExactKB(imgElement, targetKB, allowDimensionReduction, format);
    } else {
      runGeneralResize(imgElement, width, height, maintainAspectRatio, format, quality);
    }
  }, [imgElement, mode, targetKB, allowDimensionReduction, format, width, height, maintainAspectRatio, quality]);

  // Handle Dimension Input with Aspect Ratio
  const handleWidthChange = (newW: number) => {
    setWidth(newW);
    if (maintainAspectRatio && imageInfo && imageInfo.width > 0) {
      const ratio = imageInfo.height / imageInfo.width;
      setHeight(Math.max(1, Math.round(newW * ratio)));
    }
  };

  const handleHeightChange = (newH: number) => {
    setHeight(newH);
    if (maintainAspectRatio && imageInfo && imageInfo.height > 0) {
      const ratio = imageInfo.width / imageInfo.height;
      setWidth(Math.max(1, Math.round(newH * ratio)));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleDownload = () => {
    if (!result?.blob || !imageInfo) return;
    const ext = getExtensionForFormat(result.format);
    const newFilename = replaceExtension(imageInfo.name, ext);
    downloadBlob(result.blob, newFilename);
  };

  const handleReset = () => {
    if (imageInfo?.dataUrl) revokeUrlSafe(imageInfo.dataUrl);
    if (result?.url) revokeUrlSafe(result.url);
    setImageInfo(null);
    setImgElement(null);
    setResult(null);
    setError(null);
    setStatusMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleApplyCustomKB = () => {
    const parsed = parseInt(customKBInput, 10);
    const validKB = !isNaN(parsed) && parsed > 0 ? Math.min(10000, Math.max(1, parsed)) : targetKB;
    setTargetKB(validKB);
    setCustomKBInput(String(validKB));
    if (imgElement) {
      runExactKB(imgElement, validKB, allowDimensionReduction, format);
    }
  };

  return (
    <div id="tool" className="w-full max-w-5xl mx-auto my-6">
      {/* Tool Container */}
      <div className="rounded-2xl border border-neutral-200/90 dark:border-[#2c2c2e] bg-white dark:bg-[#161618] p-5 sm:p-8 shadow-xs transition-colors">
        {/* Tool Header & Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-100 dark:border-neutral-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-neutral-100 dark:bg-neutral-800 px-2.5 py-0.5 text-xs font-mono font-medium text-neutral-800 dark:text-neutral-200">
                {badge}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 dark:text-neutral-100 mt-1">
              {title}
            </h2>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center rounded-xl bg-neutral-100 dark:bg-neutral-900 p-1 self-start sm:self-auto border border-neutral-200/80 dark:border-neutral-700">
            <button
              type="button"
              onClick={() => {
                setMode('exact-kb');
                if (imgElement) runExactKB(imgElement, targetKB, allowDimensionReduction, format);
              }}
              className={`rounded-lg px-4 py-2 text-xs font-medium cursor-pointer transition-all ${
                mode === 'exact-kb'
                  ? 'bg-[#0071e3] text-white shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
              }`}
            >
              Compress to Exact KB
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('general');
                if (imgElement) runGeneralResize(imgElement, width, height, maintainAspectRatio, format, quality);
              }}
              className={`rounded-lg px-4 py-2 text-xs font-medium cursor-pointer transition-all ${
                mode === 'general'
                  ? 'bg-[#0071e3] text-white shadow-xs font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
              }`}
            >
              Resize by Dimensions
            </button>
          </div>
        </div>

        {/* Error notification */}
        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50/80 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Upload State vs Tool State */}
        {!imageInfo ? (
          /* Dropzone Upload */
          <div
            onDragOver={handleDragOver}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`mt-6 flex min-h-[280px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 sm:p-16 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-[#0071e3] bg-blue-50/20 dark:bg-blue-950/20 scale-[0.99]'
                : 'border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-500 bg-neutral-50/40 dark:bg-neutral-900/30 hover:bg-neutral-50 dark:hover:bg-neutral-900/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFile(e.target.files[0]);
                }
              }}
            />
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 mb-4 shadow-2xs">
              <Upload className="h-6 w-6 stroke-[1.75]" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Drag and drop an image here, or <span className="text-[#0071e3] underline underline-offset-2">browse</span>
            </h3>
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400 max-w-sm">
              Supports JPG, JPEG, PNG, and WebP up to 50MB. All processing occurs locally on your browser without uploading to any server.
            </p>
            <div className="mt-5 flex items-center gap-2 text-[11px] font-mono text-neutral-400 dark:text-neutral-500">
              <span className="rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 py-1">JPG</span>
              <span className="rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 py-1">PNG</span>
              <span className="rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 py-1">JPEG</span>
              <span className="rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 py-1">WebP</span>
              <span className="rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 py-1">Others</span>
            </div>
          </div>
        ) : (
          /* Active Image Tool Interface */
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Control Panel */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              {/* Image Metadata Strip */}
              <div className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/80 dark:bg-neutral-900/60 p-3 text-xs gap-3">
                <div className="flex items-center gap-2 truncate">
                  <FileImage className="h-4 w-4 text-neutral-500 dark:text-neutral-400 shrink-0" />
                  <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate" title={imageInfo.name}>
                    {imageInfo.name}
                  </span>
                </div>
                {/* Bigger Change Image Button */}
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 shadow-2xs hover:bg-neutral-100 dark:hover:bg-neutral-700 hover:text-black dark:hover:text-white transition-all cursor-pointer active:scale-95 shrink-0"
                  title="Upload a different image"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Change Image</span>
                </button>
              </div>

              {/* Transparency Notice if applicable */}
              {hasAlpha && (
                <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Transparency detected:</span> Transparent background will be flattened to clean white if exporting to JPEG. Use WebP or PNG to retain transparency.
                  </div>
                </div>
              )}

              {/* Mode-Specific Controls */}
              {mode === 'exact-kb' ? (
                /* EXACT KB MODE CONTROLS */
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-4 space-y-4 bg-white dark:bg-[#1c1c1e]">
                  <div>
                    <label className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 block mb-1.5">
                      Target Maximum File Size (KB)
                    </label>
                    <div className="grid grid-cols-3 gap-2 mb-2">
                      {[20, 50, 100].map((kb) => (
                        <button
                          key={kb}
                          type="button"
                          onClick={() => {
                            setTargetKB(kb);
                            setCustomKBInput(String(kb));
                            if (imgElement) runExactKB(imgElement, kb, allowDimensionReduction, format);
                          }}
                          className={`rounded-lg py-2 text-xs font-mono font-medium cursor-pointer transition-all ${
                            targetKB === kb
                              ? 'bg-[#0071e3] text-white shadow-xs font-semibold border-2 border-[#0071e3]'
                              : 'border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700 hover:border-neutral-300'
                          }`}
                        >
                          {kb} KB
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          type="number"
                          min="1"
                          max="10000"
                          value={customKBInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCustomKBInput(val);
                            const parsed = parseInt(val, 10);
                            if (!isNaN(parsed) && parsed > 0) {
                              setTargetKB(parsed);
                            }
                          }}
                          onBlur={() => {
                            const parsed = parseInt(customKBInput, 10);
                            if (isNaN(parsed) || parsed < 1) {
                              setCustomKBInput(String(targetKB));
                            } else {
                              const clamped = Math.min(10000, Math.max(1, parsed));
                              setTargetKB(clamped);
                              setCustomKBInput(String(clamped));
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleApplyCustomKB();
                          }}
                          className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-sm font-mono text-neutral-900 dark:text-neutral-100 focus:border-[#0071e3] focus:outline-hidden [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          placeholder="Custom KB"
                        />
                        <span className="absolute right-3 top-2 text-xs text-neutral-400 font-mono">KB</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyCustomKB}
                        className="rounded-md bg-[#0071e3] hover:bg-[#0077ed] px-4 py-2 text-xs font-medium text-white transition-colors cursor-pointer shadow-xs active:scale-95"
                      >
                        Apply
                      </button>
                    </div>
                  </div>

                  {/* Allow Dimension Reduction Toggle */}
                  <div className="flex items-start gap-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    <input
                      id="allow-dim-reduction"
                      type="checkbox"
                      checked={allowDimensionReduction}
                      onChange={(e) => {
                        setAllowDimensionReduction(e.target.checked);
                        if (imgElement) runExactKB(imgElement, targetKB, e.target.checked, format);
                      }}
                      className="h-4 w-4 rounded-sm border-neutral-300 dark:border-neutral-700 text-[#0071e3] focus:ring-[#0071e3] mt-0.5 cursor-pointer"
                    />
                    <label htmlFor="allow-dim-reduction" className="text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer select-none">
                      <span className="font-semibold block text-neutral-900 dark:text-neutral-100">Allow dimension reduction if needed</span>
                      If quality reduction alone cannot fit within {targetKB} KB, automatically scale down resolution until size constraint is met.
                    </label>
                  </div>

                  {/* Output Format with PNG Option */}
                  <div>
                    <label className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 block mb-1.5">
                      Target Format
                    </label>
                    <select
                      value={format}
                      onChange={(e) => {
                        const fmt = e.target.value as SupportedFormat;
                        setFormat(fmt);
                        if (imgElement) runExactKB(imgElement, targetKB, allowDimensionReduction, fmt);
                      }}
                      className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:border-[#0071e3] focus:outline-hidden cursor-pointer bg-white dark:bg-neutral-900"
                    >
                      <option value="image/jpeg">JPG / JPEG (Best for photos & portals)</option>
                      <option value="image/png">PNG</option>
                      <option value="image/webp">WebP</option>
                    </select>
                  </div>
                </div>
              ) : (
                /* GENERAL RESIZER CONTROLS */
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-4 space-y-4 bg-white dark:bg-[#1c1c1e]">
                  {/* Width and Height */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Dimensions (Pixels)</label>
                      <button
                        type="button"
                        onClick={() => setMaintainAspectRatio(!maintainAspectRatio)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white cursor-pointer"
                        title="Toggle aspect ratio lock"
                      >
                        {maintainAspectRatio ? (
                          <>
                            <Lock className="h-3 w-3 text-[#0071e3]" />
                            <span className="text-[#0071e3] font-medium">Ratio locked</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3 w-3 text-neutral-400" />
                            <span>Ratio unlocked</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-mono block mb-1">Width (px)</span>
                        <input
                          type="number"
                          min="1"
                          max="10000"
                          value={width}
                          onChange={(e) => handleWidthChange(parseInt(e.target.value) || 0)}
                          className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-sm font-mono text-neutral-900 dark:text-neutral-100 focus:border-[#0071e3] focus:outline-hidden [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-mono block mb-1">Height (px)</span>
                        <input
                          type="number"
                          min="1"
                          max="10000"
                          value={height}
                          onChange={(e) => handleHeightChange(parseInt(e.target.value) || 0)}
                          className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-1.5 text-sm font-mono text-neutral-900 dark:text-neutral-100 focus:border-[#0071e3] focus:outline-hidden [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Format Selector */}
                  <div>
                    <label className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 block mb-1.5">Output Format</label>
                    <select
                      value={format}
                      onChange={(e) => setFormat(e.target.value as SupportedFormat)}
                      className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-xs text-neutral-900 dark:text-neutral-100 focus:border-[#0071e3] focus:outline-hidden cursor-pointer bg-white dark:bg-neutral-900"
                    >
                      <option value="image/jpeg">JPG (Standard photography & portals)</option>
                      <option value="image/webp">WebP (Modern high-efficiency format)</option>
                      <option value="image/png">PNG (Lossless & transparent)</option>
                    </select>
                  </div>

                  {/* Quality Slider (for lossy formats) */}
                  {format !== 'image/png' && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label className="font-semibold text-neutral-900 dark:text-neutral-100">Compression Quality</label>
                        <span className="font-mono text-neutral-600 dark:text-neutral-400">{Math.round(quality * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.05"
                        max="1.00"
                        step="0.01"
                        value={quality}
                        onChange={(e) => setQuality(parseFloat(e.target.value))}
                        className="w-full accent-[#0071e3] cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400 font-mono mt-1">
                        <span>Low</span>
                        <span>High</span>
                      </div>
                    </div>
                  )}

                  {/* Apply Resize Button */}
                  <button
                    type="button"
                    onClick={triggerProcess}
                    disabled={isProcessing}
                    className="w-full rounded-lg bg-[#0071e3] hover:bg-[#0077ed] py-2.5 text-xs font-medium text-white transition-all disabled:opacity-50 cursor-pointer shadow-xs active:scale-[0.99]"
                  >
                    {isProcessing ? 'Processing Image...' : 'Apply Resize & Settings'}
                  </button>
                </div>
              )}

              {/* Status Message Display */}
              {statusMessage && (
                <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 p-3 text-xs text-neutral-700 dark:text-neutral-300 flex items-start gap-2">
                  <Info className="h-4 w-4 text-[#0071e3] shrink-0 mt-0.5" />
                  <span>{statusMessage}</span>
                </div>
              )}
            </div>

            {/* Right Column: Live Before & After Preview */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              {/* Preview Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Original Preview Card */}
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-900/40 p-3 flex flex-col">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-mono uppercase text-[10px] text-neutral-500 dark:text-neutral-400 tracking-wider font-semibold">
                      Original
                    </span>
                    <span className="font-mono text-[11px] text-neutral-700 dark:text-neutral-300 font-medium">
                      {formatBytes(imageInfo.size)}
                    </span>
                  </div>
                  <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
                    <img
                      src={imageInfo.dataUrl}
                      alt="Original image preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                    <span>{imageInfo.width} × {imageInfo.height} px</span>
                    <span>{imageInfo.type.replace('image/', '').toUpperCase()}</span>
                  </div>
                </div>

                {/* Resized / Compressed Preview Card */}
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#1c1c1e] p-3 flex flex-col shadow-2xs">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono uppercase text-[10px] text-neutral-900 dark:text-neutral-100 tracking-wider font-semibold">
                        Processed
                      </span>
                      {result && result.size < imageInfo.size && (
                        <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/50 px-1.5 py-0.2 text-[10px] font-mono text-emerald-800 dark:text-emerald-300 font-medium">
                          -{Math.round(((imageInfo.size - result.size) / imageInfo.size) * 100)}%
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-neutral-950 dark:text-neutral-100">
                      {result ? formatBytes(result.size) : '---'}
                    </span>
                  </div>

                  <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-100/50 dark:bg-neutral-900/50 flex items-center justify-center">
                    {result ? (
                      <img
                        src={result.url}
                        alt="Resized output preview"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-xs text-neutral-400 font-mono">Generating preview...</div>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                    <span>
                      {result ? `${result.width} × ${result.height} px` : '---'}
                    </span>
                    <span className="uppercase">
                      {result ? result.format.replace('image/', '') : '---'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Download Action Section */}
              <div className="mt-6 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-900/50 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      Ready to Download
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                      {result ? `Final file size: ${formatBytes(result.size)} (${result.width}×${result.height}px)` : 'Processing image...'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!result || isProcessing}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0071e3] hover:bg-[#0077ed] px-7 py-3 text-sm font-medium text-white shadow-sm hover:shadow-md active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Processed Image</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
