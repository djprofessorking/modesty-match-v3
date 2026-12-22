import React from 'react';
import { ArrowLeft, Lock, Settings, Star } from 'lucide-react';
import { audioManager } from './audio';
import { LandmarkIcon } from './LandmarkIcons';
import {
  LEVEL_DEFINITIONS,
  TOTAL_LEVELS,
  type StoredMediaSlot,
} from './creatorConfigStore';

interface LevelMapScreenProps {
  unlockedLevel: number;
  starsByLevel: Record<number, number>;
  mediaSlots?: Record<string, StoredMediaSlot>;
  onSelectLevel: (level: number) => void;
  onBackToMain: () => void;
  onOpenSettings: () => void;
}

interface StopCoordinate {
  xPct: number;
  yPct: number;
  labelSide: 'left' | 'right';
}

const STOP_COORDS: Record<number, StopCoordinate> = {
  1: { xPct: 26, yPct: 88, labelSide: 'right' },
  2: { xPct: 74, yPct: 75, labelSide: 'left' },
  3: { xPct: 26, yPct: 62, labelSide: 'right' },
  4: { xPct: 74, yPct: 49, labelSide: 'left' },
  5: { xPct: 26, yPct: 36, labelSide: 'right' },
  6: { xPct: 74, yPct: 23, labelSide: 'left' },
  7: { xPct: 34, yPct: 10, labelSide: 'right' },
};

// Smooth S-curve winding road path matching the 7 stop coordinates on a 360x520 SVG viewBox
const WINDING_ROAD_PATH = [
  'M 93.6 457.6',
  'C 185 457.6, 266.4 424, 266.4 390',
  'C 266.4 356, 93.6 356, 93.6 322.4',
  'C 93.6 288.4, 266.4 288.4, 266.4 254.8',
  'C 266.4 220.8, 93.6 220.8, 93.6 187.2',
  'C 93.6 153.2, 266.4 153.2, 266.4 119.6',
  'C 266.4 84, 122.4 86, 122.4 52',
].join(' ');

