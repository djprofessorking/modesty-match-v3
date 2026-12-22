import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  DollarSign,
  Download,
  Headset,
  Home,
  ImagePlus,
  Link2,
  Lock,
  Menu,
  Mic,
  MoreHorizontal,
  Music,
  PhoneCall,
  Plus,
   QrCode,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  Video,
  Volume2,
  Wallet,
  X,
} from 'lucide-react';
import { audioManager } from './audio';
import { AdminStudioModal } from './AdminStudioModal';
import {
  ASSET_KEY_VIP_CARD,
  type CreatorIntegrations,
  type LevelMusicSlot,
  type RewardVideoMilestone,
  type RewardVideoSlot,
  type StoredMediaSlot,
  type TipLedgerState,
} from './creatorConfigStore';

interface BackstagePanelProps {
  mediaSlots: Record<string, StoredMediaSlot>;
  levelMusicSlots: Record<number, LevelMusicSlot>;
  rewardVideos: Record<RewardVideoMilestone, RewardVideoSlot>;
  customMusicUnlocked: boolean;
  integrations: CreatorIntegrations;
  tipLedger: TipLedgerState;
  onAddCash: (amount: number) => void;
  onUpdateSlot: (key: string, next: StoredMediaSlot) => void;
  onUpdateLevelMusic: (level: number, next: LevelMusicSlot) => void;
  onUpdateRewardVideo: (milestone: RewardVideoMilestone, next: RewardVideoSlot) => void;
  onUnlockCustomMusic: () => void;
  onUpdateIntegrations: (next: CreatorIntegrations) => void;
  onClose?: () => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export const BackstagePanel: React.FC<BackstagePanelProps> = ({
  mediaSlots,
  levelMusicSlots,
  rewardVideos,
  customMusicUnlocked,
  integrations,
  tipLedger,
  onAddCash,
  onUpdateSlot,
  onUpdateLevelMusic,
  onUpdateRewardVideo,
  onUnlockCustomMusic,
  onUpdateIntegrations,
  onClose,
}) => {
  const cashBalance = tipLedger.creatorBalance;
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [activeNavTab, setActiveNavTab] = useState<'home' | 'card' | 'cash' | 'coach' | 'profile'>('home');
  const [paywallModalOpen, setPaywallModalOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [adminStudioOpen, setAdminStudioOpen] = useState(false);
  const [creatorName, setCreatorName] = useState('Maya');
  const [timeLeft, setTimeLeft] = useState('02:45:12');
  const [vipImgError, setVipImgError] = useState(false);

  const customVipCardUrl = mediaSlots[ASSET_KEY_VIP_CARD]?.photoObjectUrl || null;
  const vipCardSrc =
    customVipCardUrl && !vipImgError
      ? customVipCardUrl
      : '/assets/aistudio/bigtipzcard_fcdda2b1.png';

  useEffect(() => {
    setVipImgError(false);
  }, [customVipCardUrl]);

  // Countdown timer until midnight
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const night = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59
      );
      const diff = night.getTime() - now.getTime();
      if (diff <= 0) {
        setTimeLeft('00:00:00');
        return;
      }
      const hrs = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      setTimeLeft(
        `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      );
    };
    updateCountdown();
    const id = setInterval(updateCountdown, 1000);
    return () => clearInterval(id);
  }, []);

  const handleAddCash = () => {
    audioManager.playSfx('match', 0.7);
    onAddCash(125.0);
  };

  const handleTriggerPaywall = () => {
    audioManager.playSfx('button');
    setPaywallModalOpen(true);
  };

  const phoneNum = (integrations.level3PhoneInput || '+15164538305').replace(/[^\d+]/g, '');

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center bg-[#070B0E] text-white select-none p-2 sm:p-4">
      {/* Mobile Device Container (Matching Image 1 proportions) */}
      <div className="relative h-full max-h-full aspect-[720/1280] max-w-full rounded-[40px] overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.9)] border-4 border-[#1E293B] bg-[#0A0A0A] flex flex-col justify-between">
        
        {activeNavTab === 'coach' ? (
          <div className="relative z-10 flex-1 min-h-0 w-full flex flex-col overflow-y-auto overflow-x-hidden bg-[#0A0A0A]">
            {/* Coach Header matching Backstage dark & emerald theme */}
            <div className="relative shrink-0 w-full pt-4 pb-4 px-5 bg-gradient-to-b from-[#107C41] via-[#094D28] to-[#0A0A0A]">
              <div className="absolute top-0 right-0 w-56 h-56 bg-[#22C55E]/20 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-20 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playSfx('button');
                    setActiveNavTab('home');
                  }}
                  className="w-9 h-9 rounded-xl bg-black/30 hover:bg-black/50 border border-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
                  aria-label="Back to Backstage Home"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="text-center min-w-0 flex-1">
                  <h1 className="text-base font-black tracking-tight text-white truncate">
                    Backstage Coach
                  </h1>
                  <p className="text-[11px] text-[#4ADE80] font-medium truncate">
                    Tipping &amp; Recruiting Training
                  </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-[#22C55E]/20 border border-[#22C55E]/40 flex items-center justify-center text-[#4ADE80] shrink-0">
                  <Headset className="w-4 h-4" />
                </div>
              </div>
              <p className="relative z-20 mt-2.5 text-center text-[11px] text-white/80 leading-snug px-1">
                Learn how to get guys to tip more and how to recruit new creators to your team.
              </p>
            </div>

            {/* Centered 9:16 LiveAvatar Embed */}
            <div className="flex-1 min-h-0 w-full min-w-0 px-4 pt-1 pb-4 flex flex-col items-center justify-start">
              <div className="w-full max-w-[360px] rounded-[20px] bg-[#121212] border border-[#22C55E]/30 p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.75)] overflow-hidden">
                <iframe
                  src="https://embed.liveavatar.com/v1/ba12837f-6446-4f64-bd60-d69d47f960c5?orientation=vertical"
                  allow="microphone"
                  title="LiveAvatar Embed"
                  className="w-full max-w-[360px] aspect-[9/16] border-0 rounded-[16px] block mx-auto bg-black"
                />
              </div>
              <div className="mt-3 w-full max-w-[360px] rounded-xl bg-[#121212] border border-white/10 px-3 py-2 flex items-center justify-center gap-2 text-[11px] text-white/75">
                <Mic className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                <span className="truncate">Allow microphone access to talk with your Coach</span>
              </div>
            </div>
          </div>
        ) : (
        <>
        {/* TOP HEADER SECTION WITH EMERALD GREEN GRADIENT CURVE */}
        <div className="relative z-10 w-full pt-4 pb-6 px-5 bg-gradient-to-b from-[#107C41] via-[#094D28] to-[#0A0A0A] space-y-4">
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#22C55E]/20 rounded-full blur-3xl pointer-events-none" />

          {/* Top Bar Icons */}
          <div className="flex items-center justify-between relative z-20">
            <button
              type="button"
              onClick={() => audioManager.playSfx('button')}
              className="w-10 h-10 rounded-xl bg-black/30 hover:bg-black/50 border border-white/15 flex items-center justify-center text-white cursor-pointer"
              aria-label="Scan QR"
            >
              <QrCode className="w-5 h-5 text-white" />
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  setAdminStudioOpen(true);
                }}
                className="w-10 h-10 rounded-xl bg-black/30 hover:bg-black/50 border border-white/15 flex items-center justify-center text-[#F5C56B] cursor-pointer"
                aria-label="Open Admin Studio"
                title="Admin Studio (PIN)"
              >
                <Lock className="w-4 h-4" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playSfx('button');
                    setActivityModalOpen(true);
                  }}
                  className="w-10 h-10 rounded-xl bg-black/30 hover:bg-black/50 border border-white/15 flex items-center justify-center text-white cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5 text-white" />
                </button>
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-ping" />
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
              </div>
            </div>
          </div>

          {/* Greeting */}
          <div className="relative z-20 pt-0.5 flex items-center justify-between gap-3">
            <div className="min-w-0 shrink-0">
              <p className="text-xs font-medium text-white/75 leading-tight">Good Morning,</p>
              <h1 className="text-xl font-black tracking-tight text-white leading-tight truncate">{creatorName}</h1>
            </div>

            <button
              type="button"
              onClick={handleTriggerPaywall}
              className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-[#1A1A1A] hover:bg-[#222222] border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-colors cursor-pointer shrink-0 text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0">
                <DollarSign className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-white/60 leading-tight">
                  Cash Balance
                </p>
                <p className="text-sm font-black text-[#4ADE80] tabular-nums leading-tight mt-0.5">
                  ${cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-white/40 shrink-0" />
            </button>
          </div>

          {/* BIG TIPZ VIP FOUNDERS CARD (3D Flippable) */}
          <div className="relative z-20 pt-2 perspective-[1000px]">
            <div
              role="button"
              tabIndex={0}
              aria-label={isCardFlipped ? 'Flip Big Tipz card to front' : 'Flip Big Tipz card to back'}
              aria-pressed={isCardFlipped}
              onClick={() => {
                audioManager.playSfx('button');
                setIsCardFlipped((prev) => !prev);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  audioManager.playSfx('button');
                  setIsCardFlipped((prev) => !prev);
                }
              }}
              className={`relative w-full aspect-[257/157] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C56B] rounded-2xl transition-transform duration-500 transform-3d ${
                isCardFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* FRONT FACE */}
              <div className="absolute inset-0 rounded-2xl overflow-hidden backface-hidden shadow-[0_12px_36px_rgba(0,0,0,0.65)] bg-[#0A0A0A]">
                <img
                  src={vipCardSrc}
                  alt="Big Tipz VIP Founders Card"
                  referrerPolicy="no-referrer"
                  onError={() => setVipImgError(true)}
                  className="w-full h-full object-cover block"
                />
              </div>

              {/* BACK FACE */}
              <div className="absolute inset-0 rounded-2xl overflow-hidden backface-hidden rotate-y-180 bg-gradient-to-br from-[#171717] via-[#0C0C0C] to-[#050505] border border-[#F5C56B]/50 shadow-[0_12px_36px_rgba(0,0,0,0.75)] flex flex-col justify-between text-left">
                {/* Subtle gold glow */}
                <div className="pointer-events-none absolute -bottom-10 -right-10 w-36 h-36 rounded-full bg-[#22C55E]/15 blur-2xl" />

                {/* Magnetic stripe */}
                <div className="w-full h-7 mt-2.5 bg-black border-y border-white/10 shrink-0 flex items-center justify-end px-3">
                  <span className="text-[9px] font-bold tracking-[0.2em] uppercase text-[#F5C56B]/75">
                    VIP Founders
                  </span>
                </div>

                {/* Member signature & balance */}
                <div className="relative z-10 px-3.5 py-1.5 flex-1 flex flex-col justify-center gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0 rounded-md bg-white/10 border border-white/10 px-2.5 py-1">
                      <p className="text-[8px] uppercase tracking-wider text-white/55 leading-none">
                        Member Name
                      </p>
                      <p className="text-xs font-extrabold text-white truncate mt-0.5 leading-tight">
                        {creatorName}
                      </p>
                    </div>
                    <div className="shrink-0 rounded-md bg-[#22C55E]/15 border border-[#22C55E]/40 px-2.5 py-1 text-center">
                      <p className="text-[8px] uppercase tracking-wider text-[#4ADE80] leading-none">
                        Tier
                      </p>
                      <p className="text-[11px] font-black text-[#4ADE80] mt-0.5 leading-tight">
                        VIP
                      </p>
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[8px] uppercase tracking-wider text-white/50 leading-none">
                        Card ID
                      </p>
                      <p className="font-mono text-[11px] font-bold text-[#F5C56B] tracking-wider mt-0.5 leading-tight">
                        BTZ • 777 • 001
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[8px] uppercase tracking-wider text-white/50 leading-none">
                        Tip Balance
                      </p>
                      <p className="text-xs font-black text-[#4ADE80] tabular-nums mt-0.5 leading-tight">
                        ${cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer bar */}
                <div className="relative z-10 px-3.5 pb-2 pt-1 border-t border-white/10 flex items-center justify-between text-[9px] text-white/60">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#4ADE80]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                    Keep 100% of Tips
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#F5C56B] font-semibold">
                    <RotateCcw className="w-2.5 h-2.5" />
                    Tap to flip
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4 CIRCULAR GREEN ACTION BUTTONS */}
        <div className="relative z-20 px-6 py-3 grid grid-cols-4 gap-3 bg-[#0A0A0A]">
          <button
            type="button"
            onClick={handleAddCash}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-13 h-13 rounded-full bg-[#22C55E] hover:bg-[#16A34A] text-[#0A0A0A] flex items-center justify-center shadow-[0_4px_16px_rgba(34,197,94,0.4)] transition-transform group-active:scale-95">
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </div>
            <span className="text-xs font-medium text-white/90">Add Cash</span>
          </button>

          <button
            type="button"
            onClick={handleTriggerPaywall}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-13 h-13 rounded-full bg-[#22C55E] hover:bg-[#16A34A] text-[#0A0A0A] flex items-center justify-center shadow-[0_4px_16px_rgba(34,197,94,0.4)] transition-transform group-active:scale-95">
              <Send className="w-5 h-5 stroke-[2.5] rotate-45" />
            </div>
            <span className="text-xs font-medium text-white/90">Cash Out</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('button');
              setActivityModalOpen(true);
            }}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-13 h-13 rounded-full bg-[#22C55E] hover:bg-[#16A34A] text-[#0A0A0A] flex items-center justify-center shadow-[0_4px_16px_rgba(34,197,94,0.4)] transition-transform group-active:scale-95">
              <Menu className="w-5 h-5 stroke-[2.5]" />
            </div>
            <span className="text-xs font-medium text-white/90">Activity</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('button');
              setEditorModalOpen(true);
            }}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-13 h-13 rounded-full bg-[#22C55E] hover:bg-[#16A34A] text-[#0A0A0A] flex items-center justify-center shadow-[0_4px_16px_rgba(34,197,94,0.4)] transition-transform group-active:scale-95">
              <MoreHorizontal className="w-6 h-6 stroke-[2.5]" />
            </div>
            <span className="text-xs font-medium text-white/90">More</span>
          </button>
        </div>

        {/* BOTTOM ROUNDED PAYOUT SHEET */}
        <div className="relative z-20 rounded-t-[32px] bg-[#121212] border-t border-white/10 px-6 pt-4 pb-4 space-y-3">
          <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-1" />

          {/* Direct Deposit */}
          <div
            onClick={handleTriggerPaywall}
            className="flex items-center justify-between p-3 rounded-2xl bg-[#1A1A1A] hover:bg-[#222222] border border-white/5 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Direct Deposit</p>
                <p className="text-[11px] text-white/60">Get paid up to 2 days faster</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/40" />
          </div>

          {/* Bank Transfer */}
          <div
            onClick={handleTriggerPaywall}
            className="flex items-center justify-between p-3 rounded-2xl bg-[#1A1A1A] hover:bg-[#222222] border border-white/5 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
                <Home className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Bank Transfer</p>
                <p className="text-[11px] text-white/60">Send from another account</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/40" />
          </div>

          {/* Paper Money */}
          <div
            onClick={() => {
              audioManager.playSfx('button');
              setIsCardFlipped(!isCardFlipped);
            }}
            className="flex items-center justify-between p-3 rounded-2xl bg-[#1A1A1A] hover:bg-[#222222] border border-white/5 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">VIP Founders Card Flip</p>
                <p className="text-[11px] text-white/60">Tap card above to view member info</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/40" />
          </div>
        </div>
        </>
        )}

        {/* BOTTOM 5-ICON NAVIGATION BAR */}
        <div className="relative z-30 shrink-0 h-16 bg-[#0E0E0E] border-t border-white/10 px-6 flex items-center justify-between text-white/60">
          <button
            type="button"
            onClick={() => { audioManager.playSfx('button'); setActiveNavTab('home'); }}
            className={`flex flex-col items-center gap-1 cursor-pointer ${activeNavTab === 'home' ? 'text-white' : 'hover:text-white/80'}`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px]">Home</span>
          </button>

          <button
            type="button"
            onClick={() => { audioManager.playSfx('button'); setActiveNavTab('card'); }}
            className={`flex flex-col items-center gap-1 cursor-pointer ${activeNavTab === 'card' ? 'text-white' : 'hover:text-white/80'}`}
          >
            <Wallet className="w-5 h-5" />
            <span className="text-[10px]">Card</span>
          </button>

          <button
            type="button"
            onClick={() => { audioManager.playSfx('button'); setActiveNavTab('cash'); handleTriggerPaywall(); }}
            className={`flex flex-col items-center gap-1 cursor-pointer ${activeNavTab === 'cash' ? 'text-white' : 'hover:text-white/80'}`}
          >
            <DollarSign className="w-5 h-5 text-[#22C55E]" />
            <span className="text-[10px]">Cash</span>
          </button>

          <button
            type="button"
            onClick={() => { audioManager.playSfx('button'); setActiveNavTab('coach'); }}
            className={`flex flex-col items-center gap-1 cursor-pointer ${activeNavTab === 'coach' ? 'text-[#22C55E]' : 'hover:text-white/80'}`}
          >
            <Headset className="w-5 h-5" />
            <span className="text-[10px]">Coach</span>
          </button>

          <button
            type="button"
            onClick={() => { audioManager.playSfx('button'); setActiveNavTab('profile'); setEditorModalOpen(true); }}
            className={`flex flex-col items-center gap-1 cursor-pointer ${activeNavTab === 'profile' ? 'text-white' : 'hover:text-white/80'}`}
          >
            <User className="w-5 h-5" />
            <span className="text-[10px]">Profile</span>
          </button>
        </div>
      </div>

      {/* PAYWALL / FOUNDING POSITION UNLOCK MODAL */}
      {paywallModalOpen && (
        <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-end sm:justify-center p-4">
          <div className="relative w-full max-w-md mx-auto bg-gradient-to-b from-[#1C110C] via-[#120906] to-[#0A0503] border-2 border-[#F5C56B] rounded-3xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DC2626] text-white text-[10px] font-extrabold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                <span>SPOTS CLOSING AT MIDNIGHT: {timeLeft}</span>
              </span>
              <button
                type="button"
                onClick={() => setPaywallModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center space-y-1">
              <h2 className="text-xl font-black uppercase text-white">UNLOCK YOUR FOUNDING POSITION</h2>
              <p className="text-xs text-white/80">Select your creator tier to cash out instantly & lock in your city territory.</p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => { audioManager.playSfx('victory'); setPaywallModalOpen(false); }}
                className="p-3 rounded-xl bg-gradient-to-b from-[#E5BE7A] to-[#B8860B] text-[#120B05] font-black text-xs text-center cursor-pointer shadow-md"
              >
                <span>BOSS LADY</span>
                <span className="block text-[10px] opacity-80">$40</span>
              </button>
              <button
                type="button"
                onClick={() => { audioManager.playSfx('victory'); setPaywallModalOpen(false); }}
                className="p-3 rounded-xl bg-gradient-to-b from-[#00D632] to-[#047857] text-white font-black text-xs text-center cursor-pointer shadow-md"
              >
                <span>BOSS PRINCESS</span>
                <span className="block text-[10px] opacity-90">$102</span>
              </button>
              <button
                type="button"
                onClick={() => { audioManager.playSfx('victory'); setPaywallModalOpen(false); }}
                className="p-3 rounded-xl bg-gradient-to-b from-[#9333EA] to-[#6B21A8] text-white font-black text-xs text-center cursor-pointer shadow-md"
              >
                <span>QUEEN EXEC</span>
                <span className="block text-[10px] opacity-90">$500</span>
              </button>
            </div>

            <div className="rounded-xl bg-[#291B0C] border border-[#F5C56B]/50 p-3 text-center space-y-1">
              <div className="inline-flex items-center gap-1 text-[#F5C56B] text-[10px] font-extrabold uppercase">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Zero Risk Guarantee</span>
              </div>
              <p className="text-[11px] text-white/90">
                If it doesn't work and you don't make your $35 back, we send your money back PLUS double it ($70 total).
              </p>
            </div>

            <a
              href={`tel:${phoneNum}`}
              className="w-full h-13 rounded-2xl bg-gradient-to-r from-[#00D632] via-[#059669] to-[#047857] text-white text-xs font-black tracking-wide shadow-lg flex items-center justify-center gap-2 cursor-pointer animate-bounce text-center px-3"
            >
              <PhoneCall className="w-4 h-4" />
              <span>TAP 2 TALK — SEE IF YOU ARE 1 OF THE FIRST 100 FOUNDING MODELS</span>
            </a>
          </div>
        </div>
      )}

      {/* ACTIVITY / LIVE TIPPERS FEED MODAL */}
      {activityModalOpen && (
        <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-end sm:justify-center p-4">
          <div className="relative w-full max-w-md mx-auto bg-[#121212] border border-white/20 rounded-3xl p-5 space-y-4 shadow-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase text-[#22C55E]">Live Player Tips & Activity</h3>
              <button
                type="button"
                onClick={() => setActivityModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {tipLedger.activity.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{item.name}</p>
                    <p className="text-[10px] text-white/60 truncate">
                      {item.note} · {item.provider} · {formatRelativeTime(item.timestamp)}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#22C55E] shrink-0 tabular-nums">
                    +${item.amount.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* EDITOR / MORE SETTINGS MODAL */}
      {editorModalOpen && (
        <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-end sm:justify-center p-4">
          <div className="relative w-full max-w-md mx-auto bg-[#121212] border border-white/20 rounded-3xl p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase text-[#22C55E]">Creator Card & Profile Editor</h3>
              <button
                type="button"
                onClick={() => setEditorModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-white/70 mb-1">Creator Name</label>
                <input
                  type="text"
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/20 text-white text-xs focus:outline-none focus:border-[#22C55E]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white/70 mb-1">Maya's Phone Number (tel:)</label>
                <input
                  type="text"
                  defaultValue={integrations.level3PhoneInput || '+1 (516) 453-8305'}
                  className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/20 text-white text-xs focus:outline-none focus:border-[#22C55E]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                setEditorModalOpen(false);
              }}
              className="w-full h-11 rounded-xl bg-[#22C55E] text-[#0A0A0A] text-xs font-bold cursor-pointer"
            >
              Save Profile Settings
            </button>
          </div>
        </div>
      )}
      {/* ADMIN STUDIO MODAL (PIN: 1234) */}
      {adminStudioOpen && (
        <AdminStudioModal
          mediaSlots={mediaSlots}
          levelMusicSlots={levelMusicSlots}
          rewardVideos={rewardVideos}
          integrations={integrations}
          onUpdateSlot={onUpdateSlot}
          onUpdateLevelMusic={onUpdateLevelMusic}
          onUpdateRewardVideo={onUpdateRewardVideo}
          onUpdateIntegrations={onUpdateIntegrations}
          onClose={() => setAdminStudioOpen(false)}
        />
      )}
    </div>
  );
};
