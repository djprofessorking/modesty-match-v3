import React, { useRef, useState } from 'react';
import { FolderOpen, Upload, Archive, AlertCircle } from 'lucide-react';

interface DropZoneEmptyProps {
  uploading: boolean;
  uploadLabel: string | null;
  error: string | null;
  onUploadZip: (file: File) => void;
  onUploadFolder: (files: FileList) => void;
}

export function DropZoneEmpty({
  uploading,
  uploadLabel,
  error,
  onUploadZip,
  onUploadFolder,
}: DropZoneEmptyProps) {
  const [dragOver, setDragOver] = useState(false);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (uploading) return;
    const dropped = e.dataTransfer.files;
    if (!dropped || dropped.length === 0) return;

    const first = dropped[0];
    if (dropped.length === 1 && first.name.toLowerCase().endsWith('.zip')) {
      onUploadZip(first);
    } else if (dropped.length > 1) {
      onUploadFolder(dropped);
    } else {
      onUploadZip(first);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex items-center justify-center p-6 overflow-y-auto studio-scroll">
      <div className="w-full max-w-3xl space-y-6">
        <div className="space-y-2">
          <h1
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F0F6FC]"
            style={{ textWrap: 'balance' }}
          >
            Load your Construct 3 HTML5 build
          </h1>
          <p className="text-sm text-[#8B949E] max-w-2xl leading-relaxed">
            Drop your exported <span className="font-mono text-[#C9D1D9]">.zip</span> archive or select the entire
            uncompressed build folder containing <span className="font-mono text-[#C9D1D9]">index.html</span>,{' '}
            <span className="font-mono text-[#C9D1D9]">data.json</span>, and{' '}
            <span className="font-mono text-[#C9D1D9]">scripts/</span>.
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`rounded-lg border transition-colors p-8 flex flex-col items-center text-center ${
            dragOver
              ? 'border-[#3B82F6] bg-[#131C2E]'
              : 'border-[#1E2634] bg-[#111620] hover:border-[#2C374B]'
          }`}
        >
          <div className="w-11 h-11 rounded-md border border-[#253042] bg-[#161D2A] flex items-center justify-center mb-4 text-[#60A5FA]">
            <Archive className="w-5 h-5" />
          </div>

          <p className="text-base font-medium text-[#E6EDF3]">
            {uploading
              ? uploadLabel || 'Unpacking Construct 3 build...'
              : 'Drag and drop your exported .zip file here'}
          </p>
          <p className="text-xs text-[#8B949E] mt-1.5 mb-6">
            Up to 500 MB · Automatically strips wrapper folders and validates paths
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={uploading}
              onClick={() => zipInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Choose .zip Archive</span>
            </button>

            <button
              type="button"
              disabled={uploading}
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#2A3548] bg-[#161D2A] hover:bg-[#1C2536] disabled:opacity-50 text-sm font-medium text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4 text-[#8B949E]" />
              <span>Select Export Folder</span>
            </button>
          </div>

          <input
            ref={zipInputRef}
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadZip(file);
              e.target.value = '';
            }}
          />

          <input
            ref={folderInputRef}
            type="file"
            multiple
            webkitdirectory=""
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadFolder(e.target.files);
              }
              e.target.value = '';
            }}
          />
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-md border border-[#7F1D1D] bg-[#241215] px-4 py-3 text-sm text-[#FCA5A5]">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#F87171]" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-[#1E2634]">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#E6EDF3]">01. Live Playtest</h2>
            <p className="text-xs text-[#8B949E] leading-relaxed">
              Run your uploaded Construct 3 export directly in the studio viewport across full, landscape, or portrait framing.
            </p>
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#E6EDF3]">02. Shell &amp; Mobile Polish</h2>
            <p className="text-xs text-[#8B949E] leading-relaxed">
              Apply touch-action locks, overscroll prevention, pixel-art canvas scaling, manifest metadata, and offline cache sync.
            </p>
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#E6EDF3]">03. Inspect &amp; Re-Export</h2>
            <p className="text-xs text-[#8B949E] leading-relaxed">
              Edit <span className="font-mono text-[#C9D1D9]">index.html</span>, <span className="font-mono text-[#C9D1D9]">style.css</span>, scripts, or <span className="font-mono text-[#C9D1D9]">data.json</span>, inspect assets, and download a clean <span className="font-mono text-[#C9D1D9]">.zip</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
