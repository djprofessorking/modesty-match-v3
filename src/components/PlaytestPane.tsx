import React, { useEffect, useRef, useState } from 'react';
import {
  RotateCw,
  Maximize2,
  Monitor,
  Smartphone,
  AlertTriangle,
  Terminal,
  Cpu,
} from 'lucide-react';

export type FramePreset = 'full' | 'landscape' | 'portrait';

interface RuntimeLogEntry {
  level: 'error' | 'warn' | 'info';
  message: string;
}

interface PlaytestPaneProps {
  hasIndexHtml: boolean;
  framePreset: FramePreset;
  onChangeFrame: (preset: FramePreset) => void;
  reloadKey: number;
  onReload: () => void;
  viewportWidth: number | null;
  viewportHeight: number | null;
}

export function PlaytestPane({
  hasIndexHtml,
  framePreset,
  onChangeFrame,
  reloadKey,
  onReload,
  viewportWidth,
  viewportHeight,
}: PlaytestPaneProps) {
  const [domCompatMode, setDomCompatMode] = useState(true);
  const [showLogs, setShowLogs] = useState(false);
  const [runtimeState, setRuntimeState] = useState<'booting' | 'active' | 'error'>('booting');
  const [canvasInfo, setCanvasInfo] = useState<string | null>(null);
  const [logs, setLogs] = useState<RuntimeLogEntry[]>([]);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setRuntimeState('booting');
    setCanvasInfo(null);
    setLogs([]);
  }, [reloadKey, domCompatMode]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return;
      const canvas = doc.querySelector('canvas');
      if (canvas && canvas.width > 0 && canvas.height > 0) {
        setCanvasInfo(`${canvas.width}×${canvas.height}`);
        setRuntimeState((prev) => (prev === 'error' ? 'error' : 'active'));
      }
      const notSupported = doc.getElementById('notSupportedWrap');
      if (notSupported) {
        setRuntimeState('error');
      }
    }, 600);
    return () => window.clearInterval(timer);
  }, [reloadKey, domCompatMode]);

  const handleIframeLoad = () => {
    const win = iframeRef.current?.contentWindow as
      | (Window & {
          console: Console;
        })
      | null;
    if (!win) return;

    const pushLog = (level: RuntimeLogEntry['level'], args: unknown[]) => {
      const message = args
        .map((arg) => {
          if (arg instanceof Error) return arg.message;
          if (typeof arg === 'string') return arg;
          try {
            return JSON.stringify(arg);
          } catch {
            return String(arg);
          }
        })
        .join(' ');
      if (!message) return;
      setLogs((prev) => [...prev.slice(-39), { level, message }]);
      if (level === 'error') {
        setRuntimeState('error');
      }
    };

    try {
      const origError = win.console.error.bind(win.console);
      const origWarn = win.console.warn.bind(win.console);
      win.console.error = (...args: unknown[]) => {
        pushLog('error', args);
        origError(...args);
      };
      win.console.warn = (...args: unknown[]) => {
        pushLog('warn', args);
        origWarn(...args);
      };
      win.addEventListener('error', (ev) => {
        pushLog('error', [ev.message || 'Runtime script error']);
      });
      win.addEventListener('unhandledrejection', (ev) => {
        pushLog('error', [ev.reason instanceof Error ? ev.reason.message : String(ev.reason)]);
      });
      win.focus();
    } catch {
      // Ignore cross-origin access errors if ever triggered
    }
  };

  if (!hasIndexHtml) {
    return (
      <div className="flex-1 min-h-0 flex items-center justify-center p-8">
        <div className="max-w-md text-center space-y-3 border border-[#1E2634] bg-[#111620] rounded-lg p-6">
          <AlertTriangle className="w-6 h-6 text-[#F59E0B] mx-auto" />
          <h2 className="text-base font-semibold text-[#E6EDF3]">index.html not found at build root</h2>
          <p className="text-xs text-[#8B949E] leading-relaxed">
            This archive does not contain an <span className="font-mono text-[#C9D1D9]">index.html</span> file at its root.
            Open the Files &amp; Assets tab to inspect the uploaded structure.
          </p>
        </div>
      </div>
    );
  }

  const iframeSrc = `${domCompatMode ? '/c3-play-dom' : '/c3-play'}/index.html?v=${reloadKey}`;
  const errorCount = logs.filter((l) => l.level === 'error').length;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="h-11 shrink-0 border-b border-[#1E2634] bg-[#0F131B] px-4 flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-2.5 text-xs text-[#8B949E] whitespace-nowrap shrink-0">
          <span>
            {runtimeState === 'active'
              ? 'Canvas Active'
              : runtimeState === 'error'
                ? 'Runtime Alert'
                : 'Starting Runtime'}
          </span>
          {(canvasInfo || (viewportWidth && viewportHeight)) && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#C9D1D9]">
                {canvasInfo || `${viewportWidth} × ${viewportHeight}`}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDomCompatMode((m) => !m)}
            title="Switch between iframe-safe DOM runtime and background Web Worker runtime"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#253042] bg-[#161D2A] hover:bg-[#1E2738] text-xs font-medium text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>{domCompatMode ? 'DOM Mode' : 'Worker Mode'}</span>
          </button>

          <div className="flex items-center gap-1 p-0.5 bg-[#0B0E14] border border-[#1E2634] rounded-md">
            <button
              type="button"
              onClick={() => onChangeFrame('full')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                framePreset === 'full'
                  ? 'bg-[#1D2739] text-[#F0F6FC]'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Full Stage</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeFrame('landscape')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                framePreset === 'landscape'
                  ? 'bg-[#1D2739] text-[#F0F6FC]'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Widescreen</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeFrame('portrait')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                framePreset === 'portrait'
                  ? 'bg-[#1D2739] text-[#F0F6FC]'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Handheld</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLogs((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              errorCount > 0
                ? 'border-[#7F1D1D] bg-[#241215] text-[#FCA5A5]'
                : showLogs
                  ? 'border-[#3B82F6] bg-[#172133] text-[#F0F6FC]'
                  : 'border-[#253042] bg-[#161D2A] hover:bg-[#1E2738] text-[#E6EDF3]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="tabular-nums">Console ({logs.length})</span>
          </button>

          <button
            type="button"
            onClick={onReload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#253042] bg-[#161D2A] hover:bg-[#1E2738] text-xs font-medium text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 text-[#8B949E]" />
            <span>Reload Game</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col bg-[#080A0F] overflow-hidden">
        <div className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden">
          <div
            className={`bg-black border border-[#1E2634] rounded-md overflow-hidden transition-all duration-150 ${
              framePreset === 'full'
                ? 'w-full h-full'
                : framePreset === 'landscape'
                  ? 'w-full max-w-[960px] h-full max-h-[540px]'
                  : 'w-[400px] max-w-full h-full max-h-[710px]'
            }`}
          >
            <iframe
              ref={iframeRef}
              key={`${reloadKey}-${domCompatMode}`}
              src={iframeSrc}
              onLoad={handleIframeLoad}
              title="Construct 3 Game Preview"
              className="w-full h-full border-0 bg-black"
              allow="autoplay; fullscreen; gamepad"
            />
          </div>
        </div>

        {showLogs && (
          <div className="h-40 shrink-0 border-t border-[#1E2634] bg-[#0B0E14] flex flex-col">
            <div className="px-4 py-1.5 border-b border-[#1E2634] flex items-center justify-between text-xs text-[#8B949E]">
              <span>Runtime Console</span>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="text-xs text-[#8B949E] hover:text-[#E6EDF3] cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto studio-scroll px-4 py-2 font-mono text-[11px] space-y-1">
              {logs.length === 0 ? (
                <div className="text-[#6E7681]">No warnings or errors reported by the game runtime.</div>
              ) : (
                logs.map((entry, idx) => (
                  <div
                    key={idx}
                    className={
                      entry.level === 'error'
                        ? 'text-[#FCA5A5]'
                        : entry.level === 'warn'
                          ? 'text-[#FCD34D]'
                          : 'text-[#8B949E]'
                    }
                  >
                    [{entry.level}] {entry.message}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
