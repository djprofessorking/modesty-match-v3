import React, { useEffect, useMemo, useState } from 'react';
import {
  FileCode2,
  Image as ImageIcon,
  Volume2,
  FileText,
  Search,
  Save,
  AlertTriangle,
  Check,
} from 'lucide-react';
import {
  formatBytes,
  safeFetchJson,
  type AssetCategory,
  type FileReadResult,
  type WorkspaceFileEntry,
} from '../types/c3';

interface FilesInspectorPaneProps {
  files: WorkspaceFileEntry[];
  selectedPath: string | null;
  onSelectPath: (path: string) => void;
  onFileSaved: () => Promise<void>;
}

const LARGE_TEXT_THRESHOLD = 1_500_000; // 1.5 MB guard for huge compiled data.json

export function FilesInspectorPane({
  files,
  selectedPath,
  onSelectPath,
  onFileSaved,
}: FilesInspectorPaneProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AssetCategory>('all');
  const [loadingFile, setLoadingFile] = useState(false);
  const [fileData, setFileData] = useState<FileReadResult | null>(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);
  const [forceLargeLoad, setForceLargeLoad] = useState(false);

  const selectedEntry = useMemo(
    () => files.find((f) => f.path === selectedPath) ?? null,
    [files, selectedPath]
  );

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      if (q && !f.path.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [files, search, categoryFilter]);

  useEffect(() => {
    setForceLargeLoad(false);
    setError(null);
    setSavedFlag(false);
  }, [selectedPath]);

  useEffect(() => {
    if (!selectedEntry) {
      setFileData(null);
      setDraft('');
      return;
    }

    if (selectedEntry.editable && selectedEntry.size > LARGE_TEXT_THRESHOLD && !forceLargeLoad) {
      setFileData({
        path: selectedEntry.path,
        size: selectedEntry.size,
        editable: true,
        isBinary: false,
      });
      setDraft('');
      return;
    }

    let cancelled = false;
    setLoadingFile(true);
    setError(null);

    safeFetchJson<FileReadResult>(
      `/api/workspace/file?path=${encodeURIComponent(selectedEntry.path)}`
    )
      .then((data) => {
        if (cancelled) return;
        setFileData(data);
        setDraft(data.content ?? '');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to load file');
      })
      .finally(() => {
        if (!cancelled) setLoadingFile(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedEntry, forceLargeLoad]);

  const isDirty = Boolean(fileData && !fileData.isBinary && fileData.content !== undefined && draft !== fileData.content);

  const handleSave = async () => {
    if (!selectedEntry || !fileData?.editable) return;
    setSaving(true);
    setError(null);
    setSavedFlag(false);
    try {
      await safeFetchJson('/api/workspace/file', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: selectedEntry.path, content: draft }),
      });
      setFileData({ ...fileData, content: draft, size: new Blob([draft]).size });
      setSavedFlag(true);
      await onFileSaved();
      setTimeout(() => setSavedFlag(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save file');
    } finally {
      setSaving(false);
    }
  };

  const renderIcon = (entry: WorkspaceFileEntry) => {
    if (entry.category === 'images') return <ImageIcon className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />;
    if (entry.category === 'media') return <Volume2 className="w-3.5 h-3.5 text-[#34D399] shrink-0" />;
    if (entry.editable) return <FileCode2 className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />;
    return <FileText className="w-3.5 h-3.5 text-[#6E7681] shrink-0" />;
  };

  const isImage = selectedEntry && /\.(png|jpe?g|webp|gif|svg|ico|avif)$/i.test(selectedEntry.path);
  const isAudio = selectedEntry && /\.(webm|ogg|mp3|wav|m4a|opus)$/i.test(selectedEntry.path);

  return (
    <div className="flex-1 min-h-0 flex overflow-hidden">
      {/* Left File List */}
      <div className="w-72 shrink-0 border-r border-[#1E2634] bg-[#0F131B] flex flex-col min-h-0">
        <div className="p-3 border-b border-[#1E2634] space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6E7681] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter files..."
              className="w-full pl-8 pr-3 py-1.5 rounded-md border border-[#253042] bg-[#0B0E14] text-xs text-[#E6EDF3] placeholder:text-[#6E7681] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {(['all', 'config', 'scripts', 'images', 'media', 'fonts'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2 py-1 rounded text-[11px] font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#1D2739] text-[#F0F6FC]'
                    : 'text-[#8B949E] hover:text-[#E6EDF3]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll divide-y divide-[#161C27]">
          {filteredFiles.map((file) => {
            const active = file.path === selectedPath;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => onSelectPath(file.path)}
                className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#172133] text-[#F0F6FC]' : 'text-[#C9D1D9] hover:bg-[#141A24]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {renderIcon(file)}
                  <span className="font-mono text-xs truncate">{file.path}</span>
                </div>
                <span className="font-mono text-[11px] text-[#6E7681] tabular-nums shrink-0">
                  {formatBytes(file.size)}
                </span>
              </button>
            );
          })}
          {filteredFiles.length === 0 && (
            <div className="p-4 text-xs text-[#6E7681] text-center">No matching files.</div>
          )}
        </div>
      </div>

      {/* Right Editor / Asset Viewer */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#0B0E14]">
        {!selectedEntry ? (
          <div className="flex-1 flex items-center justify-center text-xs text-[#6E7681]">
            Select any file from the list to inspect or edit it.
          </div>
        ) : (
          <>
            <div className="h-11 shrink-0 border-b border-[#1E2634] bg-[#0F131B] px-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-xs text-[#E6EDF3] truncate">{selectedEntry.path}</span>
                <span aria-hidden="true" className="text-[#484F58]">·</span>
                <span className="font-mono text-xs text-[#8B949E] tabular-nums shrink-0">
                  {formatBytes(selectedEntry.size)}
                </span>
                {isDirty && (
                  <>
                    <span aria-hidden="true" className="text-[#484F58]">·</span>
                    <span className="text-xs font-medium text-[#FBBF24] shrink-0">Unsaved</span>
                  </>
                )}
              </div>

              {selectedEntry.editable && fileData?.content !== undefined && (
                <div className="flex items-center gap-2.5 shrink-0">
                  {savedFlag && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4ADE80]">
                      <Check className="w-3.5 h-3.5" />
                      Saved
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={saving || !isDirty}
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saving...' : 'Save File'}</span>
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className="px-4 py-2.5 bg-[#241215] border-b border-[#7F1D1D] text-xs text-[#FCA5A5]">
                {error}
              </div>
            )}

            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {loadingFile ? (
                <div className="flex-1 flex items-center justify-center text-xs text-[#8B949E]">
                  Loading file...
                </div>
              ) : selectedEntry.editable &&
                selectedEntry.size > LARGE_TEXT_THRESHOLD &&
                !forceLargeLoad ? (
                <div className="flex-1 flex items-center justify-center p-6">
                  <div className="max-w-md border border-[#1E2634] bg-[#111620] rounded-lg p-6 text-center space-y-3">
                    <AlertTriangle className="w-5 h-5 text-[#F59E0B] mx-auto" />
                    <h3 className="text-sm font-semibold text-[#E6EDF3]">
                      Large Compiled File ({formatBytes(selectedEntry.size)})
                    </h3>
                    <p className="text-xs text-[#8B949E] leading-relaxed">
                      <span className="font-mono text-[#C9D1D9]">{selectedEntry.path}</span> is over 1.5 MB.
                      Use the Refine &amp; Audit tab for safe metadata edits, or load the raw text below.
                    </p>
                    <button
                      type="button"
                      onClick={() => setForceLargeLoad(true)}
                      className="px-3.5 py-2 rounded-md border border-[#253042] bg-[#161D2A] hover:bg-[#1E2738] text-xs font-medium text-[#E6EDF3] transition-colors cursor-pointer"
                    >
                      Load Raw File in Editor
                    </button>
                  </div>
                </div>
              ) : isImage ? (
                <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-6 overflow-auto studio-scroll">
                  <div className="p-4 border border-[#1E2634] bg-[#111620] rounded-lg">
                    <img
                      src={`/c3-play/${selectedEntry.path.split('/').map(encodeURIComponent).join('/')}`}
                      alt={selectedEntry.path}
                      referrerPolicy="no-referrer"
                      className="max-w-full max-h-[60vh] object-contain"
                    />
                  </div>
                </div>
              ) : isAudio ? (
                <div className="flex-1 flex items-center justify-center p-6">
                  <div className="w-full max-w-md border border-[#1E2634] bg-[#111620] rounded-lg p-6 space-y-3">
                    <p className="text-xs font-mono text-[#C9D1D9] truncate">{selectedEntry.path}</p>
                    <audio
                      controls
                      src={`/c3-play/${selectedEntry.path.split('/').map(encodeURIComponent).join('/')}`}
                      className="w-full"
                    />
                  </div>
                </div>
              ) : fileData?.isBinary ? (
                <div className="flex-1 flex items-center justify-center p-6 text-xs text-[#8B949E]">
                  Binary asset ({formatBytes(selectedEntry.size)}). Ready for bundling in export.
                </div>
              ) : (
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  spellCheck={false}
                  className="flex-1 w-full h-full p-4 bg-[#0B0E14] text-[#E6EDF3] font-mono text-xs leading-relaxed resize-none focus:outline-none studio-scroll"
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
