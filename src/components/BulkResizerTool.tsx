import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  Trash2,
  Archive,
  CheckCircle2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import {
  formatBytes,
  downloadBlob,
  createBatchZip,
  processBatchItem,
  loadImage,
  replaceExtension,
  getExtensionForFormat,
  revokeUrlSafe,
  type BatchItem,
  type SupportedFormat
} from '../lib/image-processing';

export const BulkResizerTool: React.FC = () => {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [width, setWidth] = useState<number>(1200);
  const [height, setHeight] = useState<number>(800);
  const [maintainAspectRatio, setMaintainAspectRatio] = useState<boolean>(true);
  const [format, setFormat] = useState<SupportedFormat>('image/jpeg');
  const [quality, setQuality] = useState<number>(0.85);

  const [isProcessingAll, setIsProcessingAll] = useState<boolean>(false);
  const [isCreatingZip, setIsCreatingZip] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragCounter = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      items.forEach((item) => {
        if (item.thumbnail) revokeUrlSafe(item.thumbnail);
        if (item.resultUrl) revokeUrlSafe(item.resultUrl);
      });
    };
  }, [items]);

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;

    const newItems: BatchItem[] = [];

    for (const file of files) {
      try {
        const { info } = await loadImage(file);
        newItems.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          file,
          name: file.name,
          originalSize: file.size,
          originalWidth: info.width,
          originalHeight: info.height,
          thumbnail: info.dataUrl,
          status: 'idle',
        });
      } catch {
        // Skip unreadable files
      }
    }

    setItems((prev) => [...prev, ...newItems]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.thumbnail) revokeUrlSafe(target.thumbnail);
      if (target?.resultUrl) revokeUrlSafe(target.resultUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach((item) => {
      if (item.thumbnail) revokeUrlSafe(item.thumbnail);
      if (item.resultUrl) revokeUrlSafe(item.resultUrl);
    });
    setItems([]);
  };

  const processAll = async () => {
    if (items.length === 0 || isProcessingAll) return;
    setIsProcessingAll(true);

    const updated = [...items];

    for (let i = 0; i < updated.length; i++) {
      // Mark processing
      updated[i] = { ...updated[i], status: 'processing', progress: 10 };
      setItems([...updated]);

      const processed = await processBatchItem(
        updated[i],
        {
          width,
          height,
          maintainAspectRatio,
          format,
          quality,
        },
        (prog) => {
          updated[i].progress = prog;
          setItems([...updated]);
        }
      );

      updated[i] = processed;
      setItems([...updated]);
    }

    setIsProcessingAll(false);
  };

  const handleDownloadSingle = (item: BatchItem) => {
    if (!item.resultBlob) return;
    const ext = getExtensionForFormat(format);
    const filename = replaceExtension(item.name, ext);
    downloadBlob(item.resultBlob, filename);
  };

  const handleDownloadAllZip = async () => {
    const completed = items.filter((item) => item.status === 'done' && item.resultBlob);
    if (completed.length === 0) return;

    try {
      setIsCreatingZip(true);
      const zipBlob = await createBatchZip(completed, format);
      downloadBlob(zipBlob, `resized-images-batch-${Date.now()}.zip`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create ZIP');
    } finally {
      setIsCreatingZip(false);
    }
  };

  const totalOriginalSize = items.reduce((acc, curr) => acc + curr.originalSize, 0);
  const completedItems = items.filter((i) => i.status === 'done');
  const totalProcessedSize = completedItems.reduce((acc, curr) => acc + (curr.resultSize || 0), 0);

  return (
    <div id="bulk-tool" className="w-full max-w-6xl mx-auto my-6">
      <div className="rounded-2xl border border-neutral-200/90 dark:border-[#2c2c2e] bg-white dark:bg-[#161618] p-5 sm:p-8 shadow-xs transition-colors">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-100 dark:border-neutral-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-neutral-100 dark:bg-neutral-800 px-2.5 py-0.5 text-xs font-mono font-medium text-neutral-800 dark:text-neutral-200">
                Batch Processing
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-950 dark:text-neutral-100 mt-1">
              Bulk Image Resizer
            </h2>
          </div>

          {items.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearAll}
                className="rounded-lg border border-neutral-200 dark:border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 transition-colors cursor-pointer"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={processAll}
                disabled={isProcessingAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0071e3] hover:bg-[#0077ed] px-4 py-2 text-xs font-medium text-white disabled:opacity-50 transition-colors cursor-pointer shadow-xs active:scale-95"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isProcessingAll ? 'animate-spin' : ''}`} />
                <span>{isProcessingAll ? 'Processing Batch...' : 'Process All Images'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Global Batch Settings Bar */}
        <div className="mt-6 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-900 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-300 font-mono mb-3">
            Common Settings for All Images
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <span className="text-[11px] font-mono text-neutral-600 dark:text-neutral-300 block mb-1">Target Width (px)</span>
              <input
                type="number"
                min="10"
                max="8000"
                value={width}
                onChange={(e) => setWidth(parseInt(e.target.value) || 100)}
                className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-1.5 text-xs font-mono text-neutral-900 dark:text-neutral-100 focus:border-[#0071e3] focus:outline-hidden"
              />
            </div>

            <div>
              <span className="text-[11px] font-mono text-neutral-600 dark:text-neutral-300 block mb-1">Target Height (px)</span>
              <input
                type="number"
                min="10"
                max="8000"
                value={height}
                onChange={(e) => setHeight(parseInt(e.target.value) || 100)}
                className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-1.5 text-xs font-mono text-neutral-900 dark:text-neutral-100 focus:border-[#0071e3] focus:outline-hidden"
              />
            </div>

            <div>
              <span className="text-[11px] font-mono text-neutral-600 dark:text-neutral-300 block mb-1">Output Format</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as SupportedFormat)}
                className="w-full rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-1.5 text-xs text-neutral-900 dark:text-neutral-100 focus:border-[#0071e3] focus:outline-hidden cursor-pointer"
              >
                <option value="image/jpeg">JPG / JPEG</option>
                <option value="image/webp">WebP</option>
                <option value="image/png">PNG</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono text-neutral-600 dark:text-neutral-300 mb-1">
                <span>Quality</span>
                <span>{Math.round(quality * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="1.0"
                step="0.05"
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                className="w-full accent-[#0071e3] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400 font-mono mt-1">
                <span>Low</span>
                <span>High</span>
              </div>
              <label className="flex items-center gap-2 cursor-pointer mt-2">
                <input
                  type="checkbox"
                  checked={maintainAspectRatio}
                  onChange={(e) => setMaintainAspectRatio(e.target.checked)}
                  className="rounded-sm border-neutral-300 dark:border-neutral-700 text-[#0071e3] focus:ring-[#0071e3] cursor-pointer"
                />
                <span className="text-[11px] text-neutral-700 dark:text-neutral-300 select-none">Lock Aspect Ratio</span>
              </label>
            </div>
          </div>
        </div>

        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            dragCounter.current++;
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            dragCounter.current--;
            if (dragCounter.current === 0) setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            dragCounter.current = 0;
            if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`mt-6 flex min-h-[220px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
            isDragging
              ? 'border-[#0071e3] bg-blue-50/50 dark:bg-blue-950/20 scale-[0.99]'
              : 'border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-600 bg-neutral-50/40 dark:bg-neutral-900/60 hover:bg-neutral-50 dark:hover:bg-neutral-900'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) handleFiles(e.target.files);
            }}
          />
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 mb-3 shadow-2xs">
            <Upload className="h-5 w-5 stroke-[1.75]" />
          </div>
          <h3 className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-white">
            Click to upload multiple images or drag & drop files here
          </h3>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Upload up to 50 photos at once. Processed entirely in memory.
          </p>
        </div>

        {/* Batch Queue & Grid */}
        {items.length > 0 && (
          <div className="mt-8 space-y-4">
            {/* Batch Status Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-4">
              <div className="text-xs text-neutral-700 dark:text-neutral-300">
                <span className="font-semibold text-neutral-950 dark:text-white">{items.length} images queued</span>
                <span className="mx-2 text-neutral-300 dark:text-neutral-600">•</span>
                <span>Original: {formatBytes(totalOriginalSize)}</span>
                {completedItems.length > 0 && (
                  <>
                    <span className="mx-2 text-neutral-300 dark:text-neutral-600">•</span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      Processed ({completedItems.length}): {formatBytes(totalProcessedSize)}
                    </span>
                  </>
                )}
              </div>

              {completedItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadAllZip}
                  disabled={isCreatingZip}
                  className="inline-flex items-center gap-2 rounded-full bg-neutral-950 dark:bg-white px-5 py-2 text-xs font-semibold text-white dark:text-neutral-950 shadow-xs hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Archive className="h-4 w-4" />
                  <span>{isCreatingZip ? 'Building ZIP Archive...' : `Download All (${completedItems.length}) as ZIP`}</span>
                </button>
              )}
            </div>

            {/* Individual Item Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-3 text-xs shadow-2xs transition-all"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={item.thumbnail}
                      alt={item.name}
                      className="h-16 w-16 rounded-md object-cover border border-neutral-200 dark:border-neutral-700 shrink-0 bg-neutral-100 dark:bg-neutral-800"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-neutral-900 dark:text-white truncate" title={item.name}>
                        {item.name}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono mt-0.5">
                        {item.originalWidth}×{item.originalHeight}px • {formatBytes(item.originalSize)}
                      </div>
                      <div className="mt-2 flex items-center gap-1.5">
                        {item.status === 'idle' && (
                          <span className="inline-block rounded-md bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 text-[10px] font-mono text-neutral-600 dark:text-neutral-300">
                            Ready
                          </span>
                        )}
                        {item.status === 'processing' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 text-[10px] font-mono text-blue-700 dark:text-blue-300">
                            <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                            Processing
                          </span>
                        )}
                        {item.status === 'done' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[10px] font-mono text-emerald-700 dark:text-emerald-300 font-medium">
                            <CheckCircle2 className="h-3 w-3" />
                            {item.resultSize ? formatBytes(item.resultSize) : 'Done'}
                          </span>
                        )}
                        {item.status === 'error' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-red-50 dark:bg-red-950/50 px-2 py-0.5 text-[10px] font-mono text-red-700 dark:text-red-300">
                            <AlertCircle className="h-3 w-3" />
                            Failed
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-neutral-400 dark:text-neutral-500 hover:text-red-600 dark:hover:text-red-400 p-1 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                      title="Remove from batch"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.status === 'done' && (
                    <div className="mt-3 pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-[11px] font-mono">
                      <span className="text-neutral-500 dark:text-neutral-400">
                        {item.resultWidth}×{item.resultHeight}px
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(item)}
                        className="inline-flex items-center gap-1 text-neutral-900 dark:text-white font-medium hover:underline cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        Download
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
