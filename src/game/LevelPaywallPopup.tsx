import React, { useEffect, useRef, useState } from 'react';
import {
  CreditCard,
  ExternalLink,
  Lock,
  MessageCircle,
  PhoneCall,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { audioManager } from './audio';
import {
  TOTAL_LEVELS,
  getLevelDef,
  normalizeTipUrl,
  type CreatorIntegrations,
  type RewardVideoSlot,
  type SlotLevelId,
} from './creatorConfigStore';
import {
  DEFAULT_WIN_PREVIEW_IMAGE,
  formatUsd,
  type UnlockActionType,
} from './playerCardStore';

interface LevelPaywallPopupProps {
  level: SlotLevelId;
  winAmount: number;
  creatorName?: string;
  thumbnailUrl?: string;
  thumbnailLabel?: string;
  blurBeforeUnlock?: boolean;
  videoSlot?: RewardVideoSlot;
  integrations: CreatorIntegrations;
  playerBalance: number;
  onSpendFromCard: (amount: number) => boolean;
  onUnlockCard: (payload: {
    level: SlotLevelId;
    creatorName: string;
    portraitUrl: string;
    unlockType: UnlockActionType;
    amountPaid: number;
  }) => void;
  onPaymentUnlocked: (level: SlotLevelId) => void;
  onAdvanceNextLevel: (nextLevel: SlotLevelId) => void;
  onOpenPlayerDashboard?: () => void;
  onClose: () => void;
}

function formatCallDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const LevelPaywallPopup: React.FC<LevelPaywallPopupProps> = ({
  level,
  winAmount,
  creatorName = 'Maya',
  thumbnailUrl,
  thumbnailLabel,
  videoSlot,
  integrations,
  playerBalance,
  onSpendFromCard,
  onUnlockCard,
  onPaymentUnlocked,
  onAdvanceNextLevel,
  onClose,
}) => {
  // Level 1 opens directly to the single full-screen video player + "TAP TO TALK TO MAYA".
  // Levels 2–20 start strictly locked behind confirmed tip payment.
  const isDemoLevel = level === 1;
  const [unlocked, setUnlocked] = useState(isDemoLevel);
  const [unlockMode, setUnlockMode] = useState<UnlockActionType | null>(isDemoLevel ? 'talk' : null);
  const [paidSource, setPaidSource] = useState<'card' | 'external' | null>(isDemoLevel ? 'card' : null);
  const [pendingExternal, setPendingExternal] = useState<{
    mode: UnlockActionType;
    price: number;
  } | null>(null);
  const [videoMuted, setVideoMuted] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const talkPrice = integrations.talkPrice > 0 ? integrations.talkPrice : 9.99;
  const chatPrice = integrations.chatPrice > 0 ? integrations.chatPrice : 5.99;
  const levelDef = getLevelDef(level);

  const previewSrc =
    thumbnailUrl ||
    (level === 1 ? DEFAULT_WIN_PREVIEW_IMAGE : levelDef.poses[0]?.defaultImageSrc) ||
    DEFAULT_WIN_PREVIEW_IMAGE;

  const activeVideoUrl = videoSlot?.objectUrl || null;
  const hasUploadedVideo = Boolean(activeVideoUrl);

  const nextLevel: SlotLevelId = level < TOTAL_LEVELS ? level + 1 : TOTAL_LEVELS;
  const phoneDigits = (integrations.level3PhoneInput || '+15164538305').replace(/[^\d+]/g, '') || '+15164538305';
  const telHref = `tel:${phoneDigits}`;

  const cashAppUrl = normalizeTipUrl('cashapp', integrations.cashAppInput || '');
  const venmoUrl = normalizeTipUrl('venmo', integrations.venmoInput || '');

  // Keep background music suppressed while the full-screen video player is active
  useEffect(() => {
    const shouldDip = unlocked && hasUploadedVideo;
    audioManager.setMusicSuppressed(shouldDip, 'mp4-video-active');
    return () => {
      audioManager.setMusicSuppressed(false, 'mp4-video-active');
    };
  }, [unlocked, hasUploadedVideo]);

  // Autoplay the uploaded MP4 immediately (fall back to muted if browser blocks unmuted autoplay)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeVideoUrl || !unlocked) return;
    video.currentTime = 0;
    video.muted = false;
    void video
      .play()
      .then(() => {
        setVideoMuted(false);
      })
      .catch(() => {
        video.muted = true;
        setVideoMuted(true);
        void video.play().catch(() => {});
      });
  }, [activeVideoUrl, unlocked]);

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !videoMuted;
    video.muted = nextMuted;
    setVideoMuted(nextMuted);
    if (!nextMuted && video.paused) {
      void video.play().catch(() => {});
    }
  };

  // Live call duration ticker for unlocked Talk mode on Levels 2–20
  useEffect(() => {
    if (!unlocked || unlockMode !== 'talk' || isDemoLevel) return;
    setCallSeconds(0);
    const id = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [unlocked, unlockMode, isDemoLevel]);

  const finalizeUnlock = (mode: UnlockActionType, price: number, source: 'card' | 'external') => {
    audioManager.playCashRegisterChaChing();
    setUnlockMode(mode);
    setPaidSource(source);
    setPendingExternal(null);
    setUnlocked(true);
    onUnlockCard({
      level,
      creatorName,
      portraitUrl: previewSrc,
      unlockType: mode,
      amountPaid: price,
    });
    onPaymentUnlocked(level);

    // Auto-advance directly into the next level after confirmed tip payment
    window.setTimeout(() => {
      onAdvanceNextLevel(nextLevel);
    }, 1100);
  };

  const handleSelectOption = (mode: UnlockActionType) => {
    const price = mode === 'talk' ? talkPrice : chatPrice;
    if (playerBalance >= price) {
      const ok = onSpendFromCard(price);
      if (ok) {
        finalizeUnlock(mode, price, 'card');
        return;
      }
    }
    audioManager.playSfx('button');
    setPendingExternal({ mode, price });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Level ${level} Full-Screen Vertical Win Video`}
      className="fixed inset-0 z-[80] w-screen h-screen bg-black overflow-hidden flex items-center justify-center select-none"
    >
      {/* True Full-Screen Vertical Win Video Layout */}
      {isDemoLevel ? (
        <div className="relative w-full h-full max-w-[440px] flex flex-col bg-[#070506] overflow-hidden shadow-[0_0_90px_rgba(0,0,0,0.95)]">
          {/* Top Video Viewport (full video visible, captions & graphics unobstructed) */}
          <div className="relative flex-1 min-h-0 w-full bg-black overflow-hidden">
            {activeVideoUrl ? (
              <video
                ref={videoRef}
                src={activeVideoUrl}
                playsInline
                autoPlay
                loop
                muted={videoMuted}
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <img
                src={previewSrc}
                alt={thumbnailLabel || `${creatorName} Level ${level} vertical preview`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center brightness-[0.92]"
              />
            )}

            {/* Subtle Top Scrim for Floating Controls */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/75 to-transparent"
            />

            {/* Top Floating Controls Bar */}
            <div className="absolute inset-x-0 top-0 z-20 px-3.5 pt-3 flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/70 border border-[#E7BA5A]/75 backdrop-blur-md w-fit">
                <Unlock className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                <span className="text-[11px] font-black uppercase tracking-wider text-[#FFE8B0] whitespace-nowrap">
                  VIP Match Win
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {hasUploadedVideo && (
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={videoMuted ? 'Unmute video' : 'Mute video'}
                    className="w-9 h-9 rounded-full bg-black/70 border border-white/25 backdrop-blur-md flex items-center justify-center text-white cursor-pointer active:scale-95"
                  >
                    {videoMuted ? (
                      <VolumeX className="w-4 h-4 text-[#FFD60A]" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#4ADE80]" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playSfx('button');
                    onClose();
                  }}
                  aria-label="Close win screen"
                  className="w-9 h-9 rounded-full bg-black/70 border border-white/25 backdrop-blur-md flex items-center justify-center text-white cursor-pointer active:scale-95"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Single Direct Action Bar Directly Underneath the Video */}
          <div className="shrink-0 px-3.5 pt-3 pb-4 bg-gradient-to-b from-[#0A0806] to-black border-t border-[#E7BA5A]/35">
            <a
              href={telHref}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#00D632] via-[#10B981] to-[#059669] hover:brightness-105 text-white shadow-[0_0_32px_rgba(16,185,129,0.85)] flex flex-col items-center justify-center text-center cursor-pointer animate-pulse transition-transform active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-2 text-base font-black uppercase tracking-wider">
                <PhoneCall className="w-5 h-5 shrink-0 fill-current" />
                <span>TAP TO TALK TO MAYA</span>
              </span>
              <span className="text-[10.5px] font-semibold text-[#ECFDF5] mt-0.5 tracking-wide">
                See if you made the first 100 founding VIP members
              </span>
            </a>
          </div>
        </div>
      ) : (
      <div className="relative w-full h-full sm:w-auto sm:h-full sm:aspect-[9/16] max-w-full bg-[#090507] overflow-hidden shadow-[0_0_90px_rgba(0,0,0,0.95)]">
        {/* Background Full-Screen 9:16 MP4 Video OR Clean Vertical Placeholder */}
        {unlocked && hasUploadedVideo && activeVideoUrl ? (
          <video
            ref={videoRef}
            src={activeVideoUrl}
            playsInline
            autoPlay
            loop
            muted={videoMuted}
            className="absolute inset-0 w-full h-full object-cover object-center bg-black"
          />
        ) : (
          <img
            src={previewSrc}
            alt={thumbnailLabel || `${creatorName} Level ${level} vertical preview`}
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover object-center ${
              unlocked ? 'brightness-[0.92]' : 'blur-[8px] scale-105 brightness-[0.65]'
            }`}
          />
        )}

        {/* Top & Bottom Contrast Gradients */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/85 via-black/40 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/95 via-black/72 to-transparent"
        />

        {/* Top Floating Controls Bar */}
        <div className="absolute inset-x-0 top-0 z-20 px-4 pt-4 flex items-center justify-between gap-2">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/70 border border-[#E7BA5A]/75 backdrop-blur-md w-fit">
              {unlocked ? (
                <Unlock className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[#FFD60A] shrink-0" />
              )}
              <span className="text-[11px] font-black uppercase tracking-wider text-[#FFE8B0] whitespace-nowrap">
                {unlocked
                  ? unlockMode === 'talk'
                    ? `Live 1-on-1 Call · ${formatCallDuration(callSeconds)}`
                    : `Level ${level} / ${TOTAL_LEVELS}`
                  : `Level ${level} / ${TOTAL_LEVELS} Locked`}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 text-[10.5px] font-bold text-white/90 pl-1 tabular-nums">
              <span className="text-[#FFD60A]">+{winAmount.toLocaleString('en-US')} Coins</span>
              <span className="text-white/40">•</span>
              <span className="inline-flex items-center gap-1 text-[#86EFAC]">
                <CreditCard className="w-3 h-3" />
                Big Tipz: {formatUsd(playerBalance)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {unlocked && hasUploadedVideo && (
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={videoMuted ? 'Unmute video' : 'Mute video'}
                className="w-9 h-9 rounded-full bg-black/70 border border-white/25 backdrop-blur-md flex items-center justify-center text-white cursor-pointer active:scale-95"
              >
                {videoMuted ? (
                  <VolumeX className="w-4 h-4 text-[#FFD60A]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#4ADE80]" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                onClose();
              }}
              aria-label="Close win screen"
              className="w-9 h-9 rounded-full bg-black/70 border border-white/25 backdrop-blur-md flex items-center justify-center text-white cursor-pointer active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* BOTTOM ACTION STACK */}
        <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-6 pt-3 space-y-2.5">
          {!unlocked ? (
            /* LEVELS 2–20: Hard Paywall Lock — requires confirmed tip before advancing */
            <div className="space-y-2.5">
              {pendingExternal ? (
                <div className="rounded-2xl bg-[#140D08]/95 border border-[#E7BA5A]/70 backdrop-blur-md p-3.5 space-y-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.85)]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-black text-[#FFE8B0]">
                        Complete {formatUsd(pendingExternal.price)} via Venmo or Cash App
                      </p>
                      <p className="text-[10.5px] text-white/70 mt-0.5">
                        Big Tipz balance ({formatUsd(playerBalance)}) is below{' '}
                        {formatUsd(pendingExternal.price)}. Pay directly to unblur now.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingExternal(null)}
                      className="text-white/60 hover:text-white cursor-pointer"
                      aria-label="Back to options"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {cashAppUrl ? (
                      <a
                        href={cashAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 rounded-xl bg-[#00D632]/20 border border-[#00D632]/70 text-[#86EFAC] text-[11px] font-black flex items-center justify-center gap-1"
                      >
                        <span>Cash App</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <div className="h-9 rounded-xl bg-white/5 border border-white/15 text-white/50 text-[10px] font-bold flex items-center justify-center">
                        Cash App Payout
                      </div>
                    )}
                    {venmoUrl ? (
                      <a
                        href={venmoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 rounded-xl bg-[#008CFF]/20 border border-[#60A5FA]/70 text-[#BFDBFE] text-[11px] font-black flex items-center justify-center gap-1"
                      >
                        <span>Venmo</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <div className="h-9 rounded-xl bg-white/5 border border-white/15 text-white/50 text-[10px] font-bold flex items-center justify-center">
                        Venmo Payout
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      finalizeUnlock(pendingExternal.mode, pendingExternal.price, 'external')
                    }
                    className="w-full h-11 rounded-xl bg-gradient-to-r from-[#F5C56B] via-[#00D632] to-[#F5C56B] text-[#052E16] text-xs font-black uppercase tracking-wider cursor-pointer active:scale-[0.98]"
                  >
                    Payment Sent — Unlock &amp; Auto-Advance
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleSelectOption('talk')}
                    className="w-full h-13 rounded-2xl bg-gradient-to-r from-[#059669] via-[#00D632] to-[#059669] border-2 border-[#FFF3B0] text-[#052E16] shadow-[0_0_24px_rgba(0,214,50,0.65)] flex items-center justify-center gap-2.5 px-4 cursor-pointer active:scale-[0.98]"
                  >
                    <PhoneCall className="w-5 h-5 shrink-0 fill-current" />
                    <span className="text-[14.5px] font-black tracking-tight">
                      Pay {formatUsd(talkPrice)} to Unlock Level {nextLevel}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectOption('chat')}
                    className="w-full h-12 rounded-2xl bg-black/82 hover:bg-black/90 border-2 border-[#E7BA5A] text-[#FFE8B0] backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.75)] flex items-center justify-center gap-2.5 px-4 cursor-pointer active:scale-[0.98]"
                  >
                    <MessageCircle className="w-4.5 h-4.5 shrink-0 text-[#FFD60A]" />
                    <span className="text-[14px] font-black tracking-tight">
                      Pay {formatUsd(chatPrice)} to Chat &amp; Advance
                    </span>
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-full bg-black/75 border border-[#4ADE80]/60 backdrop-blur-md text-[10.5px] font-bold text-[#86EFAC]">
                <span>
                  {paidSource === 'card'
                    ? `Paid from Big Tipz (${formatUsd(playerBalance)} left)`
                    : 'Tip Confirmed'}
                </span>
                <span>Auto-Advancing to Level {nextLevel}...</span>
              </div>

              <div className="w-full h-11 rounded-xl bg-[#059669]/40 border-2 border-[#4ADE80] text-[#86EFAC] text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 animate-pulse">
                <span>Tip Confirmed! Transitioning to Level {nextLevel}...</span>
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