export const LevelMapScreen: React.FC<LevelMapScreenProps> = ({
  unlockedLevel,
  starsByLevel,
  onSelectLevel,
  onBackToMain,
  onOpenSettings,
}) => {
  const totalStars = Object.entries(starsByLevel).reduce((acc, [lvl, s]) => {
    const num = Number(lvl);
    return num >= 1 && num <= TOTAL_LEVELS ? acc + s : acc;
  }, 0);

  return (
    <div className="relative w-full h-full overflow-hidden select-none flex flex-col bg-gradient-to-b from-[#2A1B12] via-[#3A2414] to-[#23150C] text-[#F8F1E5]">
      {/* Warm golden story route ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(245,197,107,0.20),transparent_58%),radial-gradient(circle_at_20%_82%,rgba(212,161,90,0.12),transparent_48%)]"
      />

      {/* Top HUD */}
      <div className="relative z-20 shrink-0 px-3.5 pt-3 pb-2 flex items-center justify-between border-b border-[#E5BE7A]/20 bg-[#170E08]/80 backdrop-blur-xs">
        <button
          type="button"
          onClick={() => {
            audioManager.playSfx('button');
            onBackToMain();
          }}
          aria-label="Back to main screen"
          className="w-10 h-10 rounded-lg border border-[#E5BE7A]/30 bg-[#28180E] hover:bg-[#362114] flex items-center justify-center text-[#E5BE7A] cursor-pointer transition-transform active:scale-90"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="text-center">
          <p className="font-editorial text-sm font-bold text-[#F8F1E5] tracking-tight">
            7-Stop Story Journey
          </p>
          <p className="text-[11px] text-[#E5BE7A] tabular-nums">
            Stop {unlockedLevel} / {TOTAL_LEVELS} · ★ {totalStars} / {TOTAL_LEVELS * 3}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            audioManager.playSfx('button');
            onOpenSettings();
          }}
          aria-label="Open settings"
          className="w-10 h-10 rounded-lg border border-[#E5BE7A]/30 bg-[#28180E] hover:bg-[#362114] flex items-center justify-center text-[#E5BE7A] cursor-pointer transition-transform active:scale-90"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Winding 7-Stop Route Map fitted cleanly inside the frame with zero scrolling */}
      <div className="relative z-10 flex-1 min-h-0 w-full overflow-hidden">
        {/* SVG Winding Road */}
        <svg
          viewBox="0 0 360 520"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {/* Soft Outer Road Shadow */}
          <path
            d={WINDING_ROAD_PATH}
            fill="none"
            stroke="rgba(10,5,2,0.55)"
            strokeWidth="34"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Road Edge */}
          <path
            d={WINDING_ROAD_PATH}
            fill="none"
            stroke="#5D3419"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Warm Cobble Gold Surface */}
          <path
            d={WINDING_ROAD_PATH}
            fill="none"
            stroke="#C78F46"
            strokeWidth="19"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Center Dashed Trail */}
          <path
            d={WINDING_ROAD_PATH}
            fill="none"
            stroke="#FFF2CE"
            strokeOpacity="0.82"
            strokeWidth="2.4"
            strokeDasharray="7 7"
            strokeLinecap="round"
          />
        </svg>

        {/* 7 Landmark Level Nodes */}
        {LEVEL_DEFINITIONS.map((def) => {
          const coord = STOP_COORDS[def.level];
          const isUnlocked = def.level <= unlockedLevel;
          const isCurrent = def.level === unlockedLevel;
          const stars = starsByLevel[def.level] || 0;
          const isRight = coord.labelSide === 'right';

          return (
            <div
              key={def.level}
              style={{ left: `${coord.xPct}%`, top: `${coord.yPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
            >
              {/* Node + Adjacent Landmark Icon & Title */}
              <button
                type="button"
                onClick={() => {
                  if (isUnlocked) {
                    audioManager.playSfx('button');
                    onSelectLevel(def.level);
                  } else {
                    audioManager.playSfx('mismatch', 0.4);
                  }
                }}
                aria-label={`Level ${def.level}: ${def.title}${isUnlocked ? '' : ' (Locked)'}`}
                className="group relative flex items-center justify-center focus:outline-none cursor-pointer"
              >
                {/* Current Stop Halo */}
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute -inset-2 rounded-full bg-[#F5C56B]/30 border-2 border-[#FFF3B0] animate-pulse"
                  />
                )}

                {/* Medallion Level Circle */}
                <div
                  className={`relative w-12 h-12 rounded-full flex flex-col items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.6)] border-2 transition-transform duration-150 ${
                    isCurrent
                      ? 'bg-gradient-to-b from-[#F5C56B] to-[#C98A36] border-[#FFF8DC] text-[#1A0E06] scale-105'
                      : isUnlocked
                        ? 'bg-gradient-to-b from-[#E5B869] to-[#A96F24] border-[#FCE6B4] text-[#1A0E06] group-hover:scale-105'
                        : 'bg-[#2A201A] border-[#57483E] text-[#A89F96]'
                  }`}
                >
                  {isUnlocked ? (
                    <span
                      className="text-lg font-bold leading-none tabular-nums"
                      style={{ fontFamily: 'LilitaOne, sans-serif' }}
                    >
                      {def.level}
                    </span>
                  ) : (
                    <Lock className="w-4 h-4 text-[#A89F96]" />
                  )}

                  {/* Earned Stars directly below node */}
                  {isUnlocked && stars > 0 && (
                    <div className="absolute -bottom-3 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#160D07]/95 border border-[#E5BE7A]/50">
                      {[0, 1, 2].map((sIdx) => (
                        <Star
                          key={sIdx}
                          className={`w-2.5 h-2.5 text-[#F5C56B] ${
                            sIdx < stars ? 'fill-current' : 'opacity-25'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Custom Illustrated Landmark Icon + Stop Name next to node */}
                <div
                  className={`absolute top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none ${
                    isRight ? 'left-14 flex-row text-left' : 'right-14 flex-row-reverse text-right'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 shadow-lg ${
                      isUnlocked
                        ? 'border-[#E5BE7A]/50 bg-[#1B110A]/90'
                        : 'border-white/15 bg-[#160F0B]/80'
                    }`}
                  >
                    <LandmarkIcon
                      landmarkId={def.landmarkId}
                      unlocked={isUnlocked}
                      className="w-10 h-10"
                    />
                  </div>

                  <div className="min-w-[84px] max-w-[112px]">
                    <p
                      className={`text-xs font-bold leading-tight truncate drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
                        isUnlocked ? 'text-[#FFF7E6]' : 'text-[#A89F96]'
                      }`}
                    >
                      {def.shortTitle}
                    </p>
                    <p className="text-[10px] text-[#E5BE7A]/85 truncate drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                      {def.level === 7 ? 'Grand Finale' : `${def.durationSec}s`}
                    </p>
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Bottom Caption */}
      <div className="relative z-20 shrink-0 py-2.5 px-4 flex justify-center border-t border-[#E5BE7A]/15 bg-[#170E08]/85">
        <p className="text-xs font-medium tracking-wide text-[#FFE9B8]">
          Tap a stop along the route to play
        </p>
      </div>
    </div>
  );
};
