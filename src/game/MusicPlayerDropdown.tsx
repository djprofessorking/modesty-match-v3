import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Music,
  Pause,
  Play,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioManager, type MusicPlayerSnapshot } from './audio';
import type { LevelMusicSlot } from './creatorConfigStore';
import {
  loadPlaylistTitles,
  resolvePlaylistTracks,
  type PlaylistTrackItem,
} from './musicLibrary';

interface MusicPlayerDropdownProps {
  levelMusicSlots: Record<number, LevelMusicSlot>;
  align?: 'left' | 'right';
  compact?: boolean;
}

export const MusicPlayerDropdown: React.FC<MusicPlayerDropdownProps> = ({
  levelMusicSlots,
  align = 'right',
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [snap, setSnap] = useState<MusicPlayerSnapshot>(() =>
    audioManager.getMusicSnapshot()
  );
  const [customTitles, setCustomTitles] = useState<Record<number, string>>(() =>
    loadPlaylistTitles()
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return audioManager.subscribeMusicState(setSnap);
  }, []);

  // Re-sync renamed titles whenever the dropdown opens
  useEffect(() => {
    if (open) {
      setCustomTitles(loadPlaylistTitles());
    }
  }, [open]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const tracks = useMemo(
    () => resolvePlaylistTracks(levelMusicSlots, customTitles),
    [levelMusicSlots, customTitles]
  );

  const playableTracks = useMemo(
    () => tracks.filter((t) => Boolean(t.src)),
    [tracks]
  );

  const firstPlayable = playableTracks[0]
    ? {
        slot: playableTracks[0].slot,
        title: playableTracks[0].title,
        src: playableTracks[0].src as string,
      }
    : undefined;

  const handleSelectTrack = (track: PlaylistTrackItem) => {
    if (!track.src) return;
    audioManager.selectAndPlayTrack(track.slot, track.title, track.src);
  };

  const handleToggleOnOff = () => {
    audioManager.setMusicOnOff(!snap.musicEnabled, firstPlayable);
  };

  const handleTogglePlayPause = () => {
    audioManager.togglePlayPause(firstPlayable);
  };

  const handleVolumeChange = (nextPct: number) => {
    const clamped = Math.max(0, Math.min(100, nextPct));
    audioManager.setMusicVolume(clamped / 100);
  };

  const volumePct = Math.round(snap.volume * 100);

  return (
    <div ref={containerRef} className="relative z-40">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Open Music Player"
        className={`inline-flex items-center gap-1.5 rounded-full border font-black uppercase tracking-wider whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
          compact ? 'h-8 px-2.5 text-[10px]' : 'h-8 px-3 text-[10.5px]'
        } ${
          snap.isPlaying
            ? 'bg-[#0C261A] border-[#4ADE80]/75 text-[#86EFAC] shadow-[0_0_14px_rgba(74,222,128,0.3)]'
            : 'bg-[#15120E] border-[#E7BA5A]/55 text-[#FFE8B0] hover:border-[#FFD60A]'
        }`}
      >
        <Music className={`w-3.5 h-3.5 shrink-0 ${snap.isPlaying ? 'text-[#4ADE80] animate-pulse' : 'text-[#E7BA5A]'}`} />
        <span>Music Player</span>
        <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {open && (
        <div
          className={`absolute top-full mt-2 w-[278px] sm:w-[300px] rounded-2xl border-2 border-[#E7BA5A]/80 bg-gradient-to-b from-[#1B130B] via-[#120D08] to-[#08150E] shadow-[0_24px_64px_rgba(0,0,0,0.95)] overflow-hidden text-white ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          {/* Header + ON / OFF Switch */}
          <div className="px-3.5 py-2.5 border-b border-white/10 bg-black/40 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-wider text-[#FFE8B0]">
                Music Player
              </p>
              <p className="text-[10px] text-white/60 truncate">
                {snap.isPlaying
                  ? `Playing: ${snap.activeTrackTitle}`
                  : snap.activeTrackSlot
                    ? `Paused: ${snap.activeTrackTitle}`
                    : 'Muted by default · Pick a track'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleOnOff}
              className={`shrink-0 h-7 px-2.5 rounded-full border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                snap.musicEnabled
                  ? 'bg-[#00D632] border-[#FFF3B0] text-[#052E16]'
                  : 'bg-white/10 border-white/25 text-white/70 hover:text-white'
              }`}
            >
              {snap.musicEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Play / Pause & Volume Up/Down Slider */}
          <div className="px-3.5 py-2.5 border-b border-white/10 space-y-2.5 bg-black/20">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!firstPlayable && !snap.activeTrackSlot}
                onClick={handleTogglePlayPause}
                className="flex-1 h-9 rounded-xl bg-gradient-to-r from-[#F5C56B] to-[#C88A16] text-[#1A0D02] text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] disabled:opacity-45"
              >
                {snap.isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="inline-flex items-center gap-1 text-white/80">
                  {volumePct === 0 ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#F87171]" />
                  ) : volumePct < 50 ? (
                    <Volume1 className="w-3.5 h-3.5 text-[#FFE8B0]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#4ADE80]" />
                  )}
                  <span>Volume</span>
                </span>
                <span className="text-[#FFE8B0] tabular-nums">{volumePct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={volumePct}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Music player volume"
                className="w-full h-1.5 accent-[#00D632] cursor-pointer"
              />
            </div>
          </div>

          {/* 12-Track Playlist List */}
          <div className="max-h-56 overflow-y-auto studio-scroll p-2 space-y-1">
            {tracks.map((track) => {
              const isSelected = snap.activeTrackSlot === track.slot;
              const isPlayingThis = isSelected && snap.isPlaying;
              const disabled = !track.src;

              return (
                <button
                  key={`playlist-slot-${track.slot}`}
                  type="button"
                  disabled={disabled}
                  onClick={() => handleSelectTrack(track)}
                  className={`w-full px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${
                    disabled
                      ? 'bg-white/[0.02] border-white/5 text-white/30 cursor-not-allowed'
                      : isSelected
                        ? 'bg-[#0C261A] border-[#4ADE80]/70 text-[#86EFAC] cursor-pointer'
                        : 'bg-white/[0.04] hover:bg-white/10 border-white/10 text-white cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 text-[10px] font-mono text-white/50 shrink-0 tabular-nums">
                      {String(track.slot).padStart(2, '0')}
                    </span>
                    <span className="text-[11.5px] font-bold truncate">{track.title}</span>
                  </div>
                  <span className="shrink-0 text-[9px] font-black uppercase tracking-wider">
                    {disabled ? (
                      'Empty'
                    ) : isPlayingThis ? (
                      <Pause className="w-3.5 h-3.5 text-[#4ADE80] fill-current" />
                    ) : (
                      <Play className="w-3 h-3 text-[#E7BA5A] fill-current" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
