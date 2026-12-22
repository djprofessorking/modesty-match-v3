import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Settings, Shuffle, Undo2, Volume2, VolumeX, X } from 'lucide-react';
import { SpriteGraphic } from './SpriteGraphic';
import { drawSprite, getSpriteFrame, preloadSpriteGroup } from './sprites';
import { audioManager } from './audio';
import { PortraitBoard } from './PortraitBoard';
import { Level7FinaleFlow } from './Level7FinaleFlow';
import { RewardVideoIntercept } from './RewardVideoIntercept';
import { TipScaleModal } from './TipScaleModal';
import {
  TOTAL_LEVELS,
  getLevelDef,
  type CreatorIntegrations,
  type LevelMusicSlot,
  type RewardVideoMilestone,
  type RewardVideoSlot,
  type StoredMediaSlot,
  type TipActivityItem,
  type TipLedgerState,
} from './creatorConfigStore';

interface GamePlayCanvasProps {
  level: number;
  plus20Chances: number;
  totalStars: number;
  mediaSlots: Record<string, StoredMediaSlot>;
  levelMusicSlots: Record<number, LevelMusicSlot>;
  rewardVideos: Record<RewardVideoMilestone, RewardVideoSlot>;
  integrations: CreatorIntegrations;
  tipLedger: TipLedgerState;
  onSendTip: (amount: number, note: string, provider: TipActivityItem['provider']) => void;
  musicEnabled: boolean;
  musicVolume: number;
  onToggleMusic: () => void;
  onChangeMusicVolume: (volume: number) => void;
  paidUnlocked: boolean;
  onPayUnlocked: () => void;
  onUpdateSlot: (key: string, next: StoredMediaSlot) => void;
  onUpdateLevelMusic: (level: number, next: LevelMusicSlot) => void;
  onUpdateRewardVideo: (milestone: RewardVideoMilestone, next: RewardVideoSlot) => void;
  onUpdateIntegrations: (next: CreatorIntegrations) => void;
  onUsePlus20: () => boolean;
  onPassLevel: (level: number, stars: number) => void;
  onSelectLevel: (level: number) => void;
  onBackToMap: () => void;
  onOpenBackstage: () => void;
  onOpenSettings: () => void;
}

interface FireworkBurst {
  x: number;
  y: number;
  size: number;
  frameFloat: number;
}

