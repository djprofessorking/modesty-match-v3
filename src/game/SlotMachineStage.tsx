import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Coins, Map as MapIcon, Sparkles } from 'lucide-react';
import { audioManager } from './audio';
import { AddCreditsModal } from './AddCreditsModal';
import { AdminStudioModal } from './AdminStudioModal';
import { CreatorInboxScreen } from './CreatorInboxScreen';
import { LevelPaywallPopup } from './LevelPaywallPopup';
import { ProgressionMapModal } from './ProgressionMapModal';
import { TipScaleModal } from './TipScaleModal';
import {
  ASSET_KEY_CABINET_FRAME,
  LEVEL_DEFINITIONS,
  TOTAL_LEVELS,
  makeLevelThumbKey,
  makeSlotKey,
  type CabinetSkinId,
  type CreatorIntegrations,
  type LevelMusicSlot,
  type RewardVideoMilestone,
  type RewardVideoSlot,
  type SlotLevelId,
  type StoredMediaSlot,
  type TipActivityItem,
  type TipLedgerState,
} from './creatorConfigStore';
import {
  DEFAULT_WIN_PREVIEW_IMAGE,
  type UnlockActionType,
} from './playerCardStore';

interface SlotMachineStageProps {
  mediaSlots: Record<string, StoredMediaSlot>;
  levelMusicSlots: Record<number, LevelMusicSlot>;
  rewardVideos: Record<RewardVideoMilestone, RewardVideoSlot>;
  integrations: CreatorIntegrations;
  tipLedger: TipLedgerState;
  playerBalance: number;
  unlockedLevels: number[];
  musicEnabled: boolean;
  musicVolume: number;
  paidUnlocked: boolean;
  onPayUnlocked: () => void;
  onSendTip: (amount: number, note: string, provider: TipActivityItem['provider']) => void;
  onSpendFromCard: (amount: number) => boolean;
  onAddCredits: (credits: number) => void;
  onUnlockCard: (payload: {
    level: SlotLevelId;
    creatorName: string;
    portraitUrl: string;
    unlockType: UnlockActionType;
    amountPaid: number;
  }) => void;
  onOpenPlayerDashboard: () => void;
  onToggleMusic: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onUpdateSlot: (key: string, next: StoredMediaSlot) => void;
  onUpdateLevelMusic: (level: number, next: LevelMusicSlot) => void;
  onUpdateRewardVideo: (milestone: RewardVideoMilestone, next: RewardVideoSlot) => void;
  onUpdateIntegrations: (next: CreatorIntegrations) => void;
  onOpenBackstage: () => void;
}

interface ReelSymbol {
  id: string;
  label: string;
  src: string;
  multiplier: number;
}

const CABINET_IMAGE_SRC = '/assets/aistudio/image_902ad1c6_68f688f2.jpg';
const DEFAULT_REEL_PORTRAITS: ReelSymbol[] = [
  {
    id: 'creator-emerald',
    label: 'Emerald VIP',
    src: '/assets/aistudio/slot_reel_1.jpg',
    multiplier: 50,
  },
  {
    id: 'creator-gold',
    label: 'Gold VIP',
    src: '/assets/aistudio/slot_reel_2.jpg',
    multiplier: 50,
  },
  {
    id: 'creator-crimson',
    label: 'Crimson VIP',
    src: '/assets/aistudio/slot_reel_3.jpg',
    multiplier: 50,
  },
];

const SPIN_COST_CREDITS = 100; // $0.10 per spin ($1 = 1,000 Credits)
const SPIN_COST_DOLLARS = 0.1;
const REEL_STOP_DELAYS_MS = [950, 1450, 1950] as const;

const SKIN_STYLE_MAP: Record<
  CabinetSkinId,
  {
    backdropClass: string;
    frameBorderClass: string;
    imageFilterClass: string;
    overlayClass?: string;
    candyStripe?: boolean;
  }
> = {
  classic: {
    backdropClass: 'bg-radial from-[#2F1D0B] via-[#120B05] to-[#060402]',
    frameBorderClass: 'border-[#FFD60A]/30 shadow-[0_28px_80px_rgba(0,0,0,0.92)]',
    imageFilterClass: '',
  },
  noir_gold: {
    backdropClass: 'bg-radial from-[#272216] via-[#0B0B0D] to-[#020203]',
    frameBorderClass: 'border-[#E8CFA0]/55 shadow-[0_28px_80px_rgba(0,0,0,0.96),0_0_32px_rgba(212,175,55,0.28)]',
    imageFilterClass: 'grayscale-[0.68] brightness-[0.68] contrast-[1.28] sepia-[0.35]',
    overlayClass: 'bg-[radial-gradient(circle_at_50%_18%,rgba(232,207,160,0.12)_0%,rgba(0,0,0,0.34)_75%)]',
  },
  royal_blue: {
    backdropClass: 'bg-radial from-[#1E3A8A] via-[#0A1636] to-[#030714]',
    frameBorderClass: 'border-[#60A5FA]/55 shadow-[0_28px_80px_rgba(0,0,0,0.94),0_0_36px_rgba(37,99,235,0.38)]',
    imageFilterClass: 'hue-rotate-[68deg] saturate-[1.26] brightness-[0.95] contrast-[1.08]',
    overlayClass: 'bg-[linear-gradient(to_bottom,rgba(37,99,235,0.14),rgba(11,31,82,0.18))]',
  },
  candy_cane: {
    backdropClass: 'bg-radial from-[#5C0D18] via-[#24060A] to-[#0A0203]',
    frameBorderClass: 'border-white/90 shadow-[0_28px_80px_rgba(0,0,0,0.94),0_0_36px_rgba(220,38,38,0.48)]',
    imageFilterClass: 'hue-rotate-[-138deg] saturate-[1.35] brightness-[1.02] contrast-[1.06]',
    overlayClass: 'bg-[linear-gradient(to_bottom,rgba(220,38,38,0.1),rgba(255,255,255,0.06))]',
    candyStripe: true,
  },
};

