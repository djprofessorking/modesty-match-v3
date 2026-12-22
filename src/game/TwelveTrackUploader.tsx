import React, { useMemo, useRef, useState } from 'react';
import { Music, Pause, Play, RotateCcw, Upload } from 'lucide-react';
import { audioManager } from './audio';
import {
  measureAudioDuration,
  restoreLevelDefaultMusic,
  saveLevelCustomMusic,
  type LevelMusicSlot,
} from './creatorConfigStore';
import {
  getTrackStorageKey,
  loadPlaylistTitles,
  resolvePlaylistTracks,
  savePlaylistTitles,
} from './musicLibrary';

interface TwelveTrackUploaderProps {
  levelMusicSlots: Record<number, LevelMusicSlot>;
  onUpdateLevelMusic: (level: number, next: LevelMusicSlot) => void;
}

export const TwelveTrackUploader: React.FC<TwelveTrackUploaderProps> = ({
  levelMusicSlots,
  onUpdateLevelMusic,
}) => {
  const [titles, setTitles] = useState<Record<number, string>>(() => loadPlaylistTitles());
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const [previewSlot, setPreviewSlot] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const tracks = useMemo(
    () => resolvePlaylistTracks(levelMusicSlots, titles),
    [levelMusicSlots, titles]
  );

  const handleRename = (slot: number, value: string) => {
    setTitles((prev) => {
      const next = { ...prev, [slot]: value };
      savePlaylistTitles(next);
      return next;
    });
  };

  const handleUploadFile = async (slot: number, file: File) => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|webm|m4a|ogg)$/i.test(file.name)) {
      setErrorMsg(`Track ${slot}: please select an MP3, WAV, M4A, or WebM file.`);
      return;
    }
    setBusySlot(slot);
    try {
      const storageKey = getTrackStorageKey(slot);
      const durationSec = await measureAudioDuration(file);
      const saved = await saveLevelCustomMusic(storageKey, file, file.name, durationSec);
      onUpdateLevelMusic(storageKey, saved);
      if (!titles[slot]) {
        handleRename(slot, file.name.replace(/\.[^.]+$/, ''));
      }
      setStatusMsg(`Track ${slot} uploaded ("${file.name}").`);
    } catch {
      setErrorMsg(`Track ${slot}: could not save audio file.`);
    } finally {
      setBusySlot(null);
    }
  };

  const handleResetSlot = async (slot: number) => {
    setBusySlot(slot);
    setErrorMsg(null);
    setStatusMsg(null);
    if (previewSlot === slot) {
      audioManager.stopMusicPreview();
      setPreviewSlot(null);
    }
    try {
      const storageKey = getTrackStorageKey(slot);
      const cleared = await restoreLevelDefaultMusic(storageKey);
      onUpdateLevelMusic(storageKey, cleared);
      setStatusMsg(`Track ${slot} reset.`);
    } catch {
      setErrorMsg(`Could not reset Track ${slot}.`);
    } finally {
      setBusySlot(null);
    }
  };

  const handleTogglePreview = (slot: number, src: string | null) => {
    if (!src) return;
    if (previewSlot === slot) {
      audioManager.stopMusicPreview();
      setPreviewSlot(null);
      return;
    }
    setPreviewSlot(slot);
    audioManager.previewAudioSrc(src, () => {
      setPreviewSlot(null);
    });
  };

  return (
    <div className="rounded-2xl bg-black/55 border border-[#E7BA5A]/45 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#FFE8B0]">
          <Music className="w-4 h-4 text-[#4ADE80]" />
          <span>Player Music Library (12 Tracks)</span>
        </div>
        <span className="text-[9px] font-bold uppercase tracking-wider text-[#86EFAC]">
          Muted By Default
        </span>
      </div>

      <p className="text-[10px] text-white/70 leading-snug">
        Upload and rename up to 12 MP3/WAV tracks for the player&apos;s Music Player dropdown. Nothing auto-plays until he taps Play.
      </p>

      {statusMsg && (
        <p className="text-[10px] font-bold text-[#86EFAC] bg-[#059669]/20 border border-[#4ADE80]/40 rounded-lg px-2 py-1">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p className="text-[10px] font-bold text-[#FCA5A5] bg-[#DC2626]/20 border border-[#F87171]/40 rounded-lg px-2 py-1">
          {errorMsg}
        </p>
      )}

      <div className="space-y-2 max-h-[340px] overflow-y-auto studio-scroll pr-1">
        {tracks.map((track) => {
          const isBusy = busySlot === track.slot;
          const isPreviewing = previewSlot === track.slot;

          return (
            <div
              key={`admin-track-${track.slot}`}
              className="rounded-xl bg-[#140F0A] border border-white/15 p-2.5 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="px-1.5 py-0.5 rounded bg-[#E7BA5A]/20 border border-[#E7BA5A]/45 text-[9.5px] font-black text-[#FFE8B0] tabular-nums shrink-0">
                  Track {track.slot}
                </span>
                <input
                  type="text"
                  value={titles[track.slot] ?? (track.isBuiltIn || track.isUploaded ? track.title : '')}
                  onChange={(e) => handleRename(track.slot, e.target.value)}
                  placeholder={`Rename Track ${track.slot}...`}
                  className="flex-1 min-w-0 h-7 px-2 rounded-lg bg-black/60 border border-white/20 text-[11px] text-white placeholder:text-white/40 focus:outline-none focus:border-[#FFD60A]"
                />
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[9.5px] text-white/55 truncate max-w-[140px]">
                  {track.isUploaded
                    ? track.fileName || 'Custom upload'
                    : track.isBuiltIn
                      ? 'Built-in starter track'
                      : 'Empty slot'}
                </span>

                <div className="flex items-center gap-1.5">
                  <input
                    ref={(el) => {
                      fileRefs.current[track.slot] = el;
                    }}
                    type="file"
                    accept="audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/webm,audio/mp4,audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleUploadFile(track.slot, file);
                      e.target.value = '';
                    }}
                  />

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => fileRefs.current[track.slot]?.click()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E7BA5A] text-[#1A0D02] text-[9.5px] font-black cursor-pointer active:scale-95 disabled:opacity-50"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{isBusy ? 'Saving...' : 'Upload'}</span>
                  </button>

                  {track.src && (
                    <button
                      type="button"
                      onClick={() => handleTogglePreview(track.slot, track.src)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-white text-[9.5px] font-bold cursor-pointer"
                    >
                      {isPreviewing ? (
                        <>
                          <Pause className="w-3 h-3 fill-current" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 fill-current" />
                          <span>Play</span>
                        </>
                      )}
                    </button>
                  )}

                  {track.isUploaded && (
                    <button
                      type="button"
                      onClick={() => void handleResetSlot(track.slot)}
                      aria-label={`Reset Track ${track.slot}`}
                      className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-white/5 border border-white/15 text-white/75 text-[9.5px] font-bold cursor-pointer hover:text-white"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
