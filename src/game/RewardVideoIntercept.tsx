import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  Lock,
  PhoneCall,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioManager } from './audio';
import {
  AdminStudioModal,
  DEFAULT_LEVEL1_PLACEHOLDER_IMG,
} from './AdminStudioModal';
import {
  normalizeCheckoutUrl,
  type CreatorIntegrations,
  type LevelMusicSlot,
  type RewardVideoMilestone,
  type RewardVideoSlot,
  type StoredMediaSlot,
} from './creatorConfigStore';

interface RewardVideoInterceptProps {
  milestone: number;
  earnedStars: number;
  rewardVideo?: RewardVideoSlot;
  rewardVideos: Record<RewardVideoMilestone, RewardVideoSlot>;
  mediaSlots: Record<string, StoredMediaSlot>;
  levelMusicSlots: Record<number, LevelMusicSlot>;
  integrations: CreatorIntegrations;
  paidUnlocked: boolean;
  onPayUnlocked: () => void;
  onUpdateSlot: (key: string, next: StoredMediaSlot) => void;
  onUpdateLevelMusic: (level: number, next: LevelMusicSlot) => void;
  onUpdateRewardVideo: (milestone: RewardVideoMilestone, next: RewardVideoSlot) => void;
  onUpdateIntegrations: (next: CreatorIntegrations) => void;
  onContinueNextStop: () => void;
  onOpenBackstage: () => void;
  matchedPortraitUrl?: string;
  matchedPortraitLabel?: string;
}

type InterceptStep = 'intercept' | 'packages' | 'thank_you';

interface PackageTier {
  id: 'boss_lady' | 'boss_princess' | 'queen_executive';
  titleLines: [string, string];
  price: string;
  breakdown: string;
  popular?: boolean;
  features: string[];
  cardTintClass: string;
  borderClass: string;
  paypalUrlKey: 'bossLadyPaypalUrl' | 'bossPrincessPaypalUrl' | 'queenExecutivePaypalUrl';
}

const PACKAGE_TIERS: PackageTier[] = [
  {
    id: 'boss_lady',
    titleLines: ['BOSS', 'LADY'],
    price: '$40',
    breakdown: '($35 + $5 processing)',
    features: [
      '10 Physical Cards Shipped',
      '1 Game Character Placement',
      '100% Direct Vote Tips + Free Vibe Box Console',
      'Basic AI & HumanBot Live Chat Access',
    ],
    cardTintClass: 'brightness-95 contrast-105',
    borderClass: 'border-[#C9A45A]/75',
    paypalUrlKey: 'bossLadyPaypalUrl',
  },
  {
    id: 'boss_princess',
    titleLines: ['BOSS', 'PRINCESS'],
    price: '$102',
    breakdown: '($97 + $5 processing)',
    popular: true,
    features: [
      'Featured in BOTH Launch Games + Egypt Match 3',
      '3 Custom AI Agents & Full Training',
      'Priority HumanBot Live Chat Shifts',
      'Free Vibe Box Console + Vegas Trip Eligible',
    ],
    cardTintClass: 'grayscale-[0.8] brightness-125 contrast-110',
    borderClass: 'border-[#F5D37F]',
    paypalUrlKey: 'bossPrincessPaypalUrl',
  },
  {
    id: 'queen_executive',
    titleLines: ['QUEEN', 'EXECUTIVE'],
    price: '$500',
    breakdown: '($495 + $5 processing)',
    features: [
      'Full 9-Game Network & Custom Cutscenes',
      'VIP HumanBot & Office Center Floor Hours',
      'Free Vibe Box Console + Mic & Ring Light Kit',
      'Instant 100% Payout Reseller License',
    ],
    cardTintClass: 'sepia-[0.55] saturate-[1.8] brightness-110 contrast-110',
    borderClass: 'border-[#E6BE68]',
    paypalUrlKey: 'queenExecutivePaypalUrl',
  },
];

const CLEAN_CARD_IMG = '/assets/aistudio/bigtipzcard_fcdda2b1.png';