type ModalState = 'none' | 'win' | 'reward_video' | 'finale' | 'lose' | 'exit' | 'tip';
const GLOSSY_DOLLAR_ICON = '/assets/aistudio/Screenshot_2026-10-29_200545_511560a7.png';

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const GamePlayCanvas: React.FC<GamePlayCanvasProps> = ({
  level,
  plus20Chances,
  totalStars,
  mediaSlots,
  levelMusicSlots,
  rewardVideos,
  integrations,
  tipLedger,
  onSendTip,
  musicEnabled,
  musicVolume,
  onToggleMusic,
  onChangeMusicVolume,
  paidUnlocked,
  onPayUnlocked,
  onUpdateSlot,
  onUpdateLevelMusic,
  onUpdateRewardVideo,
  onUpdateIntegrations,
  onUsePlus20,
  onPassLevel,
  onSelectLevel,
  onBackToMap,
  onOpenBackstage,
  onOpenSettings,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const levelDef = getLevelDef(level);
  const totalCards = levelDef.poses.length * 2;

  const [runSeed, setRunSeed] = useState(1);
  const [undoSignal, setUndoSignal] = useState(0);
  const [volumePopupOpen, setVolumePopupOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>('none');
  const volumePopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!volumePopupOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (volumePopoverRef.current && !volumePopoverRef.current.contains(e.target as Node)) {
        setVolumePopupOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [volumePopupOpen]);
  useEffect(() => {
    const shouldSuppress =
      modal === 'tip' || modal === 'reward_video' || modal === 'win' || modal === 'finale';
    audioManager.setMusicSuppressed(shouldSuppress);
  }, [modal]);

  useEffect(() => {
    return () => {
      audioManager.setMusicSuppressed(false);
    };
  }, []);

  const [earnedStars, setEarnedStars] = useState(3);
  const [timeLeftDisplay, setTimeLeftDisplay] = useState<number>(levelDef.durationSec);
  const [remainingDisplay, setRemainingDisplay] = useState<number>(totalCards);
  const [plus20Toast, setPlus20Toast] = useState(false);

  const stateRef = useRef<{
    timer: number;
    maxTimer: number;
    started: boolean;
    ended: boolean;
    fireworks: FireworkBurst[];
    fireworkSpawnTimer: number;
  }>({
    timer: levelDef.durationSec,
    maxTimer: levelDef.durationSec,
    started: false,
    ended: false,
    fireworks: [],
    fireworkSpawnTimer: 0,
  });

  // Preload UI & firework sprite sheets
  useEffect(() => {
    void preloadSpriteGroup([
      'Main_Screen_Background',
      'Firework',
      'Panel_button',
      'icon',
      'time_panel',
      'Star',
      'panel_ex',
      'exit_button',
      'next',
      'Buttons',
    ]);
  }, []);

  const initBoard = useCallback((lvl: number) => {
    const def = getLevelDef(lvl);
    const dur = def.durationSec;
    const cardCount = def.poses.length * 2;
    stateRef.current = {
      timer: dur,
      maxTimer: dur,
      started: false,
      ended: false,
      fireworks: [],
      fireworkSpawnTimer: 0,
    };
    setModal('none');
    setEarnedStars(3);
    setTimeLeftDisplay(dur);
    setRemainingDisplay(cardCount);
    setPlus20Toast(false);
  }, []);

  useEffect(() => {
    initBoard(level);
  }, [level, runSeed, initBoard]);

  // Timer & Victory Fireworks Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 720;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTs = performance.now();
    let lastClockSec = -1;

    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const st = stateRef.current;

      if (st.started && !st.ended && modal === 'none') {
        st.timer = Math.max(0, st.timer - dt);
        setTimeLeftDisplay(st.timer);
        if (st.timer <= 0) {
          st.ended = true;
          audioManager.playSfx('fail', 0.7);
          setModal('lose');
        }
      }

      if (modal === 'win' || modal === 'finale') {
        st.fireworkSpawnTimer -= dt;
        if (st.fireworkSpawnTimer <= 0) {
          st.fireworkSpawnTimer = 0.45 + Math.random() * 0.45;
          st.fireworks.push({
            x: 110 + Math.random() * 500,
            y: 180 + Math.random() * 440,
            size: 190 + Math.random() * 110,
            frameFloat: 0,
          });
        }
        for (let i = st.fireworks.length - 1; i >= 0; i--) {
          st.fireworks[i].frameFloat += dt * 14;
          if (st.fireworks[i].frameFloat >= 10) {
            st.fireworks.splice(i, 1);
          }
        }
      }

      ctx.clearRect(0, 0, 720, 1280);
      const grad = ctx.createLinearGradient(0, 0, 0, 1280);
      grad.addColorStop(0, '#0B2545');
      grad.addColorStop(0.5, '#081C38');
      grad.addColorStop(1, '#051226');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 720, 1280);

      for (const fw of st.fireworks) {
        drawSprite(ctx, 'Firework', Math.floor(fw.frameFloat), fw.x, fw.y, fw.size, fw.size, {
          additive: true,
        });
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [modal]);

  const handleRestart = () => {
    audioManager.stopPoseVoice();
    audioManager.playSfx('button');
    setRunSeed((s) => s + 1);
  };

  const handleAdd20Seconds = () => {
    if (modal !== 'none' || stateRef.current.ended) return;
    if (plus20Chances <= 0) {
      audioManager.playSfx('mismatch', 0.45);
      return;
    }
    const ok = onUsePlus20();
    if (!ok) return;
    audioManager.playSfx('match', 0.7);
    stateRef.current.timer = levelDef.durationSec;
    stateRef.current.maxTimer = levelDef.durationSec;
    setTimeLeftDisplay(levelDef.durationSec);
    setPlus20Toast(true);
    setTimeout(() => setPlus20Toast(false), 950);
  };

  const handleFirstInteract = useCallback(() => {
    stateRef.current.started = true;
  }, []);

  const handleLevelComplete = useCallback(() => {
    const st = stateRef.current;
    if (st.ended) return;
    st.ended = true;
    const ratio = st.maxTimer > 0 ? st.timer / st.maxTimer : 1;
    const stars = ratio >= 0.45 ? 3 : ratio >= 0.2 ? 2 : 1;
    setEarnedStars(stars);
    audioManager.setMusicSuppressed(true);
    audioManager.stopMusic();
    audioManager.stopPoseVoice();
    audioManager.playSfx('victory', 0.75);
    audioManager.playSfx('fireworks', 0.55);
    onPassLevel(level, stars);

    if (level === 1 || level === 3 || level === 6) {
      setModal('reward_video');
    } else if (levelDef.isGrandFinale || level >= TOTAL_LEVELS) {
      setModal('finale');
    } else {
      setModal('win');
    }
  }, [level, levelDef.isGrandFinale, onPassLevel]);

  const handleRemainingChange = useCallback(
    (remaining: number) => {
      setRemainingDisplay(remaining);
      if (remaining === 0 && !stateRef.current.ended) {
        handleLevelComplete();
      }
    },
    [handleLevelComplete]
  );

  const timePanelFrame = getSpriteFrame('time_panel', 0);

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#081C38]">
      <canvas ref={canvasRef} className="w-full h-full block touch-none pointer-events-none" />

      {/* Center Portrait Card Board for all 7 levels */}
      <div className="absolute inset-x-0 top-[118px] bottom-[76px] z-10 overflow-hidden">
        <PortraitBoard
          level={level}
          runSeed={runSeed}
          undoSignal={undoSignal}
          paused={modal !== 'none'}
          mediaSlots={mediaSlots}
          onFirstInteract={handleFirstInteract}
          onRemainingChange={handleRemainingChange}
          onComplete={handleLevelComplete}
        />
      </div>

      {/* Two-Row Top HUD: Deep Royal Blue + Bright Gold/Yellow */}
      <div className="absolute top-0 inset-x-0 z-20 pt-2.5 pb-2 px-3 bg-gradient-to-b from-[#0B2545] via-[#134074] to-[#081C38] border-b border-[#FFD60A]/45 shadow-[0_6px_22px_rgba(4,12,28,0.65)] flex flex-col gap-1.5 pointer-events-none">
        {/* Top Row: Icons Only */}
        <div className="w-full flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              audioManager.stopPoseVoice();
              audioManager.playSfx('button');
              setVolumePopupOpen(false);
              setModal('exit');
            }}
            aria-label="Close level"
            className="w-9 h-9 shrink-0 rounded-full border border-[#FFD60A]/75 bg-[#081C38]/90 hover:bg-[#134074] text-[#FFD60A] flex items-center justify-center shadow-md pointer-events-auto cursor-pointer transition-transform active:scale-90 hover:scale-105"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>

          <div className="flex items-center gap-2 shrink-0 pointer-events-auto">
            {/* Speaker Mute/Unmute Icon + Compact Popup Volume Slider */}
            <div ref={volumePopoverRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  audioManager.unlock();
                  audioManager.playSfx('button');
                  setVolumePopupOpen((prev) => !prev);
                }}
                aria-label="Audio volume controls"
                title={`Music volume: ${!musicEnabled || musicVolume <= 0 ? 'Muted' : `${Math.round(musicVolume * 100)}%`}`}
                className="w-9 h-9 rounded-full border border-[#FFD60A]/75 bg-[#081C38]/90 hover:bg-[#134074] text-[#FFD60A] flex items-center justify-center shadow-md cursor-pointer transition-transform active:scale-90"
              >
                {!musicEnabled || musicVolume <= 0 ? (
                  <VolumeX className="w-4 h-4 text-[#F87171]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#FFD60A]" />
                )}
              </button>

              {volumePopupOpen && (
                <div className="absolute right-0 top-11 z-40 w-44 rounded-2xl border border-[#FFD60A]/70 bg-[#0B2545]/95 backdrop-blur-md p-2.5 shadow-[0_14px_32px_rgba(4,12,28,0.85)] flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFD60A]">
                      Music Volume
                    </span>
                    <span className="text-[10px] font-bold text-[#00D632] tabular-nums">
                      {!musicEnabled || musicVolume <= 0 ? 'Muted' : `${Math.round(musicVolume * 100)}%`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        audioManager.unlock();
                        audioManager.playSfx('button');
                        onToggleMusic();
                      }}
                      aria-label={!musicEnabled || musicVolume <= 0 ? 'Unmute background music' : 'Mute background music'}
                      className="w-7 h-7 rounded-full border border-[#FFD60A]/50 bg-[#081C38] hover:bg-[#134074] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {!musicEnabled || musicVolume <= 0 ? (
                        <VolumeX className="w-3.5 h-3.5 text-[#F87171]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#00D632]" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={musicEnabled ? Math.round(musicVolume * 100) : 0}
                      onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                      aria-label="Background music volume"
                      className="w-full h-1.5 accent-[#FFD60A] cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                audioManager.stopPoseVoice();
                audioManager.playSfx('button');
                setVolumePopupOpen(false);
                onOpenBackstage();
              }}
              aria-label="Open Backstage studio"
              title="Backstage"
              className="w-9 h-9 rounded-full border border-[#FFD60A]/75 bg-[#081C38]/90 hover:bg-[#134074] text-[#FFD60A] flex items-center justify-center shadow-md cursor-pointer transition-transform active:scale-90"
            >
              <Mic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                setVolumePopupOpen(false);
                onOpenSettings();
              }}
              aria-label="Open settings"
              className="w-9 h-9 shrink-0 rounded-full border border-[#FFD60A]/75 bg-[#081C38]/90 hover:bg-[#134074] text-[#FFD60A] flex items-center justify-center shadow-md cursor-pointer transition-transform active:scale-90 hover:scale-105"
            >
              <Settings className="w-4 h-4 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Second Row: Full-Width Title, Timer Progress Bar & Cards Left */}
        <div className="w-full flex flex-col items-center px-1">
          <span
            className="text-xs sm:text-[13px] tracking-wide text-[#FFD60A] drop-shadow-[0_2px_4px_rgba(4,12,28,0.9)] whitespace-nowrap text-center"
            style={{ fontFamily: 'LilitaOne, sans-serif' }}
          >
            LEVEL {level} - {levelDef.title.toUpperCase()}
          </span>

          {/* Wide full-width horizontal timer progress bar */}
          <div className="mt-1 w-full h-3 rounded-full bg-[#06142A] border border-[#FFD60A]/55 p-0.5 overflow-hidden shadow-inner">
            <div
              className={`h-full rounded-full ${
                timeLeftDisplay / levelDef.durationSec <= 0.25
                  ? 'bg-gradient-to-l from-[#EF4444] to-[#F87171] animate-pulse'
                  : 'bg-gradient-to-r from-[#FFC300] via-[#FFD60A] to-[#FFE566]'
              }`}
              style={{
                width: `${Math.max(0, Math.min(100, (timeLeftDisplay / levelDef.durationSec) * 100))}%`,
              }}
            />
          </div>

          <span className="mt-0.5 text-[11px] font-semibold text-white tabular-nums whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
            {remainingDisplay} Cards Left
          </span>

          {plus20Toast && (
            <div
              className="mt-1 px-2.5 py-0.5 rounded-full bg-[#00D632] text-[#052E16] text-xs font-bold shadow-lg animate-bounce"
              style={{ fontFamily: 'LilitaOne, sans-serif' }}
            >
              BAR REFILLED!
            </div>
          )}
        </div>
      </div>

      {/* Sleek Royal Blue & Bright Gold Even 3-Button Bottom Control Bar */}
      <div className="absolute bottom-0 inset-x-0 z-20 h-[76px] bg-gradient-to-t from-[#051226] via-[#0B2545] to-[#134074]/95 border-t border-[#FFD60A]/55 shadow-[0_-10px_28px_rgba(4,12,28,0.78)] px-3 flex items-center">
        <div className="w-full grid grid-cols-3 items-center gap-2">
          {/* Left: Shuffle Cards */}
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Shuffle cards"
            className="h-[60px] flex flex-col items-center justify-center gap-1 rounded-xl hover:bg-white/10 cursor-pointer transition-transform active:scale-95"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#134074] via-[#0B2545] to-[#06142A] border border-[#FFD60A]/75 shadow-[0_4px_12px_rgba(4,12,28,0.65),inset_0_1px_0_rgba(255,214,10,0.28)] flex items-center justify-center text-[#FFD60A]">
              <Shuffle className="w-4.5 h-4.5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFD60A] leading-none">
              Shuffle
            </span>
          </button>

          {/* Center (Featured): Glossy Emerald Green $ TIP Button */}
          <button
            type="button"
            onClick={() => {
              audioManager.setMusicSuppressed(true);
              audioManager.stopMusic();
              audioManager.stopPoseVoice();
              audioManager.playSfx('button');
              setModal('tip');
            }}
            aria-label="Send a tip"
            className="h-[60px] flex flex-col items-center justify-center gap-1 rounded-xl hover:bg-[#00D632]/15 cursor-pointer transition-transform active:scale-95"
          >
            <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-[#00D632] shadow-[0_0_20px_rgba(0,214,50,0.65)] bg-[#081C38] shrink-0">
              <img
                src={GLOSSY_DOLLAR_ICON}
                alt="TIP"
                className="w-full h-full object-cover block"
              />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#FFD60A] leading-none drop-shadow-[0_1px_6px_rgba(255,214,10,0.45)]">
              TIP
            </span>
          </button>

          {/* Right: Undo / Reset Move */}
          <button
            type="button"
            onClick={() => {
              if (modal !== 'none') return;
              audioManager.playSfx('button');
              setUndoSignal((n) => n + 1);
            }}
            aria-label="Undo move"
            className="h-[60px] flex flex-col items-center justify-center gap-1 rounded-xl hover:bg-white/10 cursor-pointer transition-transform active:scale-95"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#134074] via-[#0B2545] to-[#06142A] border border-[#FFD60A]/75 shadow-[0_4px_12px_rgba(4,12,28,0.65),inset_0_1px_0_rgba(255,214,10,0.28)] flex items-center justify-center text-[#FFD60A]">
              <Undo2 className="w-4.5 h-4.5" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFD60A] leading-none">
              Undo
            </span>
          </button>
        </div>
      </div>

      {/* Interactive Finger-Sliding TIP Scale Overlay */}
      {modal === 'tip' && (
        <TipScaleModal
          creatorName="Maya"
          playerCredits={tipLedger.playerCredits}
          integrations={integrations}
          onSendTip={onSendTip}
          onClose={() => setModal('none')}
        />
      )}

      {/* Full-Screen 10-Second Vertical Video Reward Intercept (After Level 3 & Level 6) */}
      {modal === 'reward_video' && (level === 1 || level === 3 || level === 6) && (
        <RewardVideoIntercept
          milestone={level}
          earnedStars={earnedStars}
          rewardVideo={rewardVideos[level as RewardVideoMilestone]}
          rewardVideos={rewardVideos}
          mediaSlots={mediaSlots}
          levelMusicSlots={levelMusicSlots}
          integrations={integrations}
          paidUnlocked={paidUnlocked}
          onPayUnlocked={onPayUnlocked}
          onUpdateSlot={onUpdateSlot}
          onUpdateLevelMusic={onUpdateLevelMusic}
          onUpdateRewardVideo={onUpdateRewardVideo}
          onUpdateIntegrations={onUpdateIntegrations}
          onContinueNextStop={() => {
            if (level === 1 && !paidUnlocked) return;
            if (level < TOTAL_LEVELS) {
              onSelectLevel(level + 1);
            } else {
              onBackToMap();
            }
          }}
          onOpenBackstage={() => {
            audioManager.playSfx('button');
            onOpenBackstage();
          }}
        />
      )}

      {/* Level 7 Grand Finale: CONGRATULATIONS Confetti + 60s Taggbox Housecoat Video + Tip Buttons */}
      {modal === 'finale' && (
        <Level7FinaleFlow
          earnedStars={earnedStars}
          totalStars={totalStars}
          integrations={integrations}
          onReplayFromLevel1={() => {
            audioManager.playSfx('button');
            onSelectLevel(1);
          }}
          onBackToMap={() => {
            audioManager.playSfx('button');
            onBackToMap();
          }}
          onOpenBackstage={() => {
            audioManager.playSfx('button');
            onOpenBackstage();
          }}
        />
      )}

      {/* Standard Stage Victory Modal (Levels 1, 2, 4, 5) */}
      {modal === 'win' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/55 backdrop-blur-[2px] px-5">
          <div className="w-full max-w-[330px] flex flex-col items-center">
            <div className="relative w-full">
              <SpriteGraphic
                sprite="panel_ex"
                frame={2}
                className="w-full h-auto drop-shadow-[0_18px_36px_rgba(0,0,0,0.65)]"
                alt="Level completed"
              />

              <div className="absolute top-[7%] inset-x-0 flex items-center justify-center gap-5">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className={`transition-all duration-300 ${idx === 1 ? '-translate-y-2 scale-110' : ''}`}
                  >
                    <SpriteGraphic
                      sprite="Star"
                      frame={idx}
                      className={`w-11 h-11 drop-shadow-md ${idx < earnedStars ? 'opacity-100' : 'opacity-20 grayscale'}`}
                      alt={`Star ${idx + 1}`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 -mt-3 z-10">
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  onBackToMap();
                }}
                className="px-5 py-2.5 rounded-full bg-[#5C3116] hover:bg-[#733E1D] border-2 border-[#F5C56B]/70 text-[#FFE8B0] text-sm shadow-lg cursor-pointer"
                style={{ fontFamily: 'LilitaOne, sans-serif' }}
              >
                MAP
              </button>

              {level < TOTAL_LEVELS && (
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playSfx('button');
                    onSelectLevel(level + 1);
                  }}
                  aria-label="Next level"
                  className="w-16 h-16 cursor-pointer transition-transform active:scale-90 hover:scale-105"
                >
                  <SpriteGraphic sprite="next" frame={0} className="w-full h-full drop-shadow-xl" alt="Next Level" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Time Up / Lose Modal */}
      {modal === 'lose' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[2px] px-5">
          <div className="relative w-full max-w-[330px] flex flex-col items-center">
            <div className="relative w-full">
              <SpriteGraphic
                sprite="panel_ex"
                frame={1}
                className="w-full h-auto drop-shadow-[0_18px_36px_rgba(0,0,0,0.65)]"
                alt="Level failed - Time out"
              />
              <button
                type="button"
                onClick={handleRestart}
                aria-label="Retry level"
                className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-20 h-20 rounded-full cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-3 mt-3 z-10">
              <button
                type="button"
                onClick={handleRestart}
                className="px-6 py-2.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] border-2 border-[#BBF7D0] text-white text-base shadow-lg cursor-pointer transition-transform active:scale-95"
                style={{ fontFamily: 'LilitaOne, sans-serif' }}
              >
                RETRY
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  onBackToMap();
                }}
                className="px-5 py-2.5 rounded-full bg-[#7C2D12] hover:bg-[#9A3412] border-2 border-[#FDBA74]/70 text-[#FFEDD5] text-base shadow-lg cursor-pointer transition-transform active:scale-95"
                style={{ fontFamily: 'LilitaOne, sans-serif' }}
              >
                MAP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {modal === 'exit' && (
        <div
          className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[2px] px-5"
          onClick={() => setModal('none')}
        >
          <div
            className="relative w-full max-w-[310px] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <SpriteGraphic
              sprite="panel_ex"
              frame={0}
              className="w-full h-auto drop-shadow-[0_18px_36px_rgba(0,0,0,0.65)]"
              alt="Do you really want to exit?"
            />
            <div className="flex items-center gap-4 -mt-5 z-10">
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  onBackToMap();
                }}
                aria-label="Yes, exit to map"
                className="w-28 cursor-pointer transition-transform active:scale-95 hover:scale-105"
              >
                <SpriteGraphic sprite="exit_button" frame={0} className="w-full h-auto drop-shadow-lg" alt="Yes" />
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  setModal('none');
                }}
                aria-label="No, keep playing"
                className="w-28 cursor-pointer transition-transform active:scale-95 hover:scale-105"
              >
                <SpriteGraphic sprite="exit_button" frame={1} className="w-full h-auto drop-shadow-lg" alt="No" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
