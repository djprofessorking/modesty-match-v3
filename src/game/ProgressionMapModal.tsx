import React from 'react';
import { CheckCircle2, CreditCard, Lock, Play, Sparkles, X } from 'lucide-react';
import {
  LEVEL_DEFINITIONS,
  TOTAL_LEVELS,
  makeLevelThumbKey,
  type StoredMediaSlot,
} from './creatorConfigStore';
import { DEFAULT_WIN_PREVIEW_IMAGE, formatUsd } from './playerCardStore';

interface ProgressionMapGridProps {
  currentLevel: number;
  unlockedLevels: number[];
  mediaSlots: Record<string, StoredMediaSlot>;
  unlockPrice: number;
  onSelectLevel: (level: number, unlocked: boolean) => void;
  compact?: boolean;
}

export const ProgressionMapGrid: React.FC<ProgressionMapGridProps> = ({
  currentLevel,
  unlockedLevels,
  mediaSlots,
  unlockPrice,
  onSelectLevel,
  compact = false,
}) => {
  const unlockedSet = new Set(unlockedLevels);

  return (
    <div
      className={`grid gap-2.5 ${
        compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'
      }`}
    >
      {LEVEL_DEFINITIONS.map((def) => {
        const isUnlocked = unlockedSet.has(def.level);
        const isCurrent = currentLevel === def.level;
        const customThumb = mediaSlots[makeLevelThumbKey(def.level)]?.photoObjectUrl;
        const thumbSrc =
          customThumb ||
          (def.level === 1 ? DEFAULT_WIN_PREVIEW_IMAGE : def.poses[0]?.defaultImageSrc) ||
          DEFAULT_WIN_PREVIEW_IMAGE;

        return (
          <button
            key={`map-lvl-${def.level}`}
            type="button"
            onClick={() => onSelectLevel(def.level, isUnlocked)}
            className={`group relative aspect-[9/14] rounded-2xl overflow-hidden border-2 text-left transition-transform active:scale-[0.97] cursor-pointer ${
              isCurrent
                ? 'border-[#FFD60A] shadow-[0_0_20px_rgba(255,214,10,0.55)]'
                : isUnlocked
                  ? 'border-[#4ADE80]/70 shadow-[0_8px_20px_rgba(0,0,0,0.65)]'
                  : 'border-[#E7BA5A]/30 opacity-95'
            }`}
          >
            <img
              src={thumbSrc}
              alt={`Level ${def.level}: ${def.shortTitle}`}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover object-center transition-all duration-300 ${
                isUnlocked
                  ? 'blur-0 scale-100 brightness-100 group-hover:scale-105'
                  : 'blur-lg scale-110 brightness-[0.42]'
              }`}
            />

            {/* Overlay Gradient */}
            <div
              aria-hidden="true"
              className={`absolute inset-0 ${
                isUnlocked
                  ? 'bg-gradient-to-t from-black/92 via-black/15 to-black/40'
                  : 'bg-gradient-to-t from-black/95 via-black/45 to-black/60'
              }`}
            />

            {/* Top Level Pill */}
            <div className="absolute top-2 inset-x-2 flex items-center justify-between gap-1">
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                  isCurrent
                    ? 'bg-[#FFD60A] text-[#1A0D02]'
                    : isUnlocked
                      ? 'bg-[#059669]/90 text-white'
                      : 'bg-black/75 border border-white/20 text-[#FFE8B0]'
                }`}
              >
                L{def.level}
              </span>

              {isUnlocked ? (
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0 drop-shadow" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[#FFD60A] shrink-0" />
              )}
            </div>

            {/* Center Lock or Play Badge */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {isUnlocked ? (
                <div className="w-9 h-9 rounded-full bg-black/55 border border-[#4ADE80]/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Play className="w-4 h-4 text-[#4ADE80] fill-current ml-0.5" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-black/70 border border-[#FFD60A]/80 shadow-[0_0_16px_rgba(255,214,10,0.45)] flex items-center justify-center">
                  <Lock className="w-4 h-4 text-[#FFD60A]" />
                </div>
              )}
            </div>

            {/* Bottom Caption */}
            <div className="absolute inset-x-0 bottom-0 p-2 space-y-0.5">
              <p className="text-[10.5px] font-black text-white truncate leading-tight">
                {def.shortTitle}
              </p>
              <p
                className={`text-[9px] font-bold truncate ${
                  isCurrent
                    ? 'text-[#FFD60A]'
                    : isUnlocked
                      ? 'text-[#86EFAC]'
                      : 'text-white/65'
                }`}
              >
                {isCurrent
                  ? 'Playing Now'
                  : isUnlocked
                    ? 'Unlocked · Tap'
                    : `Locked · ${formatUsd(unlockPrice)}`}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};

interface ProgressionMapModalProps {
  currentLevel: number;
  unlockedLevels: number[];
  mediaSlots: Record<string, StoredMediaSlot>;
  unlockPrice: number;
  playerBalance: number;
  onSelectLevel: (level: number, unlocked: boolean) => void;
  onClose: () => void;
}

export const ProgressionMapModal: React.FC<ProgressionMapModalProps> = ({
  currentLevel,
  unlockedLevels,
  mediaSlots,
  unlockPrice,
  playerBalance,
  onSelectLevel,
  onClose,
}) => {
  const unlockedCount = new Set(unlockedLevels).size;
  const pct = Math.min(100, Math.round((unlockedCount / TOTAL_LEVELS) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="20-Level Progression Map"
      className="fixed inset-0 z-[75] bg-black/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none"
    >
      <div className="w-full max-w-[680px] h-[94vh] rounded-3xl border-2 border-[#E7BA5A] bg-gradient-to-b from-[#1D1309] via-[#100C07] to-[#07150E] shadow-[0_28px_80px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="shrink-0 px-4 py-3 border-b border-[#E7BA5A]/35 bg-black/45 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#FFD60A] shrink-0" />
              <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-[#FFE8B0] truncate">
                20-Level Progression Map
              </h2>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] font-bold text-white/75 tabular-nums">
              <span className="text-[#86EFAC]">
                {unlockedCount} / {TOTAL_LEVELS} Unlocked ({pct}%)
              </span>
              <span className="text-white/35">•</span>
              <span className="inline-flex items-center gap-1 text-[#FFE8B0]">
                <CreditCard className="w-3 h-3 text-[#4ADE80]" />
                {formatUsd(playerBalance)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close 20-level map"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="shrink-0 px-4 pt-3 pb-2 bg-black/25">
          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#059669] via-[#00D632] to-[#FFD60A] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-[10.5px] text-white/65 mt-1.5">
            Spin to match 3 portraits and unlock every blurred stage up to Level 20.
          </p>
        </div>

        {/* Scrollable 20-Level Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-3.5 sm:p-4">
          <ProgressionMapGrid
            currentLevel={currentLevel}
            unlockedLevels={unlockedLevels}
            mediaSlots={mediaSlots}
            unlockPrice={unlockPrice}
            onSelectLevel={onSelectLevel}
          />
        </div>
      </div>
    </div>
  );
};
