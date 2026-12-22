import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CreditCard,
  DollarSign,
  Lock,
  LogOut,
  MessageCircle,
  Phone,
  Play,
  Plus,
  Send,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { audioManager } from './audio';
import { MusicPlayerDropdown } from './MusicPlayerDropdown';
import { ProgressionMapGrid } from './ProgressionMapModal';
import { TermsOfServiceModal } from './TermsOfServiceModal';
import { TipScaleModal } from './TipScaleModal';
import {
  TOTAL_LEVELS,
  type CreatorIntegrations,
  type LevelMusicSlot,
  type RewardVideoMilestone,
  type RewardVideoSlot,
  type StoredMediaSlot,
  type TipActivityItem,
  type TipLedgerState,
} from './creatorConfigStore';
import {
  DEFAULT_WIN_PREVIEW_IMAGE,
  EARLY_LAUNCH_CARD_BALANCE,
  formatUsd,
  type PlayerCardState,
  type UnlockedCreatorCard,
} from './playerCardStore';

interface PlayerCardDashboardProps {
  playerCard: PlayerCardState;
  mediaSlots: Record<string, StoredMediaSlot>;
  levelMusicSlots: Record<number, LevelMusicSlot>;
  integrations: CreatorIntegrations;
  tipLedger: TipLedgerState;
  rewardVideos: Record<RewardVideoMilestone, RewardVideoSlot>;
  onLogin: (name: string, email: string) => void;
  onLogout: () => void;
  onReloadBalance: (amount: number) => void;
  onSendChatMessage: (text: string) => void;
  onSendTip: (amount: number, note: string, provider: TipActivityItem['provider']) => void;
  onSpendFromCard: (amount: number) => boolean;
  onBackToGame: () => void;
}

type BottomPanel = 'none' | 'call' | 'chat';

const BIG_TIPZ_CARD_ART = '/assets/aistudio/bigtipzcard_fcdda2b1.png';

function formatShortDate(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Today';
  }
}