interface SlotReelProps {
  symbols: ReelSymbol[];
  targetIndex: number;
  spinning: boolean;
  paused: boolean;
  winning: boolean;
  justStopped: boolean;
  positionClassName: string;
  reelId: number;
}

const SlotReel: React.FC<SlotReelProps> = ({
  symbols,
  targetIndex,
  spinning,
  paused,
  winning,
  justStopped,
  positionClassName,
  reelId,
}) => {
  const [visualIndex, setVisualIndex] = useState(targetIndex % symbols.length);
  const [scrollOffset, setScrollOffset] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    setVisualIndex(targetIndex % symbols.length);
  }, [targetIndex, symbols.length]);

  useEffect(() => {
    if (!spinning || paused) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (!spinning) {
        setScrollOffset(0);
      }
      return;
    }

    lastTimeRef.current = performance.now();
    // Stagger speed subtly per reel so all 3 vertical columns feel independent and mechanical
    const speed = 13 + reelId * 1.8; // symbols per second

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      setScrollOffset((prev) => {
        const next = prev + speed * dt;
        const wrapped = next % symbols.length;
        return wrapped;
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [spinning, paused, symbols.length, reelId]);

  const activeIdx = spinning
    ? Math.floor(scrollOffset) % symbols.length
    : visualIndex % symbols.length;
  const frac = spinning ? scrollOffset - Math.floor(scrollOffset) : 0;

  const currentSymbol = symbols[activeIdx] || symbols[0];
  const nextSymbol = symbols[(activeIdx + 1) % symbols.length] || symbols[0];
  const prevSymbol =
    symbols[(activeIdx - 1 + symbols.length) % symbols.length] || symbols[0];

  return (
    <div
      className={`absolute overflow-hidden rounded-[8px] bg-[#1D150B] ${positionClassName} ${
        winning
          ? 'ring-2 ring-[#FFD60A] animate-[slotWinPulse_680ms_ease-in-out_infinite] z-20'
          : 'shadow-[inset_0_2px_10px_rgba(0,0,0,0.75)] z-10'
      }`}
    >
      {/* Vertical Reel Strip */}
      <div
        className={`relative w-full h-full ${
          spinning && !paused ? 'blur-[2.2px]' : ''
        } ${justStopped ? 'animate-[slotReelStopBounce_260ms_ease-out]' : ''}`}
      >
        {spinning ? (
          <div
            className="absolute inset-x-0 w-full h-[300%] flex flex-col -top-[100%]"
            style={{
              transform: `translateY(${frac * 33.3333}%)`,
              willChange: 'transform',
            }}
          >
            <div className="w-full h-1/3 shrink-0 overflow-hidden">
              <img
                src={prevSymbol.src}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center block"
              />
            </div>
            <div className="w-full h-1/3 shrink-0 overflow-hidden">
              <img
                src={currentSymbol.src}
                alt={currentSymbol.label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center block"
              />
            </div>
            <div className="w-full h-1/3 shrink-0 overflow-hidden">
              <img
                src={nextSymbol.src}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center block"
              />
            </div>
          </div>
        ) : (
          <img
            src={currentSymbol.src}
            alt={currentSymbol.label}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center block"
          />
        )}
      </div>

      {/* Cylindrical Glass Depth Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.48)_0%,rgba(0,0,0,0.08)_16%,rgba(255,244,204,0.08)_46%,rgba(0,0,0,0)_60%,rgba(0,0,0,0.12)_84%,rgba(0,0,0,0.52)_100%)]"
      />

      {/* Winning Payline Highlight Flash */}
      {winning && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 bg-gradient-to-r from-[#00D632] via-[#FFD60A] to-[#00D632] shadow-[0_0_16px_rgba(255,214,10,0.95)] opacity-90"
        />
      )}
    </div>
  );
};

interface LedReadoutProps {
  value: number | string;
  ghost: string;
  positionClassName: string;
  highlight?: boolean;
  ariaLabel: string;
  align?: 'center' | 'end';
}

const LedReadout: React.FC<LedReadoutProps> = ({
  value,
  ghost,
  positionClassName,
  highlight = false,
  ariaLabel,
  align = 'end',
}) => {
  const formatted = typeof value === 'number' ? value.toLocaleString('en-US') : value;

  return (
    <div
      aria-label={`${ariaLabel}: ${formatted}`}
      className={`absolute flex items-center ${
        align === 'center' ? 'justify-center' : 'justify-end'
      } overflow-hidden rounded-[4px] bg-[#06120B] border border-[#1B3A23] px-1.5 sm:px-2 shadow-[inset_0_2px_8px_rgba(0,0,0,0.95)] ${positionClassName} ${
        highlight ? 'ring-1 ring-[#FFD60A]/90' : ''
      }`}
    >
      {/* Subtle unlit ghost segments */}
      <span
        aria-hidden="true"
        className="font-mono font-black tracking-tighter text-[#15311E]/75 select-none leading-none text-[clamp(10px,2.4vh,21px)]"
      >
        {ghost}
      </span>

      {/* Live glowing amber-gold LED digits */}
      <span
        className={`absolute inset-y-0 ${
          align === 'center' ? 'inset-x-0 justify-center' : 'right-1.5 sm:right-2 justify-end'
        } flex items-center font-mono font-black tracking-tighter tabular-nums leading-none whitespace-nowrap ${
          typeof value === 'string'
            ? 'text-[clamp(9px,1.9vh,16px)]'
            : 'text-[clamp(11px,2.55vh,22px)]'
        } ${
          highlight
            ? 'text-[#FFF4A3] drop-shadow-[0_0_10px_rgba(255,214,10,1)]'
            : 'text-[#FFD60A] drop-shadow-[0_0_6px_rgba(255,195,0,0.75)]'
        }`}
      >
        {formatted}
      </span>
    </div>
  );
};

export const SlotMachineStage: React.FC<SlotMachineStageProps> = ({
  mediaSlots,
  levelMusicSlots,
  rewardVideos,
  integrations,
  tipLedger,
  playerBalance,
  unlockedLevels,
  musicEnabled,
  musicVolume,
  paidUnlocked,
  onPayUnlocked,
  onSendTip,
  onSpendFromCard,
  onAddCredits,
  onUnlockCard,
  onOpenPlayerDashboard,
  onToggleMusic,
  onChangeMusicVolume,
  onUpdateSlot,
  onUpdateLevelMusic,
  onUpdateRewardVideo,
  onUpdateIntegrations,
  onOpenBackstage,
}) => {
  const [currentLevel, setCurrentLevel] = useState<SlotLevelId>(1);
  const [lastWin, setLastWin] = useState(0);
  const [targetReels, setTargetReels] = useState<[number, number, number]>([0, 1, 2]);
  const [reelSpinning, setReelSpinning] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [justStoppedReels, setJustStoppedReels] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [isWinningLine, setIsWinningLine] = useState(false);
  const [winBannerAmount, setWinBannerAmount] = useState<number | null>(null);
  const [lastMatchedSymbol, setLastMatchedSymbol] = useState<ReelSymbol | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);
  const [addCreditsOpen, setAddCreditsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [rewardPopupOpen, setRewardPopupOpen] = useState(false);
  const [inviteBanner, setInviteBanner] = useState<string | null>(null);

  // Pull the 3 active slot reel portraits for the current level (Level 1, Level 2, or Level 3)
  const symbols = useMemo<ReelSymbol[]>(() => {
    const levelDef = LEVEL_DEFINITIONS[currentLevel - 1];
    return [0, 1, 2].map((idx) => {
      const slot = mediaSlots[makeSlotKey(currentLevel, idx)];
      const fallbackSymbol = DEFAULT_REEL_PORTRAITS[idx];
      const defPoseImg = levelDef?.poses[idx]?.defaultImageSrc;
      const resolvedSrc =
        slot?.photoObjectUrl ||
        (currentLevel === 1 ? fallbackSymbol.src : defPoseImg || fallbackSymbol.src);

      return {
        id: `lvl-${currentLevel}-sym-${idx}`,
        label: slot?.photoObjectUrl
          ? slot.photoFileName || `Level ${currentLevel} Portrait ${idx + 1}`
          : `Level ${currentLevel} · ${fallbackSymbol.label}`,
        src: resolvedSrc,
        multiplier: 50,
      };
    });
  }, [mediaSlots, currentLevel]);

  const spinCountRef = useRef(0);
  const dryStreakRef = useRef(0);

  const activeSkinId: CabinetSkinId = integrations.cabinetSkin || 'classic';
  const skinStyle = SKIN_STYLE_MAP[activeSkinId] || SKIN_STYLE_MAP.classic;
  const customCabinetFrameUrl = mediaSlots[ASSET_KEY_CABINET_FRAME]?.photoObjectUrl || null;
  const tickIntervalRef = useRef<number | null>(null);
  const stopTimersRef = useRef<number[]>([]);
  const bounceTimersRef = useRef<number[]>([]);
  const popupTimerRef = useRef<number | null>(null);

  const liveCredits = Math.round(playerBalance * 1000);
  const anySpinning = reelSpinning[0] || reelSpinning[1] || reelSpinning[2];
  const modalsPaused = tipOpen || addCreditsOpen || adminOpen || rewardPopupOpen || inboxOpen || mapOpen;

  // Featured soundtrack loops continuously across all 20 levels.
  useEffect(() => {
    audioManager.setActiveLevel(currentLevel);
  }, [currentLevel]);

  const clearAllSpinTimers = useCallback(() => {
    if (tickIntervalRef.current !== null) {
      window.clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
    stopTimersRef.current.forEach((id) => window.clearTimeout(id));
    stopTimersRef.current = [];
    bounceTimersRef.current.forEach((id) => window.clearTimeout(id));
    bounceTimersRef.current = [];
    if (popupTimerRef.current !== null) {
      window.clearTimeout(popupTimerRef.current);
      popupTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAllSpinTimers, [clearAllSpinTimers]);

  // Keep indices safe if custom symbol count shrinks
  useEffect(() => {
    setTargetReels(([a, b, c]) => [
      a % symbols.length,
      b % symbols.length,
      c % symbols.length,
    ]);
  }, [symbols.length]);

  const handleOpenAddCredits = () => {
    if (anySpinning) return;
    audioManager.unlock();
    audioManager.playSlotBetClick();
    setAddCreditsOpen(true);
  };

  const handleOpenTip = () => {
    // Never start background music when tapping TIP
    audioManager.setMusicSuppressed(true, 'slot-modal');
    audioManager.stopMusic();
    audioManager.stopPoseVoice();
    audioManager.playSfx('button');
    if (tickIntervalRef.current !== null) {
      window.clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
    setTipOpen(true);
  };

  const handleCloseTip = () => {
    audioManager.playSfx('button');
    setTipOpen(false);
    // Resume tick audio if reels were mid-spin when TIP was opened
    if (anySpinning && tickIntervalRef.current === null) {
      tickIntervalRef.current = window.setInterval(() => {
        audioManager.playSlotSpinTick();
      }, 95);
    }
  };

  const handleSpin = () => {
    if (anySpinning || modalsPaused) return;
    if (liveCredits < SPIN_COST_CREDITS) {
      audioManager.playSfx('mismatch', 0.45);
      setAddCreditsOpen(true);
      return;
    }

    audioManager.unlock();
    audioManager.playSfx('button', 0.6);
    clearAllSpinTimers();

    onSpendFromCard(SPIN_COST_DOLLARS);
    setIsWinningLine(false);
    setWinBannerAmount(null);
    setJustStoppedReels([false, false, false]);
    setReelSpinning([true, true, true]);

    const currentSpinNum = spinCountRef.current + 1;
    spinCountRef.current = currentSpinNum;

    // Determine outcome using Admin Studio Win Frequency (1 in 2..12) & Near-Miss Rate (0..80%)
    // Guarantee spin #1 is a near-miss, and spin #3 is a guaranteed winning match
    const winOneIn = Math.max(2, Math.min(12, Math.round(integrations.winFrequencyOneIn || 3)));
    const nearMissPct = Math.max(0, Math.min(80, Math.round(integrations.nearMissRate ?? 35)));
    const winChance = 1 / winOneIn;
    const isWin =
      currentSpinNum === 3 ||
      (currentSpinNum > 1 && (Math.random() < winChance || dryStreakRef.current >= winOneIn + 1));

    let finalReels: [number, number, number];
    if (isWin) {
      const winnerIdx = currentSpinNum === 3 ? 0 : Math.floor(Math.random() * symbols.length);
      finalReels = [winnerIdx, winnerIdx, winnerIdx];
      dryStreakRef.current = 0;
    } else if (currentSpinNum === 1) {
      // Guaranteed suspenseful near-miss on the very first spin
      const matchIdx = Math.floor(Math.random() * symbols.length);
      const missIdx = (matchIdx + 1 + Math.floor(Math.random() * Math.max(1, symbols.length - 1))) % symbols.length;
      finalReels = [matchIdx, matchIdx, missIdx];
      dryStreakRef.current += 1;
    } else {
      const triggerNearMiss = symbols.length >= 2 && Math.random() < nearMissPct / 100;
      if (triggerNearMiss) {
        // Suspenseful near-miss: Reels 1 & 2 match, Reel 3 lands one symbol off
        const matchIdx = Math.floor(Math.random() * symbols.length);
        const missIdx = (matchIdx + 1 + Math.floor(Math.random() * (symbols.length - 1))) % symbols.length;
        finalReels = [matchIdx, matchIdx, missIdx];
      } else {
        const a = Math.floor(Math.random() * symbols.length);
        const b = (a + 1 + Math.floor(Math.random() * Math.max(1, symbols.length - 1))) % symbols.length;
        const c = Math.floor(Math.random() * symbols.length);
        finalReels = [a, b, a === b && b === c ? (c + 1) % symbols.length : c];
      }
      dryStreakRef.current += 1;
    }

    // Mechanical reel spin tick sound
    tickIntervalRef.current = window.setInterval(() => {
      audioManager.playSlotSpinTick();
    }, 95);

    // Staggered stops: Reel 1 -> Reel 2 -> Reel 3
    REEL_STOP_DELAYS_MS.forEach((delay, idx) => {
      const stopId = window.setTimeout(() => {
        setTargetReels((prev) => {
          const next: [number, number, number] = [...prev];
          next[idx] = finalReels[idx];
          return next;
        });

        setReelSpinning((prev) => {
          const next: [boolean, boolean, boolean] = [...prev];
          next[idx] = false;
          return next;
        });

        setJustStoppedReels((prev) => {
          const next: [boolean, boolean, boolean] = [...prev];
          next[idx] = true;
          return next;
        });

        const clearBounceId = window.setTimeout(() => {
          setJustStoppedReels((prev) => {
            const next: [boolean, boolean, boolean] = [...prev];
            next[idx] = false;
            return next;
          });
        }, 280);
        bounceTimersRef.current.push(clearBounceId);

        audioManager.playSlotReelStop(idx);

        // When Reel 3 locks in, stop spin ticks and evaluate match
        if (idx === 2) {
          if (tickIntervalRef.current !== null) {
            window.clearInterval(tickIntervalRef.current);
            tickIntervalRef.current = null;
          }

          const allMatch =
            finalReels[0] === finalReels[1] && finalReels[1] === finalReels[2];

          if (allMatch) {
            const matchedSymbol = symbols[finalReels[0]] || symbols[0];
            const payout = SPIN_COST_CREDITS * matchedSymbol.multiplier;
            setLastWin(payout);
            setLastMatchedSymbol(matchedSymbol);
            onAddCredits(payout);
            setIsWinningLine(true);
            setWinBannerAmount(payout);
            audioManager.playSfx('victory', 0.72);

            // Launch creator's full-screen vertical match-win popup after brief win highlight
            popupTimerRef.current = window.setTimeout(() => {
              setRewardPopupOpen(true);
            }, 950);
          }
        }
      }, delay);

      stopTimersRef.current.push(stopId);
    });
  };

  return (
    <div
      className={`relative h-full w-full flex items-center justify-center overflow-hidden select-none p-1.5 sm:p-3 transition-colors duration-300 ${skinStyle.backdropClass}`}
    >
      {/* Vertical 3:4 Slot Cabinet Stage locked cleanly inside 100vh with zero outer scroll */}
      <div
        className={`relative h-full max-h-full aspect-[3/4] max-w-full rounded-2xl overflow-hidden border-2 bg-[#120A04] transition-all duration-300 ${
          customCabinetFrameUrl ? 'border-[#FFD60A]/45 shadow-[0_28px_80px_rgba(0,0,0,0.92)]' : skinStyle.frameBorderClass
        }`}
      >
        {/* Cabinet Skin Artwork (Custom Uploaded Frame or Active VIP Preset) */}
        <img
          src={customCabinetFrameUrl || CABINET_IMAGE_SRC}
          alt="Modesty Match 3 Slot Machine"
          draggable={false}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-fill block pointer-events-none transition-all duration-300 ${
            customCabinetFrameUrl ? '' : skinStyle.imageFilterClass
          }`}
        />

        {/* Subtle Atmospheric Skin Tint Overlay */}
        {!customCabinetFrameUrl && skinStyle.overlayClass && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${skinStyle.overlayClass}`}
          />
        )}

        {/* Holiday Candy Cane Festive Border Accent */}
        {!customCabinetFrameUrl && skinStyle.candyStripe && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl ring-[6px] ring-inset ring-white/0"
            style={{
              background:
                'repeating-linear-gradient(45deg, rgba(220,38,38,0.9) 0px, rgba(220,38,38,0.9) 10px, rgba(255,255,255,0.95) 10px, rgba(255,255,255,0.95) 20px)',
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              padding: '6px',
            }}
          />
        )}

        {/* TOP-LEFT MENU BUTTON -> Opens Creator Inbox */}
        <button
          type="button"
          onClick={() => {
            audioManager.playSfx('button');
            audioManager.setMusicSuppressed(true, 'slot-modal');
            audioManager.stopMusic();
            setInboxOpen(true);
          }}
          aria-label="Open Creator Inbox"
          title="Creator Inbox"
          className="absolute left-[4.8%] top-[3.1%] w-[8.6%] h-[6.4%] rounded-full cursor-pointer transition-transform active:scale-90 hover:ring-2 hover:ring-[#FFD60A]/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD60A] z-30"
        />

        {/* TOP-RIGHT SETTINGS GEAR BUTTON -> Opens PIN-locked Admin Studio + Music Mute/Volume */}
        <button
          type="button"
          onClick={() => {
            audioManager.playSfx('button');
            setAdminOpen(true);
          }}
          aria-label="Open Admin Studio and Audio Controls"
          title="Settings & Admin Studio (PIN: 1234)"
          className="absolute left-[86.5%] top-[3.1%] w-[8.6%] h-[6.4%] rounded-full cursor-pointer transition-transform active:scale-90 hover:ring-2 hover:ring-[#FFD60A]/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD60A] z-30"
        />

        {/* COMPACT 20-LEVEL PROGRESSION INDICATOR + MAP LAUNCHER */}
        <div
          aria-label={`Current Level ${currentLevel} of ${TOTAL_LEVELS}`}
          className="absolute left-1/2 -translate-x-1/2 top-[27.0%] z-30 inline-flex items-center gap-0.5 px-1 py-0.5 rounded-full bg-black/75 border border-[#E7BA5A]/80 backdrop-blur-xs shadow-[0_4px_14px_rgba(0,0,0,0.75)]"
        >
          <button
            type="button"
            disabled={anySpinning || currentLevel <= 1}
            onClick={() => {
              if (anySpinning || currentLevel <= 1) return;
              audioManager.playSlotBetClick();
              setIsWinningLine(false);
              setWinBannerAmount(null);
              setCurrentLevel((prev) => Math.max(1, prev - 1));
            }}
            aria-label="Previous level"
            className="w-5 h-5 rounded-full flex items-center justify-center text-white/80 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            disabled={anySpinning}
            onClick={() => {
              audioManager.playSfx('button');
              setMapOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-b from-[#FFE89C] to-[#C88A16] text-[#1A0D02] text-[9.5px] font-black uppercase tracking-wider shadow-[0_0_8px_rgba(255,214,10,0.65)] cursor-pointer active:scale-95 whitespace-nowrap"
          >
            <MapIcon className="w-2.5 h-2.5 shrink-0" />
            <span>
              LVL {currentLevel}/{TOTAL_LEVELS}
            </span>
          </button>

          <button
            type="button"
            disabled={anySpinning || currentLevel >= TOTAL_LEVELS}
            onClick={() => {
              if (anySpinning || currentLevel >= TOTAL_LEVELS) return;
              audioManager.playSlotBetClick();
              setIsWinningLine(false);
              setWinBannerAmount(null);
              setCurrentLevel((prev) => Math.min(TOTAL_LEVELS, prev + 1));
            }}
            aria-label="Next level"
            className="w-5 h-5 rounded-full flex items-center justify-center text-white/80 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 3 VERTICAL SPINNING REEL WINDOWS */}
        <SlotReel
          reelId={0}
          symbols={symbols}
          targetIndex={targetReels[0]}
          spinning={reelSpinning[0]}
          paused={modalsPaused}
          winning={isWinningLine}
          justStopped={justStoppedReels[0]}
          positionClassName="left-[16.9%] top-[31.9%] w-[20.3%] h-[30.6%]"
        />
        <SlotReel
          reelId={1}
          symbols={symbols}
          targetIndex={targetReels[1]}
          spinning={reelSpinning[1]}
          paused={modalsPaused}
          winning={isWinningLine}
          justStopped={justStoppedReels[1]}
          positionClassName="left-[40.0%] top-[31.9%] w-[20.2%] h-[30.6%]"
        />
        <SlotReel
          reelId={2}
          symbols={symbols}
          targetIndex={targetReels[2]}
          spinning={reelSpinning[2]}
          paused={modalsPaused}
          winning={isWinningLine}
          justStopped={justStoppedReels[2]}
          positionClassName="left-[63.1%] top-[31.9%] w-[20.2%] h-[30.6%]"
        />

        {/* WINNING PAYLINE CELEBRATION OVERLAY */}
        {isWinningLine && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-[47.1%] -translate-y-1/2 h-1 bg-gradient-to-r from-[#00D632] via-[#FFD60A] to-[#00D632] shadow-[0_0_22px_rgba(255,214,10,1)] z-30"
            />
            {winBannerAmount !== null && (
              <div className="pointer-events-none absolute inset-x-0 top-[27.5%] flex justify-center z-40">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#064E3B] via-[#00A827] to-[#064E3B] border-2 border-[#FFD60A] shadow-[0_6px_26px_rgba(0,0,0,0.85)] animate-bounce">
                  <Sparkles className="w-3.5 h-3.5 text-[#FFD60A]" />
                  <span className="text-[clamp(10px,1.8vh,14px)] font-black uppercase tracking-wider text-white tabular-nums">
                    Match 3! +{winBannerAmount.toLocaleString('en-US')}
                  </span>
                </div>
              </div>
            )}
          </>
        )}

        {/* LOW CREDITS TOP-UP PILL */}
        {!anySpinning && liveCredits < SPIN_COST_CREDITS && (
          <div className="absolute inset-x-0 top-[63.4%] flex justify-center z-40">
            <button
              type="button"
              onClick={handleOpenAddCredits}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#FFC300] via-[#FFD60A] to-[#FFC300] border border-white/80 text-[#081C38] text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-[0_6px_20px_rgba(0,0,0,0.85)] cursor-pointer active:scale-95"
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Add Credits ($20 = 20,000)</span>
            </button>
          </div>
        )}

        {/* REPLACEMENT LABEL OVERLAYS FOR BAKED-IN "BET" -> "LEVEL" AND "COINS" -> "CREDITS" */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[13.6%] top-[68.3%] w-[15.4%] h-[3.4%] flex items-center justify-center rounded-[4px] bg-gradient-to-b from-[#0C4F30] to-[#06311D] border border-[#E7BA5A]/70 shadow-sm z-20"
        >
          <span className="font-black uppercase tracking-wider text-[#F9DF7B] text-[clamp(8px,1.45vh,12px)] leading-none">
            LEVEL
          </span>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[58.5%] top-[68.3%] w-[24.8%] h-[3.4%] flex items-center justify-center rounded-[4px] bg-gradient-to-b from-[#0C4F30] to-[#06311D] border border-[#E7BA5A]/70 shadow-sm z-20"
        >
          <span className="font-black uppercase tracking-wider text-[#F9DF7B] text-[clamp(8px,1.45vh,12px)] leading-none">
            CREDITS
          </span>
        </div>

        {/* DIGITAL DARK GREEN LED READOUTS: LEVEL | WIN | CREDITS */}
        <LedReadout
          value={`${currentLevel} / ${TOTAL_LEVELS}`}
          ghost=""
          align="center"
          ariaLabel="LEVEL"
          positionClassName="left-[13.6%] top-[73.0%] w-[15.4%] h-[4.9%] z-10"
        />
        <LedReadout
          value={lastWin}
          ghost="88,888"
          ariaLabel="WIN"
          highlight={isWinningLine}
          positionClassName="left-[33.0%] top-[73.0%] w-[21.0%] h-[4.9%] z-10"
        />
        <LedReadout
          value={liveCredits}
          ghost="888,888"
          ariaLabel="CREDITS"
          highlight={isWinningLine}
          positionClassName="left-[58.5%] top-[73.0%] w-[24.8%] h-[4.9%] z-10"
        />

        {/* SMOOTH BRUSHED-GOLD CONTROL DECK RESURFACING LAYER (completely hides old baked-in gold button rings) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[10.8%] right-[10.8%] top-[82.6%] h-[12.6%] rounded-b-[10px] bg-[linear-gradient(180deg,#C59328_0%,#E0B648_16%,#F3D578_44%,#DFB442_76%,#B78520_100%)] shadow-[inset_0_2px_6px_rgba(92,62,8,0.45),inset_0_-3px_6px_rgba(104,70,10,0.5)] z-20"
          style={{
            WebkitMaskImage:
              'linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%)',
            maskImage:
              'linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%)',
          }}
        >
          {/* Soft center warm overhead metallic sheen matching the gold cabinet */}
          <div
            aria-hidden="true"
            className="w-full h-full bg-[radial-gradient(ellipse_at_50%_38%,rgba(255,248,205,0.42)_0%,rgba(255,232,150,0.08)_55%,transparent_80%)]"
          />
        </div>

        {/* LEFT THICK SILVER CHROME BEZEL + 3D RAISED BLUE PLUNGER: ADD CREDITS */}
        <div
          className="absolute left-[11.6%] top-[84.3%] w-[21.4%] h-[9.2%] rounded-[999px] p-[clamp(6px,1.2vh,10px)] bg-[conic-gradient(from_210deg,#FFFFFF_0deg,#94A3B8_38deg,#FFFFFF_78deg,#475569_132deg,#E2E8F0_178deg,#1E293B_226deg,#CBD5E1_272deg,#FFFFFF_318deg,#FFFFFF_360deg)] ring-[1px] ring-[#4A3208]/60 shadow-[inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-3px_4px_rgba(15,23,42,0.88)] z-30 flex items-stretch justify-stretch"
        >
          <div className="w-full h-full rounded-[999px] overflow-hidden bg-[#070B12] p-[2.5px] shadow-[inset_0_4px_7px_rgba(0,0,0,0.98),inset_0_-1px_2px_rgba(255,255,255,0.22)] flex">
            <button
              type="button"
              onClick={handleOpenAddCredits}
              disabled={anySpinning || modalsPaused}
              aria-label="Add Credits via PayPal or Visa Gift Card"
              title="Add Credits ($20.00 = 20,000 Credits)"
              className={`relative w-full h-full rounded-[999px] overflow-hidden bg-[linear-gradient(180deg,#64CCFF_0%,#0EA5E9_30%,#026AA2_74%,#063E62_100%)] border-t border-white/85 shadow-[0_3.5px_0_#03253B,0_5px_9px_rgba(0,0,0,0.78),inset_0_2px_4px_rgba(255,255,255,0.68),inset_0_-3px_5px_rgba(2,28,46,0.7)] flex flex-col items-center justify-center leading-none cursor-pointer transition-all duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD60A] ${
                anySpinning || modalsPaused
                  ? 'opacity-70 cursor-not-allowed'
                  : 'hover:brightness-110 active:translate-y-[3px] active:shadow-[0_1px_0_#03253B,0_2px_4px_rgba(0,0,0,0.78),inset_0_2px_5px_rgba(0,0,0,0.48)]'
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[12%] top-[6%] h-[42%] rounded-full bg-gradient-to-b from-white/62 via-white/22 to-transparent"
              />
              <span className="relative z-10 text-[clamp(7.5px,1.25vh,10.5px)] font-black uppercase tracking-tight text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.92)]">
                ADD
              </span>
              <span className="relative z-10 text-[clamp(7.5px,1.25vh,10.5px)] font-black uppercase tracking-tight text-[#FFF3B0] drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.92)]">
                CREDITS
              </span>
            </button>
          </div>
        </div>

        {/* CENTER THICK SILVER CHROME BEZEL + 3D RAISED RED PLUNGER: SPIN */}
        <div
          className="absolute left-[35.3%] top-[83.1%] w-[29.4%] h-[11.2%] rounded-[999px] p-[clamp(7px,1.35vh,11px)] bg-[conic-gradient(from_210deg,#FFFFFF_0deg,#94A3B8_38deg,#FFFFFF_78deg,#475569_132deg,#E2E8F0_178deg,#1E293B_226deg,#CBD5E1_272deg,#FFFFFF_318deg,#FFFFFF_360deg)] ring-[1px] ring-[#4A3208]/65 shadow-[inset_0_2px_3px_rgba(255,255,255,0.96),inset_0_-3px_5px_rgba(15,23,42,0.9)] z-30 flex items-stretch justify-stretch"
        >
          <div className="w-full h-full rounded-[999px] overflow-hidden bg-[#140505] p-[2.5px] shadow-[inset_0_4px_8px_rgba(0,0,0,0.98),inset_0_-1px_2px_rgba(255,255,255,0.2)] flex">
            <button
              type="button"
              onClick={handleSpin}
              disabled={anySpinning || modalsPaused || liveCredits < SPIN_COST_CREDITS}
              aria-label={anySpinning ? 'Reels spinning' : 'Spin reels'}
              title={anySpinning ? 'Spinning...' : 'Spin! (100 Credits)'}
              className={`relative w-full h-full rounded-[999px] overflow-hidden bg-[linear-gradient(180deg,#FF7070_0%,#EF1C1C_30%,#B91010_74%,#730808_100%)] border-t border-white/85 shadow-[0_4.5px_0_#440404,0_6px_11px_rgba(0,0,0,0.82),inset_0_2px_5px_rgba(255,255,255,0.7),inset_0_-4px_6px_rgba(55,0,0,0.7)] flex items-center justify-center cursor-pointer transition-all duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD60A] ${
                anySpinning || modalsPaused || liveCredits < SPIN_COST_CREDITS
                  ? 'opacity-75 cursor-not-allowed'
                  : 'hover:brightness-110 active:translate-y-[3.5px] active:shadow-[0_1px_0_#440404,0_2px_4px_rgba(0,0,0,0.82),inset_0_2px_6px_rgba(0,0,0,0.52)] animate-[slotButtonGlow_2.2s_ease-in-out_infinite]'
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[11%] top-[6%] h-[42%] rounded-full bg-gradient-to-b from-white/68 via-white/24 to-transparent"
              />
              <span className="relative z-10 text-[clamp(14px,2.55vh,22px)] font-black uppercase tracking-[0.06em] text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.92)]">
                SPIN
              </span>
            </button>
          </div>
        </div>

        {/* RIGHT THICK SILVER CHROME BEZEL + 3D RAISED BLUE PLUNGER: TIP */}
        <div
          className="absolute left-[67.0%] top-[84.3%] w-[21.4%] h-[9.2%] rounded-[999px] p-[clamp(6px,1.2vh,10px)] bg-[conic-gradient(from_210deg,#FFFFFF_0deg,#94A3B8_38deg,#FFFFFF_78deg,#475569_132deg,#E2E8F0_178deg,#1E293B_226deg,#CBD5E1_272deg,#FFFFFF_318deg,#FFFFFF_360deg)] ring-[1px] ring-[#4A3208]/60 shadow-[inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-3px_4px_rgba(15,23,42,0.88)] z-30 flex items-stretch justify-stretch"
        >
          <div className="w-full h-full rounded-[999px] overflow-hidden bg-[#070B12] p-[2.5px] shadow-[inset_0_4px_7px_rgba(0,0,0,0.98),inset_0_-1px_2px_rgba(255,255,255,0.22)] flex">
            <button
              type="button"
              onClick={handleOpenTip}
              aria-label="Open tip slider"
              title="Send a tip to the creator"
              className="relative w-full h-full rounded-[999px] overflow-hidden bg-[linear-gradient(180deg,#64CCFF_0%,#0EA5E9_30%,#026AA2_74%,#063E62_100%)] border-t border-white/85 shadow-[0_3.5px_0_#03253B,0_5px_9px_rgba(0,0,0,0.78),inset_0_2px_4px_rgba(255,255,255,0.68),inset_0_-3px_5px_rgba(2,28,46,0.7)] flex items-center justify-center cursor-pointer transition-all duration-100 hover:brightness-110 active:translate-y-[3px] active:shadow-[0_1px_0_#03253B,0_2px_4px_rgba(0,0,0,0.78),inset_0_2px_5px_rgba(0,0,0,0.48)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00D632]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[12%] top-[6%] h-[42%] rounded-full bg-gradient-to-b from-white/62 via-white/22 to-transparent"
              />
              <span className="relative z-10 text-[clamp(11px,2.0vh,17px)] font-black uppercase tracking-[0.06em] text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.92)]">
                TIP
              </span>
            </button>
          </div>
        </div>

        {/* PAYPAL CREDIT TOP-UP MODAL ($20.00 = 20,000 Credits) */}
        <AddCreditsModal
          open={addCreditsOpen}
          onClose={() => setAddCreditsOpen(false)}
          currentBalanceDollars={playerBalance}
          paypalUrl={integrations.paypalInput || integrations.bossLadyPaypalUrl}
          onAddCredits={(credits) => {
            audioManager.playCashRegisterChaChing();
            onAddCredits(credits);
          }}
        />

        {/* INTERACTIVE FINGER-SLIDING "$" TIP SCALE OVERLAY */}
        {tipOpen && (
          <TipScaleModal
            creatorName="Maya"
            playerCredits={liveCredits}
            integrations={integrations}
            onSendTip={onSendTip}
            onClose={handleCloseTip}
          />
        )}

        {/* FULL-SCREEN VERTICAL MATCH-WIN POPUP (PINK HOUSECOAT BLURRED WHILE MUSIC PLAYS -> $9.99 TALK / $5.99 CHAT) */}
        {rewardPopupOpen && (
          <LevelPaywallPopup
            level={currentLevel}
            winAmount={winBannerAmount ?? lastWin}
            creatorName="Maya"
            thumbnailUrl={
              mediaSlots[makeLevelThumbKey(currentLevel)]?.photoObjectUrl ||
              DEFAULT_WIN_PREVIEW_IMAGE
            }
            thumbnailLabel={
              mediaSlots[makeLevelThumbKey(currentLevel)]?.photoFileName ||
              `Level ${currentLevel} Preview`
            }
            blurBeforeUnlock={Boolean(
              integrations.levelThumbBlur?.[currentLevel] ?? currentLevel === 3
            )}
            videoSlot={rewardVideos[currentLevel]}
            integrations={integrations}
            playerBalance={playerBalance}
            onSpendFromCard={onSpendFromCard}
            onUnlockCard={onUnlockCard}
            onOpenPlayerDashboard={onOpenPlayerDashboard}
            onPaymentUnlocked={() => {
              onPayUnlocked();
            }}
            onAdvanceNextLevel={(nextLvl) => {
              setRewardPopupOpen(false);
              setIsWinningLine(false);
              setWinBannerAmount(null);
              if (nextLvl !== currentLevel) {
                audioManager.playSfx('match', 0.65);
                setCurrentLevel(nextLvl);
                setTargetReels([0, 1, 2]);
              }
            }}
            onClose={() => {
              setRewardPopupOpen(false);
              setIsWinningLine(false);
            }}
          />
        )}

        {/* PIN-LOCKED ADMIN STUDIO (PIN: 1234) + QUICK PLAYER MUSIC MUTE/VOLUME */}
        {adminOpen && (
          <AdminStudioModal
            mediaSlots={mediaSlots}
            levelMusicSlots={levelMusicSlots}
            rewardVideos={rewardVideos}
            integrations={integrations}
            musicEnabled={musicEnabled}
            musicVolume={musicVolume}
            onToggleMusic={onToggleMusic}
            onChangeMusicVolume={onChangeMusicVolume}
            onUpdateSlot={onUpdateSlot}
            onUpdateLevelMusic={onUpdateLevelMusic}
            onUpdateRewardVideo={onUpdateRewardVideo}
            onUpdateIntegrations={onUpdateIntegrations}
            onClose={() => setAdminOpen(false)}
          />
        )}
        {/* 20-LEVEL BLURRED PROGRESSION MAP MODAL */}
        {mapOpen && (
          <ProgressionMapModal
            currentLevel={currentLevel}
            unlockedLevels={unlockedLevels}
            mediaSlots={mediaSlots}
            unlockPrice={integrations.defaultUnlockPrice || 9.99}
            playerBalance={playerBalance}
            onSelectLevel={(lvl, isUnlocked) => {
              audioManager.playSfx('button');
              setMapOpen(false);
              setIsWinningLine(false);
              setWinBannerAmount(null);
              setCurrentLevel(lvl);
              setTargetReels([0, 1, 2]);
              if (!isUnlocked) {
                setRewardPopupOpen(true);
              }
            }}
            onClose={() => setMapOpen(false)}
          />
        )}

        {/* CREATOR INBOX (LAS VEGAS CASINO LOUNGE) */}
        {inboxOpen && (
          <CreatorInboxScreen
            mediaSlots={mediaSlots}
            levelMusicSlots={levelMusicSlots}
            rewardVideos={rewardVideos}
            integrations={integrations}
            tipLedger={tipLedger}
            musicEnabled={musicEnabled}
            musicVolume={musicVolume}
            onToggleMusic={onToggleMusic}
            onChangeMusicVolume={onChangeMusicVolume}
            onUpdateSlot={onUpdateSlot}
            onUpdateLevelMusic={onUpdateLevelMusic}
            onUpdateRewardVideo={onUpdateRewardVideo}
            onUpdateIntegrations={onUpdateIntegrations}
            onJumpToGameInvite={(message) => {
              setInboxOpen(false);
              setInviteBanner(message);
              window.setTimeout(() => setInviteBanner(null), 5500);
            }}
            onClose={() => setInboxOpen(false)}
          />
        )}

        {/* LIVE IN-APP GAME INVITE NOTIFICATION */}
        {inviteBanner && (
          <div
            role="status"
            className="absolute inset-x-3 top-[11%] z-[90] rounded-2xl border-2 border-[#4ADE80] bg-gradient-to-r from-[#064E3B]/95 via-[#059669]/95 to-[#064E3B]/95 px-3 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.85),0_0_24px_rgba(74,222,128,0.55)] flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-[#FFD60A] shrink-0" />
              <div className="min-w-0">
                <p className="text-[10.5px] font-black text-white leading-tight truncate">
                  {inviteBanner}
                </p>
                <p className="text-[9px] text-[#D1FAE5] font-semibold leading-tight">
                  MODESTY MATCH 3 · Level {currentLevel} Ready
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInviteBanner(null)}
              className="px-2 py-1 rounded-full bg-[#FFE68F] text-[#1A0D02] text-[9px] font-black uppercase shrink-0 cursor-pointer"
            >
              Play
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
