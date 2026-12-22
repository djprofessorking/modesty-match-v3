import React, { useEffect, useState } from 'react';
import { Mic, Map as MapIcon, Play, Settings } from 'lucide-react';
import { audioManager } from './audio';
import { TOTAL_LEVELS, getLevelDef } from './creatorConfigStore';

interface MainScreenProps {
  unlockedLevel: number;
  totalStars: number;
  onPlayMap: () => void;
  onQuickPlayCurrent: () => void;
  onOpenBackstage: () => void;
  onOpenSettings: () => void;
}

export const MainScreen: React.FC<MainScreenProps> = ({
  unlockedLevel,
  totalStars,
  onPlayMap,
  onQuickPlayCurrent,
  onOpenBackstage,
  onOpenSettings,
}) => {
  const [brokenPose, setBrokenPose] = useState<{ pose1: boolean; pose2: boolean }>({
    pose1: false,
    pose2: false,
  });

  const level1 = getLevelDef(1);
  const pose1Src = level1.poses[0]?.defaultImageSrc;
  const pose2Src = level1.poses[1]?.defaultImageSrc;

  useEffect(() => {
    if (pose1Src) {
      const img1 = new Image();
      img1.src = pose1Src;
    }
    if (pose2Src) {
      const img2 = new Image();
      img2.src = pose2Src;
    }
  }, [pose1Src, pose2Src]);

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none flex flex-col justify-between bg-gradient-to-b from-[#1A100B] via-[#120B08] to-[#0A0604] text-[#F5EFE6]"
      onPointerDown={() => audioManager.unlock()}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(212,161,90,0.18),transparent_66%)]"
      />

      {/* Top Bar */}
      <div className="relative z-10 px-4 pt-3.5 flex items-center justify-between">
        <span className="text-xs font-medium tracking-wide text-[#E5BE7A] tabular-nums">
          ★ {totalStars} / {TOTAL_LEVELS * 3}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audioManager.unlock();
              audioManager.playSfx('button');
              onOpenBackstage();
            }}
            aria-label="Open Backstage"
            className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-[#E5BE7A]/35 bg-[#23160F]/85 hover:bg-[#311F15] text-xs font-medium text-[#F5EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5 text-[#E5BE7A]" />
            <span>Backstage</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.unlock();
              audioManager.playSfx('button');
              onOpenSettings();
            }}
            aria-label="Open settings"
            className="w-10 h-10 rounded-lg border border-[#E5BE7A]/25 bg-[#23160F]/85 hover:bg-[#311F15] flex items-center justify-center text-[#E5BE7A] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Editorial Showcase */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-5 gap-5">
        <div className="w-full flex items-center justify-center gap-4">
          <div className="w-[40%] aspect-[3/4] rounded-2xl overflow-hidden border border-[#E5BE7A]/45 shadow-[0_18px_40px_rgba(0,0,0,0.6)] -rotate-2 bg-[#23160F]">
            {pose1Src && !brokenPose.pose1 ? (
              <img
                src={pose1Src}
                alt={level1.poses[0]?.outfitTitle || 'Pose 1'}
                referrerPolicy="no-referrer"
                onError={() => setBrokenPose((p) => ({ ...p, pose1: true }))}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#3C2415] to-[#1A0F08]" />
            )}
          </div>

          <div className="w-[40%] aspect-[3/4] rounded-2xl overflow-hidden border border-[#E5BE7A]/45 shadow-[0_18px_40px_rgba(0,0,0,0.6)] rotate-2 translate-y-2 bg-[#23160F]">
            {pose2Src && !brokenPose.pose2 ? (
              <img
                src={pose2Src}
                alt={level1.poses[1]?.outfitTitle || 'Pose 2'}
                referrerPolicy="no-referrer"
                onError={() => setBrokenPose((p) => ({ ...p, pose2: true }))}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#213B2B] to-[#0D1A12]" />
            )}
          </div>
        </div>

        <div className="text-center space-y-1.5 pt-1">
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#F8F1E5] text-balance">
            MODESTY MATCH
          </h1>
          <p className="text-xs text-[#C4B5A2] max-w-[260px] mx-auto leading-relaxed">
            7-stop story journey from Coffee Shop to Her Bedroom Grand Finale.
          </p>
        </div>
      </div>

      {/* Bottom Primary Actions */}
      <div className="relative z-10 px-6 pb-6 flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            audioManager.unlock();
            audioManager.playSfx('button');
            onQuickPlayCurrent();
          }}
          className="w-full max-w-[280px] h-12 rounded-xl bg-[#D4A15A] hover:bg-[#E2B571] text-[#140C07] text-sm font-semibold tracking-wide shadow-[0_10px_28px_rgba(212,161,90,0.28)] flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{unlockedLevel > 1 ? `Continue Level ${unlockedLevel}` : 'Play Level 1'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            audioManager.unlock();
            audioManager.playSfx('button');
            onPlayMap();
          }}
          className="w-full max-w-[280px] h-11 rounded-xl border border-[#E5BE7A]/35 bg-[#1D120C]/90 hover:bg-[#2A1B12] text-[#F2E6D5] text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <MapIcon className="w-3.5 h-3.5 text-[#E5BE7A]" />
          <span>Level Map · {TOTAL_LEVELS} Stages</span>
        </button>
      </div>
    </div>
  );
};