export const PlayerCardDashboard: React.FC<PlayerCardDashboardProps> = ({
  playerCard,
  mediaSlots,
  levelMusicSlots,
  integrations,
  tipLedger,
  rewardVideos,
  onLogin,
  onLogout,
  onReloadBalance,
  onSendChatMessage,
  onSendTip,
  onSpendFromCard,
  onBackToGame,
}) => {
  const [nameInput, setNameInput] = useState(playerCard.playerName || '');
  const [emailInput, setEmailInput] = useState(playerCard.playerEmail || '');
  const [bottomPanel, setBottomPanel] = useState<BottomPanel>('none');
  const [tipOpen, setTipOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [selectedCard, setSelectedCard] = useState<UnlockedCreatorCard | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [agreedTos, setAgreedTos] = useState(false);
  const [showTos, setShowTos] = useState(false);

  // Stop background slot music inside player dashboard so audio stays calm
  useEffect(() => {
    audioManager.setMusicSuppressed(true, 'player-card-dashboard');
    audioManager.stopMusic();
    return () => {
      audioManager.setMusicSuppressed(false, 'player-card-dashboard');
    };
  }, []);

  useEffect(() => {
    if (bottomPanel !== 'call') {
      setCallSeconds(0);
      return;
    }
    const id = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [bottomPanel]);

  const handleSubmitLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedTos) return;
    const safeName = nameInput.trim() || 'VIP Player';
    const safeEmail = emailInput.trim();
    audioManager.playCashRegisterChaChing();
    onLogin(safeName, safeEmail);
  };

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    audioManager.playSfx('button', 0.45);
    onSendChatMessage(trimmed);
    setChatDraft('');
  };

  const handleDashboardTip = (
    amount: number,
    note: string,
    provider: TipActivityItem['provider']
  ) => {
    if (provider === 'Credits' && playerCard.balance >= amount) {
      onSpendFromCard(amount);
    }
    onSendTip(amount, note, provider);
  };

  const dialHref = integrations.level3PhoneInput
    ? `tel:${integrations.level3PhoneInput.replace(/[^\d+]/g, '')}`
    : null;

  // SEPARATE MALE PLAYER LOGIN VIEW
  if (!playerCard.loggedIn) {
    return (
      <div className="h-full w-full overflow-hidden bg-radial from-[#2C1B09] via-[#0F0A06] to-[#050302] flex items-center justify-center p-4">
        <div className="w-full max-w-[400px] rounded-3xl border-2 border-[#E7BA5A]/70 bg-gradient-to-b from-[#1D140A] via-[#120C07] to-[#08150E] shadow-[0_28px_80px_rgba(0,0,0,0.92)] overflow-hidden">
          {/* Card Visual Header */}
          <div className="relative px-5 pt-5 pb-3 text-center">
            <button
              type="button"
              onClick={onBackToGame}
              className="absolute left-4 top-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              aria-label="Back to game"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="mx-auto w-[210px] rounded-xl overflow-hidden shadow-[0_14px_34px_rgba(0,0,0,0.85),0_0_24px_rgba(231,186,90,0.35)] mb-3">
              <img
                src={BIG_TIPZ_CARD_ART}
                alt="Big Tipz Card"
                referrerPolicy="no-referrer"
                className="w-full h-auto block object-contain"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#059669]/25 border border-[#4ADE80]/60 text-[10.5px] font-black uppercase tracking-wider text-[#86EFAC] mb-2">
              <Sparkles className="w-3 h-3" />
              <span>Early-Launch Bonus: {formatUsd(EARLY_LAUNCH_CARD_BALANCE)} Pre-Loaded</span>
            </div>

            <h1 className="text-xl font-black tracking-tight text-[#FFE8B0]">
              Big Tipz Card Login
            </h1>
            <p className="text-xs text-white/70 mt-1 leading-snug">
              Sign in to access your {formatUsd(playerCard.balance)} balance, saved unlocked creator
              cards, and private 1-on-1 access.
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmitLogin} className="px-5 pb-5 pt-2 space-y-3">
            <div>
              <label
                htmlFor="player-card-name"
                className="block text-[10.5px] font-bold uppercase tracking-wider text-[#E7BA5A] mb-1"
              >
                Your First Name
              </label>
              <input
                id="player-card-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g. Donald"
                autoComplete="given-name"
                className="w-full h-11 rounded-xl bg-black/55 border border-[#E7BA5A]/45 px-3.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#FFD60A]"
              />
            </div>

            <div>
              <label
                htmlFor="player-card-email"
                className="block text-[10.5px] font-bold uppercase tracking-wider text-[#E7BA5A] mb-1"
              >
                Email or Phone (Optional)
              </label>
              <input
                id="player-card-email"
                type="text"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="vip@email.com"
                autoComplete="email"
                className="w-full h-11 rounded-xl bg-black/55 border border-[#E7BA5A]/45 px-3.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#FFD60A]"
              />
            </div>

            <label className="flex items-center justify-center gap-2 rounded-xl bg-black/45 border border-[#E7BA5A]/35 px-3 py-2 text-[11px] text-white/85 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreedTos}
                onChange={(e) => setAgreedTos(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#00D632] cursor-pointer shrink-0"
              />
              <span>
                I Agree to the{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowTos(true);
                  }}
                  className="font-bold text-[#F5C56B] underline underline-offset-2 hover:text-white cursor-pointer"
                >
                  Terms of Service
                </button>
              </span>
            </label>

            <button
              type="submit"
              disabled={!agreedTos}
              className={`w-full h-12 rounded-2xl bg-gradient-to-r from-[#F5C56B] via-[#00D632] to-[#F5C56B] border-2 border-[#FFF3B0] text-[#052E16] text-sm font-black uppercase tracking-wider shadow-[0_0_24px_rgba(0,214,50,0.5)] flex items-center justify-center gap-2 transition ${
                agreedTos ? 'cursor-pointer active:scale-[0.98]' : 'opacity-45 cursor-not-allowed grayscale-[0.3]'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Open My {formatUsd(playerCard.balance)} Card</span>
            </button>
          </form>
        </div>
        <TermsOfServiceModal open={showTos} onClose={() => setShowTos(false)} />
      </div>
    );
  }

  // LOGGED-IN BIG TIPZ CARD DASHBOARD
  return (
    <div className="relative h-full w-full overflow-hidden bg-radial from-[#261808] via-[#0D0A06] to-[#050403] flex flex-col">
      {/* Main Scrollable Dashboard Area (centered mobile-proportioned column) */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll">
        <div className="w-full max-w-[480px] mx-auto px-4 pt-3 pb-24 space-y-4">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBackToGame}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#E7BA5A]" />
              <span>Back to Game</span>
            </button>

            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFE8B0]">
              <UserCheck className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span className="truncate max-w-[140px]">{playerCard.playerName || 'VIP Player'}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <MusicPlayerDropdown levelMusicSlots={levelMusicSlots} align="right" compact />
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-black/50 border border-white/15 text-[11px] font-semibold text-white/75 hover:text-white cursor-pointer"
                title="Log out"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden sm:inline">Exit</span>
              </button>
            </div>
          </div>

          {/* Big Tipz Card Live Balance Hero */}
          <div className="relative rounded-3xl border-2 border-[#E7BA5A]/75 bg-gradient-to-br from-[#2A1B08] via-[#13100A] to-[#072115] p-4 shadow-[0_16px_44px_rgba(0,0,0,0.85)] overflow-hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#E7BA5A]">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Big Tipz Card</span>
                </div>
                <p className="text-3xl font-black text-white tabular-nums tracking-tight leading-none">
                  {formatUsd(playerCard.balance)}
                </p>
                <p className="text-xs font-black text-[#FFE8B0] tabular-nums">
                  {Math.round(playerCard.balance * 1000).toLocaleString()} Credits ($1 = 1,000)
                </p>
                <p className="text-[11px] font-semibold text-[#86EFAC]">
                  Pre-Loaded Early-Launch Balance
                </p>
              </div>

              <div className="w-28 shrink-0 rounded-xl overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.8)]">
                <img
                  src={BIG_TIPZ_CARD_ART}
                  alt="Big Tipz Card preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto block object-contain"
                />
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
              <span className="text-[11px] text-white/70">
                {playerCard.unlockedCards.length} unlocked creator{' '}
                {playerCard.unlockedCards.length === 1 ? 'card' : 'cards'}
              </span>
              <button
                type="button"
                onClick={() => {
                  audioManager.playCashRegisterChaChing();
                  onReloadBalance(20);
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#059669]/30 hover:bg-[#059669]/45 border border-[#4ADE80]/60 text-[10.5px] font-black text-[#86EFAC] cursor-pointer active:scale-95"
              >
                <Plus className="w-3 h-3" />
                <span>Add $20.00</span>
              </button>
            </div>
          </div>

          {/* Saved Collection of Unlocked Creator Cards */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#FFE8B0]">
                Saved Unlocked Creator Cards
              </h2>
              <span className="text-[10.5px] font-bold text-white/55 tabular-nums">
                {playerCard.unlockedCards.length} saved
              </span>
            </div>

            {playerCard.unlockedCards.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E7BA5A]/35 bg-black/40 p-5 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-[#E7BA5A]/15 border border-[#E7BA5A]/45 flex items-center justify-center mx-auto">
                  <Lock className="w-4 h-4 text-[#FFD60A]" />
                </div>
                <p className="text-xs font-bold text-white">No unlocked creator cards yet</p>
                <p className="text-[11px] text-white/60 leading-snug max-w-[260px] mx-auto">
                  Match 3 on the slot reels and unlock a private Talk ($9.99) or Chat ($5.99)
                  moment to save it here forever.
                </p>
                <button
                  type="button"
                  onClick={onBackToGame}
                  className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#E7BA5A] to-[#FFD60A] text-[#1A0D02] text-xs font-black uppercase tracking-wider cursor-pointer active:scale-95"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Play Slots</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {playerCard.unlockedCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      audioManager.playSfx('button');
                      setSelectedCard(card);
                    }}
                    className="group relative aspect-[3/4] rounded-2xl overflow-hidden border-2 border-[#E7BA5A]/55 bg-black text-left shadow-[0_10px_28px_rgba(0,0,0,0.75)] cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    <img
                      src={card.portraitUrl || DEFAULT_WIN_PREVIEW_IMAGE}
                      alt={`${card.creatorName} Level ${card.level}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-black/35"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 border border-[#FFD60A]/70 text-[9.5px] font-black uppercase tracking-wider text-[#FFE8B0]">
                      Level {card.level}
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-2.5 space-y-0.5">
                      <p className="text-xs font-black text-white truncate">{card.creatorName}</p>
                      <div className="flex items-center justify-between text-[10px] font-bold">
                        <span className="text-[#86EFAC] inline-flex items-center gap-1">
                          {card.unlockType === 'talk' ? (
                            <>
                              <Phone className="w-2.5 h-2.5" />
                              Talk {formatUsd(card.amountPaid)}
                            </>
                          ) : (
                            <>
                              <MessageCircle className="w-2.5 h-2.5" />
                              Chat {formatUsd(card.amountPaid)}
                            </>
                          )}
                        </span>
                        <span className="text-white/55">{formatShortDate(card.unlockedAt)}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 20-Level Blurred Progression Map */}
          <section className="space-y-2.5 pt-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#FFE8B0]">
                20-Level Progression Map
              </h2>
              <span className="text-[10.5px] font-bold text-[#86EFAC] tabular-nums">
                {new Set(playerCard.unlockedLevels).size} / {TOTAL_LEVELS} Unlocked
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#059669] via-[#00D632] to-[#FFD60A] transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((new Set(playerCard.unlockedLevels).size / TOTAL_LEVELS) * 100)
                  )}%`,
                }}
              />
            </div>
            <ProgressionMapGrid
              compact
              currentLevel={Math.max(...(playerCard.unlockedLevels.length ? playerCard.unlockedLevels : [1]))}
              unlockedLevels={playerCard.unlockedLevels}
              mediaSlots={mediaSlots}
              unlockPrice={integrations.defaultUnlockPrice || 9.99}
              onSelectLevel={(lvl, unlocked) => {
                audioManager.playSfx('button');
                if (unlocked) {
                  setSelectedCard({
                    id: `map-replay-${lvl}`,
                    level: lvl,
                    creatorName: 'Maya',
                    portraitUrl: DEFAULT_WIN_PREVIEW_IMAGE,
                    unlockType: 'talk',
                    amountPaid: integrations.defaultUnlockPrice || 9.99,
                    unlockedAt: Date.now(),
                  });
                } else {
                  onBackToGame();
                }
              }}
            />
          </section>
        </div>
      </div>

      {/* 3-BUTTON BOTTOM NAVIGATION BAR: "Call Me" | "Tip Me" | "Let's Chat" */}
      <nav
        aria-label="Player Card Actions"
        className="shrink-0 border-t-2 border-[#E7BA5A]/55 bg-[#0C0906]/98 backdrop-blur-md px-3 py-2.5 z-30"
      >
        <div className="w-full max-w-[480px] mx-auto grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('button');
              setBottomPanel('call');
            }}
            className={`h-12 rounded-2xl border flex flex-col items-center justify-center gap-0.5 text-[11px] font-black tracking-tight cursor-pointer active:scale-95 transition-all ${
              bottomPanel === 'call'
                ? 'bg-[#00D632] border-[#FFF3B0] text-[#052E16]'
                : 'bg-[#17120B] border-[#E7BA5A]/45 text-[#FFE8B0] hover:border-[#FFD60A]'
            }`}
          >
            <Phone className="w-4 h-4" />
            <span>Call Me</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('button');
              setBottomPanel('none');
              setTipOpen(true);
            }}
            className="h-12 rounded-2xl bg-gradient-to-b from-[#F5C56B] to-[#C88A16] border border-[#FFF3B0] text-[#1A0D02] flex flex-col items-center justify-center gap-0.5 text-[11px] font-black tracking-tight shadow-[0_0_16px_rgba(245,197,107,0.35)] cursor-pointer active:scale-95 transition-transform"
          >
            <DollarSign className="w-4 h-4" />
            <span>Tip Me</span>
          </button>

          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('button');
              setBottomPanel('chat');
            }}
            className={`h-12 rounded-2xl border flex flex-col items-center justify-center gap-0.5 text-[11px] font-black tracking-tight cursor-pointer active:scale-95 transition-all ${
              bottomPanel === 'chat'
                ? 'bg-[#00D632] border-[#FFF3B0] text-[#052E16]'
                : 'bg-[#17120B] border-[#E7BA5A]/45 text-[#FFE8B0] hover:border-[#FFD60A]'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            <span>Let&apos;s Chat</span>
          </button>
        </div>
      </nav>

      {/* "CALL ME" PRIVATE SHEET */}
      {bottomPanel === 'call' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-[360px] rounded-3xl border-2 border-[#E7BA5A] bg-gradient-to-b from-[#1F140A] to-[#08150E] p-5 text-center space-y-4 shadow-[0_24px_64px_rgba(0,0,0,0.95)]">
            <div className="flex justify-end -mb-2">
              <button
                type="button"
                onClick={() => setBottomPanel('none')}
                aria-label="Close call panel"
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative w-24 h-24 rounded-full overflow-hidden mx-auto border-2 border-[#4ADE80] shadow-[0_0_24px_rgba(74,222,128,0.5)]">
              <img
                src={DEFAULT_WIN_PREVIEW_IMAGE}
                alt="Maya live call preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#86EFAC]">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF3B30] opacity-85" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FF3B30]" />
                </span>
                <span>
                  1-on-1 Line Ready · {Math.floor(callSeconds / 60)}:
                  {String(callSeconds % 60).padStart(2, '0')}
                </span>
              </div>
              <h3 className="text-lg font-black text-white mt-1">Call Maya Privately</h3>
              <p className="text-xs text-white/70 mt-1">
                Direct private voice line connected to your Big Tipz Card.
              </p>
            </div>

            {dialHref ? (
              <a
                href={dialHref}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#059669] to-[#00D632] text-[#052E16] text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 fill-current" />
                <span>Dial Now</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('match', 0.6);
                  setBottomPanel('none');
                }}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#059669] to-[#00D632] text-[#052E16] text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Phone className="w-4 h-4 fill-current" />
                <span>End Preview Call</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* "LET'S CHAT" PRIVATE 1-ON-1 SHEET */}
      {bottomPanel === 'chat' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-[440px] h-[72vh] sm:h-[540px] rounded-t-3xl sm:rounded-3xl border-2 border-[#E7BA5A]/75 bg-[#110C07] flex flex-col overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.95)]">
            <div className="shrink-0 px-4 py-3 border-b border-[#E7BA5A]/30 flex items-center justify-between bg-black/45">
              <div className="flex items-center gap-2.5">
                <img
                  src={DEFAULT_WIN_PREVIEW_IMAGE}
                  alt="Maya"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover object-top border border-[#E7BA5A]"
                />
                <div>
                  <p className="text-sm font-black text-[#FFE8B0] leading-tight">Maya</p>
                  <p className="text-[10.5px] font-semibold text-[#86EFAC]">Private 1-on-1 Thread</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBottomPanel('none')}
                aria-label="Close chat"
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-4 space-y-2.5">
              {playerCard.chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'player' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs leading-snug ${
                      msg.sender === 'player'
                        ? 'bg-[#00D632] text-[#052E16] font-bold rounded-br-sm'
                        : 'bg-white/10 text-white border border-white/15 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSubmitChat}
              className="shrink-0 p-3 border-t border-white/10 bg-black/50 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="Write a private message..."
                className="flex-1 h-10 rounded-full bg-white/10 border border-white/20 px-4 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#FFD60A]"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="w-10 h-10 rounded-full bg-[#E7BA5A] text-[#1A0D02] flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* UNLOCKED CREATOR CARD REPLAY VIEWER */}
      {selectedCard && (
        <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-3">
          <div className="relative w-full max-w-[400px] h-[82vh] rounded-3xl overflow-hidden border-2 border-[#E7BA5A] bg-black shadow-[0_24px_72px_rgba(0,0,0,0.95)]">
            {rewardVideos[selectedCard.level]?.objectUrl ? (
              <video
                src={rewardVideos[selectedCard.level].objectUrl || undefined}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={selectedCard.portraitUrl || DEFAULT_WIN_PREVIEW_IMAGE}
                alt={`${selectedCard.creatorName} Level ${selectedCard.level}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            )}
            <div className="absolute inset-x-0 top-0 p-3 bg-gradient-to-b from-black/85 to-transparent flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-black/70 border border-[#FFD60A]/70 text-[11px] font-black uppercase text-[#FFE8B0]">
                {selectedCard.creatorName} · Level {selectedCard.level}
              </span>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                aria-label="Close card preview"
                className="w-9 h-9 rounded-full bg-black/70 border border-white/25 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* "TIP ME" MODAL (KEPT STRICTLY INSIDE BIG TIPZ CARD DASHBOARD) */}
      {tipOpen && (
        <TipScaleModal
          creatorName="Maya"
          playerCredits={Math.round(playerCard.balance * 1000)}
          integrations={integrations}
          onSendTip={handleDashboardTip}
          onClose={() => setTipOpen(false)}
        />
      )}

      <TermsOfServiceModal open={showTos} onClose={() => setShowTos(false)} />
    </div>
  );
};