export const RewardVideoIntercept: React.FC<RewardVideoInterceptProps> = ({
  milestone,
  rewardVideo,
  rewardVideos,
  mediaSlots,
  levelMusicSlots,
  integrations,
  paidUnlocked,
  onPayUnlocked,
  onUpdateSlot,
  onUpdateLevelMusic,
  onUpdateRewardVideo,
  onUpdateIntegrations,
  onContinueNextStop,
  matchedPortraitUrl,
  matchedPortraitLabel,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const packagesRef = useRef<HTMLDivElement | null>(null);

  const [step, setStep] = useState<InterceptStep>('intercept');
  const [timeLeft, setTimeLeft] = useState('06:52:28');
  const [audioMuted, setAudioMuted] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [pendingPayTier, setPendingPayTier] = useState<string | null>(null);

  const activeVideoUrl = rewardVideo?.objectUrl || rewardVideos[1]?.objectUrl || null;
  const hasCustomVideo = Boolean(activeVideoUrl);
  const fallbackPortraitUrl =
    matchedPortraitUrl ||
    mediaSlots['1:0']?.photoObjectUrl ||
    mediaSlots['1:1']?.photoObjectUrl ||
    mediaSlots['1:2']?.photoObjectUrl ||
    DEFAULT_LEVEL1_PLACEHOLDER_IMG;

  const phoneDigits = (integrations.level3PhoneInput || '+15164538305').replace(/[^\d+]/g, '') || '+15164538305';
  const telHref = `tel:${phoneDigits}`;

  // Live midnight countdown timer resetting daily at 11:59:59 PM local time
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const midnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999
      );
      const diff = midnight.getTime() - now.getTime();
      if (diff <= 0) {
        setTimeLeft('23:59:59');
        return;
      }
      const hrs = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      setTimeLeft(
        `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      );
    };
    updateCountdown();
    const id = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Keep game background music completely turned off on the congratulations / FOMO screen
  useEffect(() => {
    audioManager.setMusicSuppressed(true);
    audioManager.stopMusic();
  }, []);

  // Auto-play uploaded custom video if present
  useEffect(() => {
    if (step !== 'intercept' || !hasCustomVideo) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = audioMuted;
    void video.play().catch(() => {
      video.muted = true;
      void video.play().catch(() => {});
    });
  }, [step, hasCustomVideo, activeVideoUrl, audioMuted]);

  const handleToggleAudio = () => {
    const nextMuted = !audioMuted;
    setAudioMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted && videoRef.current.paused) {
        void videoRef.current.play().catch(() => {});
      }
    }
  };

  const handleDemoUnlock = (tierLabel: string) => {
    audioManager.playSfx('victory', 0.8);
    setPendingPayTier(tierLabel);
    onPayUnlocked();
    setStep('thank_you');
  };

  return (
    <div className="absolute inset-0 z-40 w-full h-full overflow-y-auto studio-scroll bg-[#080705] text-white select-none flex flex-col">
      {/* TOP PINNED MIDNIGHT COUNTDOWN BAR */}
      <div className="sticky top-0 inset-x-0 z-50 shrink-0 bg-[#DC2626] text-white py-2 px-3 text-center text-[11px] font-black tracking-wider uppercase shadow-[0_4px_18px_rgba(220,38,38,0.55)] flex items-center justify-center gap-2">
        <span className="w-2 h-2 rounded-full bg-white animate-ping shrink-0" />
        <span className="tabular-nums">
          CITY FOUNDING SPOTS CLOSING AT MIDNIGHT: {timeLeft}
        </span>
      </div>

      {/* VIEW 1: LEVEL 1 DEMO CLEARED HERO VIDEO INTERCEPT */}
      {step === 'intercept' && (
        <div className="flex-1 flex flex-col items-center px-3.5 pt-2.5 pb-4 gap-2.5 bg-gradient-to-b from-[#171109] via-[#0B0906] to-[#060504]">
          {/* Compact Top Header */}
          <div className="relative w-full flex items-center justify-center">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#F5C56B]/20 border border-[#F5C56B]/65 text-[11px] font-black text-[#FFE8B0] uppercase tracking-widest shadow-[0_0_16px_rgba(245,197,107,0.22)]">
              <Sparkles className="w-3.5 h-3.5 text-[#F5C56B]" />
              <span>LEVEL {milestone} DEMO CLEARED</span>
            </div>

            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                setAdminOpen(true);
              }}
              aria-label="Open Admin Studio"
              title="Admin Studio (PIN)"
              className="absolute right-0 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white/75 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Full-Width Vertical 9:16 Hero Video Player */}
          <div className="relative w-full max-w-[330px] aspect-[9/16] rounded-2xl overflow-hidden border-2 border-[#E5BE7A]/60 bg-black shadow-[0_14px_42px_rgba(0,0,0,0.85)] shrink-0">
            {hasCustomVideo && activeVideoUrl ? (
              <video
                ref={videoRef}
                src={activeVideoUrl}
                playsInline
                autoPlay
                loop
                muted={audioMuted}
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={fallbackPortraitUrl}
                alt={matchedPortraitLabel || 'Level 1 Demo Cleared Hero Visual'}
                className="w-full h-full object-cover object-center cursor-pointer"
                onClick={handleToggleAudio}
              />
            )}

            {/* Sound Toggle Pill */}
            <button
              type="button"
              onClick={handleToggleAudio}
              aria-label={audioMuted ? 'Unmute featured audio' : 'Mute featured audio'}
              className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/70 hover:bg-black/85 border border-white/25 text-[10px] font-bold text-white backdrop-blur-xs cursor-pointer"
            >
              {audioMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#F5C56B]" />
                  <span>Unmute</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span>Sound On</span>
                </>
              )}
            </button>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 to-transparent" />
          </div>

          {/* Primary Action Stack directly below Video Player */}
          <div className="w-full max-w-[330px] space-y-2.5 pt-0.5 shrink-0">
            {/* Button 1: Pulsing Green Call Button */}
            <a
              href={telHref}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00D632] via-[#10B981] to-[#059669] hover:brightness-105 text-white text-sm font-black uppercase tracking-wider shadow-[0_0_24px_rgba(16,185,129,0.65)] flex items-center justify-center gap-2 cursor-pointer animate-pulse transition-transform active:scale-[0.98]"
            >
              <PhoneCall className="w-4.5 h-4.5 shrink-0" />
              <span>TAP 2 TALK</span>
            </a>

            {/* Button 2: Gold & Black Activate Virtual Card Button */}
            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                setStep('packages');
              }}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#1A140B] via-[#2A1F0E] to-[#1A140B] border-2 border-[#E9C573] hover:brightness-110 text-[#F7DC94] text-xs sm:text-sm font-black uppercase tracking-wider shadow-[0_8px_24px_rgba(233,197,115,0.28)] flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
            >
              <Sparkles className="w-4 h-4 text-[#F7DC94]" />
              <span>ACTIVATE MY VIRTUAL CARD</span>
            </button>
          </div>
        </div>
      )}

      {/* VIEW 2: LOCK IN YOUR FOUNDING POSITION PACKAGES SCREEN */}
      {step === 'packages' && (
        <div
          ref={packagesRef}
          className="relative flex-1 px-3 pt-3 pb-6 bg-[radial-gradient(circle_at_50%_0%,rgba(229,190,122,0.16),transparent_42%),radial-gradient(circle_at_10%_92%,rgba(229,190,122,0.1),transparent_38%),linear-gradient(180deg,#0F0D09_0%,#090806_55%,#070604_100%)] space-y-3"
        >
          {/* Decorative Corner Gold Rings matching reference poster */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-12 w-36 h-36 rounded-full border-[14px] border-dashed border-[#E5BE7A]/12"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-10 -left-12 w-40 h-40 rounded-full border-[14px] border-dashed border-[#E5BE7A]/10"
          />

          {/* Top Navigation Row (Back to video intercept — NO skip to Level 2) */}
          <div className="relative z-10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                setStep('intercept');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-[#E5BE7A]/35 text-[10px] font-bold text-[#F5D88D] cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                setAdminOpen(true);
              }}
              aria-label="Open Admin Studio"
              title="Edit PayPal Links (Admin Studio)"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[10px] font-semibold text-white/75 cursor-pointer"
            >
              <Lock className="w-3 h-3 text-[#E5BE7A]" />
              <span>Admin</span>
            </button>
          </div>

          {/* Poster Header matching reference image */}
          <div className="relative z-10 text-center space-y-1.5 pt-0.5">
            <h1 className="leading-[0.98] font-black uppercase tracking-tight">
              <span className="block text-[22px] bg-gradient-to-b from-[#FFF3C4] via-[#E5BE6C] to-[#9B732B] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(229,190,108,0.28)]">
                LOCK IN YOUR
              </span>
              <span className="block text-[25px] bg-gradient-to-b from-[#FFF3C4] via-[#E5BE6C] to-[#9B732B] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(229,190,108,0.28)]">
                FOUNDING POSITION
              </span>
            </h1>

            {/* Metallic Gold Ribbon */}
            <div className="mx-auto inline-flex items-center justify-center px-3 py-1 rounded-sm bg-gradient-to-r from-[#A57A2E] via-[#F2D384] to-[#A57A2E] border border-[#FFF2BE]/70 shadow-[0_4px_14px_rgba(229,190,108,0.3)]">
              <span className="text-[10px] font-black tracking-wide uppercase text-[#171108]">
                FIRST 100 MODELS • KEEP 100% OF YOUR TIPS
              </span>
            </div>

            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#DDD3BE]">
              MODESTY MODEL SEARCH &amp; VIBE BOX
            </p>
          </div>

          {/* 3 Metallic Gold Package Cards */}
          <div className="relative z-10 space-y-3 pt-1">
            {PACKAGE_TIERS.map((tier) => {
              const configuredUrl = normalizeCheckoutUrl(integrations[tier.paypalUrlKey]);
              return (
                <div
                  key={tier.id}
                  className={`relative rounded-2xl border-2 ${tier.borderClass} bg-gradient-to-br from-[#23201B] via-[#15130F] to-[#0D0B09] p-3 shadow-[0_10px_28px_rgba(0,0,0,0.72)]`}
                >
                  {tier.popular && (
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#B88B36] via-[#F6DC8E] to-[#B88B36] text-[#171108] text-[9px] font-black uppercase tracking-widest shadow-md whitespace-nowrap">
                      MOST POPULAR
                    </div>
                  )}

                  {/* Top Row: Clean Card Thumbnail + Title/Price + Feature Checklist */}
                  <div className="flex items-start gap-2.5 pt-0.5">
                    {/* Boxed Card Visual */}
                    <div className="w-[82px] shrink-0 flex flex-col items-center justify-center pt-2">
                      <div className="w-full aspect-[257/157] rounded-lg overflow-hidden shadow-[0_8px_18px_rgba(0,0,0,0.75)] bg-[#0A0A0A]">
                        <img
                          src={CLEAN_CARD_IMG}
                          alt={`${tier.titleLines.join(' ')} Big Tipz Card`}
                          className={`w-full h-full object-cover block ${tier.cardTintClass}`}
                        />
                      </div>
                    </div>

                    {/* Package Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-[#E5BE7A]/20">
                        <h2 className="font-black uppercase leading-[0.95] text-sm tracking-tight text-[#F6E2AE]">
                          <span className="block">{tier.titleLines[0]}</span>
                          <span className="block">{tier.titleLines[1]}</span>
                        </h2>
                        <div className="text-right shrink-0">
                          <p className="text-xl font-black leading-none bg-gradient-to-b from-[#FFF3C4] via-[#E5BE6C] to-[#AD8234] bg-clip-text text-transparent">
                            {tier.price}
                          </p>
                          <p className="text-[9px] font-semibold text-[#C8BEAA] mt-0.5 whitespace-nowrap">
                            {tier.breakdown}
                          </p>
                        </div>
                      </div>

                      <ul className="mt-1.5 space-y-1">
                        {tier.features.map((feat, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-1.5 text-[10px] leading-snug text-[#F3EFE6]"
                          >
                            <Check className="w-3 h-3 shrink-0 mt-0.5 text-[#E8C574] stroke-[3]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* PayPal Checkout Button */}
                  <div className="mt-2.5 space-y-1.5">
                    {configuredUrl ? (
                      <>
                        <a
                          href={configuredUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-9 rounded-lg bg-[#FFC439] hover:bg-[#FFB71B] text-[#003087] text-[11px] font-black tracking-wide flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-transform active:scale-[0.98]"
                        >
                          <span>Pay with</span>
                          <span className="italic font-extrabold text-[#003087]">Pay</span>
                          <span className="italic font-extrabold text-[#0079C1] -ml-1.5">Pal</span>
                          <span>· {tier.price}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDemoUnlock(tier.titleLines.join(' '))}
                          className="w-full text-[9px] font-semibold text-[#F5D88D]/85 hover:text-[#F5D88D] underline cursor-pointer"
                        >
                          Already completed PayPal payment? Unlock Levels 2–120
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDemoUnlock(tier.titleLines.join(' '))}
                        className="w-full h-9 rounded-lg bg-[#FFC439] hover:bg-[#FFB71B] text-[#003087] text-[11px] font-black tracking-wide flex items-center justify-center gap-1.5 shadow-md cursor-pointer transition-transform active:scale-[0.98]"
                      >
                        <span>Pay with</span>
                        <span className="italic font-extrabold text-[#003087]">Pay</span>
                        <span className="italic font-extrabold text-[#0079C1] -ml-1.5">Pal</span>
                        <span>· {tier.price}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Metallic Gold CTA Banner */}
          <div className="relative z-10 pt-1 space-y-2">
            <div className="w-full rounded-xl bg-gradient-to-b from-[#FCE69B] via-[#E5B85B] to-[#BC8B2E] border border-[#FFF4CE] py-2.5 px-3 text-center shadow-[0_8px_24px_rgba(229,184,91,0.38)]">
              <p className="text-[11px] font-black uppercase tracking-wide text-[#171108] leading-tight">
                TAP BELOW TO LOCK IN
                <br />
                BEFORE SUNDAY&apos;S CUTOFF
              </p>
            </div>

            <a
              href={telHref}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#00D632] via-[#10B981] to-[#059669] hover:brightness-105 text-white text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(16,185,129,0.5)] flex items-center justify-center gap-2 cursor-pointer animate-pulse"
            >
              <PhoneCall className="w-4 h-4" />
              <span>TAP 2 TALK</span>
            </a>
          </div>
        </div>
      )}

      {/* VIEW 3: THANK-YOU SCREEN WITH AI LADY TRAINER MODULE */}
      {step === 'thank_you' && (
        <div className="flex-1 flex flex-col justify-center p-4 bg-gradient-to-b from-[#171109] via-[#0B0906] to-[#060504]">
          <div className="space-y-4 text-center bg-black/60 backdrop-blur-md rounded-2xl p-5 border-2 border-[#10B981] shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-[#10B981]/20 border-2 border-[#10B981] flex items-center justify-center mx-auto text-[#10B981]">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              {pendingPayTier && (
                <p className="text-[10px] font-black uppercase tracking-widest text-[#F5C56B]">
                  {pendingPayTier} Activated
                </p>
              )}
              <h2 className="text-xl font-black uppercase text-white tracking-tight">
                THANK YOU! WELCOME TO THE FOUNDERS CIRCLE.
              </h2>
              <p className="text-xs text-white/85 leading-relaxed">
                Your payment has unlocked Levels 2 through 120. Watch your AI Lady Trainer module below to get started.
              </p>
            </div>

            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#E5BE7A]/40 bg-black shadow-lg flex items-center justify-center">
              <div className="absolute inset-0 bg-gradient-to-br from-[#2D1B10] via-[#190F09] to-[#0E0805] flex flex-col items-center justify-center p-4">
                <Video className="w-10 h-10 text-[#F5C56B] mb-2 animate-pulse" />
                <p className="text-xs font-bold text-[#F5C56B] uppercase tracking-wider">
                  AI Lady Trainer · Orientation Module
                </p>
                <p className="text-[11px] text-white/70 mt-1 max-w-xs">
                  &ldquo;Welcome, Founder. Follow my daily blueprint to maximize your city territory.&rdquo;
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                onContinueNextStop();
              }}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#F5C56B] via-[#E2B571] to-[#C98A36] hover:brightness-105 text-[#140C07] text-sm font-black uppercase tracking-wide shadow-[0_10px_28px_rgba(245,197,107,0.35)] flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
            >
              <span>Start Level 2 Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Admin Studio PIN Modal (PIN: 1234) */}
      {adminOpen && (
        <AdminStudioModal
          mediaSlots={mediaSlots}
          levelMusicSlots={levelMusicSlots}
          rewardVideos={rewardVideos}
          integrations={integrations}
          onUpdateSlot={onUpdateSlot}
          onUpdateLevelMusic={onUpdateLevelMusic}
          onUpdateRewardVideo={onUpdateRewardVideo}
          onUpdateIntegrations={onUpdateIntegrations}
          onClose={() => setAdminOpen(false)}
        />
      )}
    </div>
  );
};
