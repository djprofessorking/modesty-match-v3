import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Info,
  Sliders,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatBytes, type WorkspaceStatus } from '../types/c3';

interface RefinerPaneProps {
  status: WorkspaceStatus;
  busyAction: string | null;
  onApplyAction: (
    action:
      | 'lockTouchAndViewport'
      | 'crispPixelRendering'
      | 'smoothRendering'
      | 'toggleSafeArea'
      | 'syncOfflineManifest'
      | 'enableDomRuntime'
      | 'enableWorkerRuntime'
  ) => Promise<void>;
  onUpdateMetadata: (metadata: {
    title: string;
    shortName: string;
    display: string;
    orientation: string;
    backgroundColor: string;
    themeColor: string;
    viewportWidth?: number;
    viewportHeight?: number;
  }) => Promise<void>;
  onSelectFile: (path: string) => void;
}

export function RefinerPane({
  status,
  busyAction,
  onApplyAction,
  onUpdateMetadata,
  onSelectFile,
}: RefinerPaneProps) {
  const summary = status.summary;
  const manifest = summary?.manifestConfig;
  const c3Data = summary?.c3Data;

  const [title, setTitle] = useState(summary?.gameTitle || '');
  const [shortName, setShortName] = useState(manifest?.shortName || summary?.gameTitle || '');
  const [display, setDisplay] = useState(manifest?.display || 'fullscreen');
  const [orientation, setOrientation] = useState(manifest?.orientation || 'any');
  const [backgroundColor, setBackgroundColor] = useState(manifest?.backgroundColor || '#000000');
  const [themeColor, setThemeColor] = useState(manifest?.themeColor || '#000000');
  const [vpWidth, setVpWidth] = useState(c3Data?.viewportWidth ? String(c3Data.viewportWidth) : '');
  const [vpHeight, setVpHeight] = useState(c3Data?.viewportHeight ? String(c3Data.viewportHeight) : '');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setTitle(summary?.gameTitle || '');
    setShortName(manifest?.shortName || summary?.gameTitle || '');
    setDisplay(manifest?.display || 'fullscreen');
    setOrientation(manifest?.orientation || 'any');
    setBackgroundColor(manifest?.backgroundColor || '#000000');
    setThemeColor(manifest?.themeColor || '#000000');
    setVpWidth(c3Data?.viewportWidth ? String(c3Data.viewportWidth) : '');
    setVpHeight(c3Data?.viewportHeight ? String(c3Data.viewportHeight) : '');
  }, [
    summary?.gameTitle,
    manifest?.shortName,
    manifest?.display,
    manifest?.orientation,
    manifest?.backgroundColor,
    manifest?.themeColor,
    c3Data?.viewportWidth,
    c3Data?.viewportHeight,
  ]);

  if (!summary) return null;

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(null);
    const parsedW = vpWidth ? Number(vpWidth) : undefined;
    const parsedH = vpHeight ? Number(vpHeight) : undefined;
    await onUpdateMetadata({
      title,
      shortName,
      display,
      orientation,
      backgroundColor,
      themeColor,
      viewportWidth: parsedW && !Number.isNaN(parsedW) ? parsedW : undefined,
      viewportHeight: parsedH && !Number.isNaN(parsedH) ? parsedH : undefined,
    });
    setSavedNotice('Metadata and manifest files updated.');
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const renderActionLabel = (actionId?: string): string => {
    switch (actionId) {
      case 'lockTouchAndViewport':
        return 'Apply Touch & Viewport Lock';
      case 'crispPixelRendering':
        return 'Enable Crisp Pixels';
      case 'smoothRendering':
        return 'Switch to Smooth Scaling';
      case 'syncOfflineManifest':
        return 'Sync offline.json';
      case 'enableDomRuntime':
        return 'Bake DOM Mode';
      case 'enableWorkerRuntime':
        return 'Restore Worker Mode';
      default:
        return 'Apply';
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-6 space-y-6">
      {/* Section 1: Automated Build Audit & One-Click Refinements */}
      <section className="border border-[#1E2634] bg-[#111620] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2634] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#F0F6FC]">Build Audit &amp; One-Click Refinements</h2>
            <p className="text-xs text-[#8B949E] mt-0.5">
              Automated checks across <span className="font-mono text-[#C9D1D9]">index.html</span>,{' '}
              <span className="font-mono text-[#C9D1D9]">style.css</span>,{' '}
              <span className="font-mono text-[#C9D1D9]">appmanifest.json</span>, and{' '}
              <span className="font-mono text-[#C9D1D9]">offline.json</span>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => onApplyAction('toggleSafeArea')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#253042] bg-[#161D2A] hover:bg-[#1E2738] disabled:opacity-50 text-xs font-medium text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#8B949E]" />
              <span>{summary.styleConfig.safeAreaEnabled ? 'Disable Safe-Area Padding' : 'Enable Safe-Area Padding'}</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#1E2634]">
          {status.audit.map((check) => {
            const isWarn = check.status === 'warn';
            const isPass = check.status === 'pass';
            return (
              <div
                key={check.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {isPass ? (
                    <CheckCircle2 className="w-4 h-4 text-[#22C55E] mt-0.5 shrink-0" />
                  ) : isWarn ? (
                    <AlertTriangle className="w-4 h-4 text-[#F59E0B] mt-0.5 shrink-0" />
                  ) : (
                    <Info className="w-4 h-4 text-[#60A5FA] mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-[#E6EDF3]">
                      <span>{check.label}</span>
                      <span aria-hidden="true" className="text-[#484F58]">·</span>
                      <span
                        className={`text-xs font-medium ${
                          isPass ? 'text-[#4ADE80]' : isWarn ? 'text-[#FBBF24]' : 'text-[#93C5FD]'
                        }`}
                      >
                        {isPass ? 'Pass' : isWarn ? 'Needs Polish' : 'Info'}
                      </span>
                    </div>
                    <p className="text-xs text-[#8B949E] mt-0.5">{check.detail}</p>
                  </div>
                </div>

                {check.actionId && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() =>
                      onApplyAction(
                        check.actionId as
                          | 'lockTouchAndViewport'
                          | 'crispPixelRendering'
                          | 'smoothRendering'
                          | 'syncOfflineManifest'
                          | 'enableDomRuntime'
                          | 'enableWorkerRuntime'
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                      isWarn
                        ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                        : 'border border-[#253042] bg-[#161D2A] hover:bg-[#1E2738] text-[#E6EDF3]'
                    }`}
                  >
                    {busyAction === check.actionId ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{renderActionLabel(check.actionId)}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Metadata, Manifest & Viewport Settings */}
      <section className="border border-[#1E2634] bg-[#111620] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2634] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#60A5FA]" />
            <h2 className="text-sm font-semibold text-[#F0F6FC]">Game Metadata, Manifest &amp; Canvas</h2>
          </div>
          {savedNotice && <span className="text-xs font-medium text-[#4ADE80]">{savedNotice}</span>}
        </div>

        <form onSubmit={handleSaveMeta} className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[#8B949E] block">Game Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-[#253042] bg-[#0B0E14] text-sm text-[#E6EDF3] focus:outline-none focus:border-[#3B82F6]"
              placeholder="My Construct 3 Game"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[#8B949E] block">App Short Name</span>
            <input
              type="text"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-[#253042] bg-[#0B0E14] text-sm text-[#E6EDF3] focus:outline-none focus:border-[#3B82F6]"
              placeholder="My Game"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[#8B949E] block">PWA Display Mode</span>
            <select
              value={display}
              onChange={(e) => setDisplay(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-[#253042] bg-[#0B0E14] text-sm text-[#E6EDF3] focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="fullscreen">fullscreen</option>
              <option value="standalone">standalone</option>
              <option value="minimal-ui">minimal-ui</option>
              <option value="browser">browser</option>
            </select>
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[#8B949E] block">Orientation Lock</span>
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-[#253042] bg-[#0B0E14] text-sm text-[#E6EDF3] focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="any">any</option>
              <option value="landscape">landscape</option>
              <option value="portrait">portrait</option>
              <option value="natural">natural</option>
            </select>
          </label>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#8B949E] block">Background Color</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(backgroundColor) ? backgroundColor : '#000000'}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="w-9 h-9 rounded border border-[#253042] bg-[#0B0E14] cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-[#253042] bg-[#0B0E14] font-mono text-sm text-[#E6EDF3] focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#8B949E] block">Theme Color</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(themeColor) ? themeColor : '#000000'}
                onChange={(e) => setThemeColor(e.target.value)}
                className="w-9 h-9 rounded border border-[#253042] bg-[#0B0E14] cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={themeColor}
                onChange={(e) => setThemeColor(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-[#253042] bg-[#0B0E14] font-mono text-sm text-[#E6EDF3] focus:outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>

          {c3Data && (c3Data.viewportWidth || c3Data.viewportHeight) && (
            <>
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[#8B949E] block">Viewport Width (px)</span>
                <input
                  type="number"
                  min={160}
                  max={8192}
                  value={vpWidth}
                  onChange={(e) => setVpWidth(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#253042] bg-[#0B0E14] font-mono tabular-nums text-sm text-[#E6EDF3] focus:outline-none focus:border-[#3B82F6]"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[#8B949E] block">Viewport Height (px)</span>
                <input
                  type="number"
                  min={160}
                  max={8192}
                  value={vpHeight}
                  onChange={(e) => setVpHeight(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#253042] bg-[#0B0E14] font-mono tabular-nums text-sm text-[#E6EDF3] focus:outline-none focus:border-[#3B82F6]"
                />
              </label>
            </>
          )}

          <div className="md:col-span-2 lg:col-span-3 pt-2 flex items-center justify-end">
            <button
              type="submit"
              disabled={busyAction === 'updateMetadata'}
              className="px-4 py-2 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {busyAction === 'updateMetadata' ? 'Saving Changes...' : 'Save Metadata Changes'}
            </button>
          </div>
        </form>
      </section>

      {/* Section 3: data.json Project Breakdown & Largest Assets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="border border-[#1E2634] bg-[#111620] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1E2634] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F0F6FC]">Compiled Project Structure (data.json)</h2>
            {c3Data && (
              <span className="text-xs text-[#8B949E] tabular-nums">
                {c3Data.layoutCount} layouts · {c3Data.objectCount} objects · {c3Data.eventSheetCount} sheets
              </span>
            )}
          </div>
          {c3Data ? (
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 text-[#8B949E]">
                <div>
                  <span className="block text-[#6E7681]">First Layout</span>
                  <span className="text-[#E6EDF3] font-medium">{c3Data.firstLayout || 'Default'}</span>
                </div>
                <div>
                  <span className="block text-[#6E7681]">Version / Author</span>
                  <span className="text-[#E6EDF3] font-medium">
                    {[c3Data.version, c3Data.author].filter(Boolean).join(' · ') || 'Not set'}
                  </span>
                </div>
              </div>

              {c3Data.layouts.length > 0 && (
                <div>
                  <span className="block text-[#6E7681] mb-1.5">Layouts</span>
                  <p className="text-[#C9D1D9] font-mono leading-relaxed">
                    {c3Data.layouts.join('  ·  ')}
                  </p>
                </div>
              )}

              {c3Data.eventSheets.length > 0 && (
                <div>
                  <span className="block text-[#6E7681] mb-1.5">Event Sheets</span>
                  <p className="text-[#C9D1D9] font-mono leading-relaxed">
                    {c3Data.eventSheets.join('  ·  ')}
                  </p>
                </div>
              )}

              {c3Data.objectNames.length > 0 && (
                <div>
                  <span className="block text-[#6E7681] mb-1.5">
                    Object Types ({c3Data.objectNames.length})
                  </span>
                  <p className="text-[#8B949E] font-mono leading-relaxed max-h-28 overflow-y-auto studio-scroll">
                    {c3Data.objectNames.join(', ')}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-5 text-xs text-[#8B949E]">
              No standard Construct 3 <span className="font-mono text-[#C9D1D9]">data.json</span> runtime array was detected.
            </div>
          )}
        </section>

        <section className="border border-[#1E2634] bg-[#111620] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1E2634] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F0F6FC]">Largest Assets (Excluding data.json)</h2>
            <span className="text-xs text-[#8B949E] tabular-nums">
              Total {formatBytes(summary.totalBytes)}
            </span>
          </div>
          <div className="divide-y divide-[#1E2634]">
            {summary.largestAssets.map((asset) => (
              <button
                key={asset.path}
                type="button"
                onClick={() => onSelectFile(asset.path)}
                className="w-full px-5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#161D2A] transition-colors cursor-pointer"
              >
                <span className="font-mono text-xs text-[#C9D1D9] truncate">{asset.path}</span>
                <span className="font-mono text-xs text-[#8B949E] tabular-nums shrink-0">
                  {formatBytes(asset.size)}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
