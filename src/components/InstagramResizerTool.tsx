import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  RotateCcw
} from 'lucide-react';
import {
  loadImage,
  processInstagramImage,
  INSTAGRAM_PRESETS,
  formatBytes,
  downloadBlob,
  replaceExtension,
  getExtensionForFormat,
  revokeUrlSafe,
  type ImageInfo,
  type InstagramPreset,
  type FitMode,
  type SupportedFormat,
  type ResizeResult
} from '../lib/image-processing';

export const InstagramResizerTool: React.FC = () => {
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<InstagramPreset>(INSTAGRAM_PRESETS[0]);
  const [fitMode, setFitMode] = useState<FitMode>('contain');
  const [backgroundColor, setBackgroundColor] = useState<string>('#ffffff');
  const [format, setFormat] = useState<SupportedFormat>('image/jpeg');
  const [quality, setQuality] = useState<number>(0.92);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [result, setResult] = useState<ResizeResult | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    if (!file.type.startsWith('image/')) return;
    try {
      setIsProcessing(true);
      if (imageInfo?.dataUrl) revokeUrlSafe(imageInfo.dataUrl);
      if (result?.url) revokeUrlSafe(result.url);
      const { info, img } = await loadImage(file);
      setImageInfo(info);
      setImgElement(img);

      const res = await processInstagramImage(img, {
        preset: selectedPreset,
        fitMode,
        backgroundColor,
        format,
        quality,
      });
      setResult(res);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to load image');
    } finally {
      setIsProcessing(false);
    }
  };

  const reprocess = async (
    preset: InstagramPreset = selectedPreset,
    mode: FitMode = fitMode,
    bg: string = backgroundColor,
    fmt: SupportedFormat = format,
    q: number = quality
  ) => {
    if (!imgElement) return;
    setIsProcessing(true);
    try {
      const res = await processInstagramImage(imgElement, {
        preset,
        fitMode: mode,
        backgroundColor: bg,
        format: fmt,
        quality: q,
      });
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (!result?.blob || !imageInfo) return;
    const ext = getExtensionForFormat(format);
    const newName = `instagram-${selectedPreset.id}-${replaceExtension(imageInfo.name, ext)}`;
    downloadBlob(result.blob, newName);
  };

  const handleReset = () => {
    if (imageInfo?.dataUrl) revokeUrlSafe(imageInfo.dataUrl);
    if (result?.url) revokeUrlSafe(result.url);
    setImageInfo(null);
    setImgElement(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div id="instagram-tool" className="w-full max-w-5xl mx-auto my-6">
      <div className="rounded-2xl border border-neutral-200/90 dark:border-[#2c2c2e] bg-white dark:bg-[#161618] p-5 sm:p-8 shadow-xs transition-colors">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-100 dark:border-neutral-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-neutral-100 dark:bg-neutral-800 px-2.5 py-0.5 text-xs font-mono font-medium text-neutral-800 dark:text-neutral-200">
                Official 2027 Aspect Ratios
              </span>
              <span className="text-xs text-neutral-400 font-mono">No-Crop Fit</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 dark:text-neutral-100 mt-1">
              Instagram Image Resizer
            </h2>
          </div>

          {imageInfo && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Change Photo
            </button>
          )}
        </div>

        {!imageInfo ? (
          /* Dropzone */
          <div
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`mt-6 flex min-h-[280px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 sm:p-16 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-[#0071e3] bg-blue-50/50 dark:bg-blue-950/20 scale-[0.99]'
                : 'border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-600 bg-neutral-50/40 dark:bg-neutral-900/60 hover:bg-neutral-50 dark:hover:bg-neutral-900'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFile(e.target.files[0]);
              }}
            />
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 mb-4 shadow-2xs">
              <Upload className="h-6 w-6 stroke-[1.75]" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-white">
              Upload photo to fit Instagram dimensions
            </h3>
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400 max-w-sm">
              Converts photos to 1080×1080 Square, 1080×1350 Portrait, or 1080×1920 Story with zero pixel compression blur.
            </p>
          </div>
        ) : (
          /* Active Tool */
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Preset & Fit Controls */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              {/* Preset Cards */}
              <div>
                <label className="text-xs font-semibold text-neutral-900 dark:text-white block mb-2 font-mono uppercase tracking-wider">
                  Select Format Preset
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {INSTAGRAM_PRESETS.map((preset) => {
                    const isSelected = selectedPreset.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setSelectedPreset(preset);
                          reprocess(preset, fitMode, backgroundColor, format, quality);
                        }}
                        className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-neutral-950 dark:border-white bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 shadow-2xs'
                            : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-600'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{preset.name}</span>
                          <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                            isSelected ? 'bg-neutral-800 dark:bg-neutral-200 text-neutral-300 dark:text-neutral-800' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                          }`}>
                            {preset.aspectLabel}
                          </span>
                        </div>
                        <span className={`text-[11px] font-mono mt-1 ${isSelected ? 'text-neutral-400 dark:text-neutral-600' : 'text-neutral-500 dark:text-neutral-400'}`}>
                          {preset.width} × {preset.height} px
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fit Mode Controls */}
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 p-4 space-y-4 bg-white dark:bg-neutral-900">
                <div>
                  <label className="text-xs font-semibold text-neutral-900 dark:text-white block mb-2 font-mono uppercase tracking-wider">
                    Fit & Cropping Strategy
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'contain', label: 'Contain', desc: 'No crop / Letterbox' },
                      { id: 'cover', label: 'Cover', desc: 'Smart center crop' },
                      { id: 'stretch', label: 'Stretch', desc: 'Fit exactly' },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          const m = mode.id as FitMode;
                          setFitMode(m);
                          reprocess(selectedPreset, m, backgroundColor, format, quality);
                        }}
                        className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                          fitMode === mode.id
                            ? 'border-neutral-950 dark:border-white bg-neutral-100/90 dark:bg-neutral-800 text-neutral-950 dark:text-white font-semibold'
                            : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-neutral-300 dark:hover:border-neutral-600'
                        }`}
                      >
                        <div className="text-xs">{mode.label}</div>
                        <div className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-tight">{mode.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Letterbox Background Color (only for contain mode) */}
                {fitMode === 'contain' && (
                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800">
                    <label className="text-xs font-medium text-neutral-800 dark:text-neutral-200 block mb-1.5">
                      Border / Padding Color
                    </label>
                    <div className="flex items-center gap-2">
                      {[
                        { color: '#ffffff', label: 'White' },
                        { color: '#000000', label: 'Black' },
                        { color: '#f3f4f6', label: 'Light Gray' },
                        { color: '#171717', label: 'Dark Gray' },
                      ].map((c) => (
                        <button
                          key={c.color}
                          type="button"
                          onClick={() => {
                            setBackgroundColor(c.color);
                            reprocess(selectedPreset, fitMode, c.color, format, quality);
                          }}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs transition-all cursor-pointer ${
                            backgroundColor === c.color
                              ? 'border-neutral-950 dark:border-white bg-neutral-100 dark:bg-neutral-800 font-semibold text-neutral-950 dark:text-white'
                              : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-neutral-300 dark:border-neutral-600"
                            style={{ backgroundColor: c.color }}
                          />
                          <span>{c.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Format and Quality */}
                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-mono text-neutral-600 dark:text-neutral-300 block mb-1">Format</label>
                    <select
                      value={format}
                      onChange={(e) => {
                        const fmt = e.target.value as SupportedFormat;
                        setFormat(fmt);
                        reprocess(selectedPreset, fitMode, backgroundColor, fmt, quality);
                      }}
                      className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 px-2.5 py-1.5 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-hidden cursor-pointer bg-white dark:bg-neutral-800"
                    >
                      <option value="image/jpeg">JPG (Recommended)</option>
                      <option value="image/png">PNG</option>
                      <option value="image/webp">WebP</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-mono text-neutral-600 dark:text-neutral-300 mb-1">
                      <span>Quality</span>
                      <span>{Math.round(quality * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.6"
                      max="1.0"
                      step="0.02"
                      value={quality}
                      onChange={(e) => {
                        const q = parseFloat(e.target.value);
                        setQuality(q);
                        reprocess(selectedPreset, fitMode, backgroundColor, format, q);
                      }}
                      className="w-full accent-[#0071e3] cursor-pointer mt-1"
                    />
                    <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400 font-mono mt-1">
                      <span>Low</span>
                      <span>High</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Instagram Preview Canvas */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-900/50 p-4 flex flex-col items-center">
                <div className="w-full flex items-center justify-between text-xs mb-3 font-mono">
                  <span className="text-neutral-500 dark:text-neutral-400">
                    Preset: <strong className="text-neutral-900 dark:text-white">{selectedPreset.name}</strong> ({selectedPreset.width}×{selectedPreset.height})
                  </span>
                  <span className="text-neutral-700 dark:text-neutral-300">
                    {result ? formatBytes(result.size) : '---'}
                  </span>
                </div>

                {/* Mockup Frame Container */}
                <div className="relative max-w-sm w-full bg-neutral-900 p-2 rounded-2xl shadow-md">
                  <div className="overflow-hidden rounded-xl bg-black flex items-center justify-center">
                    {result ? (
                      <img
                        src={result.url}
                        alt="Instagram preview"
                        className="max-h-[380px] w-auto object-contain"
                      />
                    ) : (
                      <div className="py-20 text-xs text-neutral-400 font-mono">
                        Processing layout...
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 text-center text-[11px] text-neutral-500 dark:text-neutral-400">
                  Export resolution: <strong className="text-neutral-900 dark:text-white">{selectedPreset.width} × {selectedPreset.height} px</strong>. Matches Instagram's recommended uncompressed specifications.
                </div>
              </div>

              {/* Download Bar */}
              <div className="mt-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div>
                  <div className="text-xs font-semibold text-neutral-950 dark:text-white">
                    Ready for Instagram Upload
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                    {result ? `${selectedPreset.aspectLabel} • ${formatBytes(result.size)} • ${selectedPreset.width}x${selectedPreset.height}` : 'Processing...'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!result || isProcessing}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0071e3] hover:bg-[#0077ed] px-7 py-3 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Instagram Image</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
