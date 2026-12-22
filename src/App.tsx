import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, Gamepad2, Mic } from 'lucide-react';
import { EgyptMatchGame } from './game/EgyptMatchGame';
import { BackstagePanel } from './game/BackstagePanel';
import { CreatorOnboardingSplash } from './game/CreatorOnboardingSplash';
import { MusicPlayerDropdown } from './game/MusicPlayerDropdown';
import { PlayerCardDashboard } from './game/PlayerCardDashboard';
import { audioManager } from './game/audio';
import {
  GLOBAL_MUSIC_LEVEL_KEY,
  createDefaultLevelMusicMap,
  createDefaultMediaMap,
  createDefaultRewardVideoMap,
  loadAllCreatorMedia,
  loadAllLevelMusic,
  loadAllRewardVideos,
  loadCreatorIntegrations,
  loadCustomMusicUnlocked,
  loadTipLedger,
  normalizeCheckoutUrl,
  saveCreatorIntegrations,
  saveCustomMusicUnlocked,
  saveTipLedger,
  type CreatorIntegrations,
  type LevelMusicSlot,
  type RewardVideoMilestone,
  type RewardVideoSlot,
  type SlotLevelId,
  type StoredMediaSlot,
  type TipActivityItem,
  type TipLedgerState,
} from './game/creatorConfigStore';
import {
  formatUsd,
  loadPlayerCardState,
  savePlayerCardState,
  type PlayerCardState,
  type UnlockActionType,
} from './game/playerCardStore';

type AppMode = 'game' | 'player_card' | 'backstage';
type BackstageStage = 'splash' | 'studio';

function resolveInitialRoute(): { appMode: AppMode; backstageStage: BackstageStage } {
  if (typeof window === 'undefined') {
    return { appMode: 'game', backstageStage: 'splash' };
  }

  const params = new URLSearchParams(window.location.search);

  // Regular player links (?creator=...) always route straight into the playable MODESTY MATCH game screen
  if (params.has('creator')) {
    return { appMode: 'game', backstageStage: 'splash' };
  }

  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const modeParam = (params.get('mode') || params.get('route') || '').toLowerCase();

  const isBackstageSetupRoute =
    path.endsWith('/backstage') ||
    path.endsWith('/setup') ||
    hash === '#backstage' ||
    hash === '#setup' ||
    modeParam === 'backstage' ||
    modeParam === 'setup' ||
    params.get('backstage') === '1' ||
    params.get('setup') === '1';

  if (isBackstageSetupRoute) {
    return { appMode: 'backstage', backstageStage: 'splash' };
  }

  return { appMode: 'game', backstageStage: 'splash' };
}

export default function App() {
  const [initialRoute] = useState(() => resolveInitialRoute());
  const [appMode, setAppMode] = useState<AppMode>(initialRoute.appMode);
  const [backstageStage, setBackstageStage] = useState<BackstageStage>(
    initialRoute.backstageStage
  );
  const [mediaSlots, setMediaSlots] = useState<Record<string, StoredMediaSlot>>(() =>
    createDefaultMediaMap()
  );
  const [levelMusicSlots, setLevelMusicSlots] = useState<Record<number, LevelMusicSlot>>(() =>
    createDefaultLevelMusicMap()
  );
  const [rewardVideos, setRewardVideos] = useState<Record<RewardVideoMilestone, RewardVideoSlot>>(() =>
    createDefaultRewardVideoMap()
  );
  const [customMusicUnlocked, setCustomMusicUnlocked] = useState<boolean>(() =>
    loadCustomMusicUnlocked()
  );
  const [integrations, setIntegrations] = useState<CreatorIntegrations>(() =>
    loadCreatorIntegrations()
  );
  const [tipLedger, setTipLedger] = useState<TipLedgerState>(() => loadTipLedger());
  const [playerCard, setPlayerCard] = useState<PlayerCardState>(() => loadPlayerCardState());
  const [creditToast, setCreditToast] = useState<string | null>(null);

  useEffect(() => {
    void loadAllCreatorMedia().then((loaded) => {
      setMediaSlots(loaded);
    });
    void loadAllLevelMusic().then((loadedMusic) => {
      setLevelMusicSlots(loadedMusic);
      audioManager.setLevelMusicMap(loadedMusic);
    });
    void loadAllRewardVideos().then((loadedVideos) => {
      setRewardVideos(loadedVideos);
    });
  }, []);

  // PayPal Auto-Return support: ?addcredits=20000 ($1 = 1,000 Credits)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rawAdd = params.get('addcredits');
    if (!rawAdd) return;
    const parsedCredits = Math.floor(Number(rawAdd));
    if (!Number.isFinite(parsedCredits) || parsedCredits <= 0) return;

    const dollarValue = Math.round((parsedCredits / 1000) * 100) / 100;
    setPlayerCard((prev) => {
      const next: PlayerCardState = {
        ...prev,
        balance: Math.round((prev.balance + dollarValue) * 100) / 100,
      };
      savePlayerCardState(next);
      return next;
    });
    setTipLedger((prev) => {
      const next: TipLedgerState = {
        ...prev,
        playerCredits: prev.playerCredits + parsedCredits,
      };
      saveTipLedger(next);
      return next;
    });

    setCreditToast(`+${parsedCredits.toLocaleString()} Credits Added! ($${dollarValue.toFixed(2)})`);
    const timer = window.setTimeout(() => setCreditToast(null), 5000);

    // Clean query string so refreshing won't double-credit
    params.delete('addcredits');
    const cleanSearch = params.toString();
    const nextUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', nextUrl);

    return () => window.clearTimeout(timer);
  }, []);

  // Direct City Radar game invite link support: ?invite=1
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('invite') !== '1') return;

    setCreditToast('She just invited you to play her new level!');
    const timer = window.setTimeout(() => setCreditToast(null), 5500);

    params.delete('invite');
    const cleanSearch = params.toString();
    const nextUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', nextUrl);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const syncFromUrl = () => {
      const next = resolveInitialRoute();
      setAppMode(next.appMode);
      setBackstageStage(next.backstageStage);
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  useEffect(() => {
    audioManager.setLevelMusicMap(levelMusicSlots);
  }, [levelMusicSlots]);

  useEffect(() => {
    const globalUrl =
      levelMusicSlots[GLOBAL_MUSIC_LEVEL_KEY]?.customObjectUrl ||
      normalizeCheckoutUrl(integrations.bgMusicUrl) ||
      null;
    audioManager.setGlobalCustomMusic(globalUrl);
  }, [levelMusicSlots, integrations.bgMusicUrl]);

  useEffect(() => {
    const inBackstage = appMode === 'backstage';
    audioManager.setMusicSuppressed(inBackstage, 'backstage');
    if (inBackstage) {
      audioManager.stopMusic();
      audioManager.stopPoseVoice();
    }
  }, [appMode]);

  const handleOpenBackstage = useCallback(() => {
    audioManager.setMusicSuppressed(true, 'backstage');
    audioManager.stopMusic();
    audioManager.stopPoseVoice();
    setAppMode((prevMode) => {
      if (prevMode !== 'backstage') {
        setBackstageStage('splash');
      }
      return 'backstage';
    });
  }, []);

  const handleUpdateSlot = useCallback((key: string, next: StoredMediaSlot) => {
    setMediaSlots((prev) => {
      const old = prev[key];
      if (
        old?.photoObjectUrl &&
        old.photoObjectUrl !== next.photoObjectUrl &&
        old.photoObjectUrl.startsWith('blob:')
      ) {
        URL.revokeObjectURL(old.photoObjectUrl);
      }
      if (
        old?.voiceObjectUrl &&
        old.voiceObjectUrl !== next.voiceObjectUrl &&
        old.voiceObjectUrl.startsWith('blob:')
      ) {
        URL.revokeObjectURL(old.voiceObjectUrl);
      }
      return { ...prev, [key]: next };
    });
  }, []);

  const handleUpdateLevelMusic = useCallback((level: number, next: LevelMusicSlot) => {
    setLevelMusicSlots((prev) => {
      const old = prev[level];
      if (
        old?.customObjectUrl &&
        old.customObjectUrl !== next.customObjectUrl &&
        old.customObjectUrl.startsWith('blob:')
      ) {
        URL.revokeObjectURL(old.customObjectUrl);
      }
      return { ...prev, [level]: next };
    });
  }, []);

  const handleUpdateRewardVideo = useCallback(
    (milestone: RewardVideoMilestone, next: RewardVideoSlot) => {
      setRewardVideos((prev) => {
        const old = prev[milestone];
        if (
          old?.objectUrl &&
          old.objectUrl !== next.objectUrl &&
          old.objectUrl.startsWith('blob:')
        ) {
          URL.revokeObjectURL(old.objectUrl);
        }
        return { ...prev, [milestone]: next };
      });
    },
    []
  );

  const handleUnlockCustomMusic = useCallback(() => {
    setCustomMusicUnlocked(true);
    saveCustomMusicUnlocked(true);
  }, []);

  const handleUpdateIntegrations = useCallback((next: CreatorIntegrations) => {
    setIntegrations(next);
    saveCreatorIntegrations(next);
  }, []);

  const handleSendTip = useCallback(
    (amount: number, note: string, provider: TipActivityItem['provider']) => {
      const safeAmount = Math.max(1, Math.round(amount * 100) / 100);
      const credits = Math.round(safeAmount * 1000);
      const entry: TipActivityItem = {
        id: `tip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: 'Player (Live Game)',
        amount: safeAmount,
        credits,
        note: note || `Sent a $${safeAmount} tip!`,
        timestamp: Date.now(),
        provider,
      };
      setTipLedger((prev) => {
        const next: TipLedgerState = {
          creatorBalance: Math.round((prev.creatorBalance + safeAmount) * 100) / 100,
          playerCredits: Math.max(0, prev.playerCredits - credits),
          activity: [entry, ...prev.activity].slice(0, 40),
        };
        saveTipLedger(next);
        return next;
      });
    },
    []
  );

  const handleAddBackstageCash = useCallback((amount: number) => {
    const safeAmount = Math.max(1, Math.round(amount * 100) / 100);
    const creditsAdded = Math.round(safeAmount * 1000);
    const entry: TipActivityItem = {
      id: `cash-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: 'Demo Player Tip',
      amount: safeAmount,
      credits: creditsAdded,
      note: 'Added via Backstage Add Cash',
      timestamp: Date.now(),
      provider: 'Bonus',
    };
    setTipLedger((prev) => {
      const next: TipLedgerState = {
        creatorBalance: Math.round((prev.creatorBalance + safeAmount) * 100) / 100,
        playerCredits: prev.playerCredits + creditsAdded,
        activity: [entry, ...prev.activity].slice(0, 40),
      };
      saveTipLedger(next);
      return next;
    });
  }, []);

  const handleAddCredits = useCallback((credits: number) => {
    const safeCredits = Math.max(1, Math.round(credits));
    const dollarValue = Math.round((safeCredits / 1000) * 100) / 100;
    setPlayerCard((prev) => {
      const next: PlayerCardState = {
        ...prev,
        balance: Math.round((prev.balance + dollarValue) * 100) / 100,
      };
      savePlayerCardState(next);
      return next;
    });
    setTipLedger((prev) => {
      const next: TipLedgerState = {
        ...prev,
        playerCredits: prev.playerCredits + safeCredits,
      };
      saveTipLedger(next);
      return next;
    });
  }, []);

  const handlePlayerLogin = useCallback((name: string, email: string) => {
    setPlayerCard((prev) => {
      const next: PlayerCardState = {
        ...prev,
        loggedIn: true,
        playerName: name,
        playerEmail: email,
      };
      savePlayerCardState(next);
      return next;
    });
  }, []);

  const handlePlayerLogout = useCallback(() => {
    setPlayerCard((prev) => {
      const next: PlayerCardState = { ...prev, loggedIn: false };
      savePlayerCardState(next);
      return next;
    });
  }, []);

  const handleReloadPlayerCard = useCallback((amount: number) => {
    const safeAdd = Math.max(1, Math.round(amount * 100) / 100);
    setPlayerCard((prev) => {
      const next: PlayerCardState = {
        ...prev,
        balance: Math.round((prev.balance + safeAdd) * 100) / 100,
      };
      savePlayerCardState(next);
      return next;
    });
  }, []);

  const handleSpendFromPlayerCard = useCallback(
    (amount: number): boolean => {
      const cost = Math.max(0, Math.round(amount * 100) / 100);
      if (playerCard.balance < cost) return false;
      setPlayerCard((prev) => {
        if (prev.balance < cost) return prev;
        const next: PlayerCardState = {
          ...prev,
          balance: Math.max(0, Math.round((prev.balance - cost) * 100) / 100),
        };
        savePlayerCardState(next);
        return next;
      });
      return true;
    },
    [playerCard.balance]
  );

  const handleUnlockCreatorCard = useCallback(
    (payload: {
      level: SlotLevelId;
      creatorName: string;
      portraitUrl: string;
      unlockType: UnlockActionType;
      amountPaid: number;
    }) => {
      setPlayerCard((prev) => {
        const entry = {
          id: `card-${payload.level}-${Date.now()}`,
          level: payload.level,
          creatorName: payload.creatorName,
          portraitUrl: payload.portraitUrl,
          unlockType: payload.unlockType,
          amountPaid: payload.amountPaid,
          unlockedAt: Date.now(),
        };
        const nextLevels = Array.from(new Set([...prev.unlockedLevels, payload.level])).sort(
          (a, b) => a - b
        );
        const next: PlayerCardState = {
          ...prev,
          unlockedLevels: nextLevels,
          unlockedCards: [entry, ...prev.unlockedCards].slice(0, 40),
        };
        savePlayerCardState(next);
        return next;
      });
    },
    []
  );

  const handleSendPlayerChat = useCallback((text: string) => {
    setPlayerCard((prev) => {
      const next: PlayerCardState = {
        ...prev,
        chatMessages: [
          ...prev.chatMessages,
          { id: `pmsg-${Date.now()}`, sender: 'player', text, timestamp: Date.now() },
        ],
      };
      savePlayerCardState(next);
      return next;
    });

    window.setTimeout(() => {
      setPlayerCard((prev) => {
        const next: PlayerCardState = {
          ...prev,
          chatMessages: [
            ...prev.chatMessages,
            {
              id: `cmsg-${Date.now()}`,
              sender: 'creator',
              text: "I love hearing from you. Keep spinning or tap Call Me anytime you want my voice.",
              timestamp: Date.now(),
            },
          ],
        };
        savePlayerCardState(next);
        return next;
      });
    }, 1000);
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0B0E14] text-[#E6EDF3]">
      {/* Top Bar: MODESTY MATCH brand on left, Play Game and Backstage buttons on right */}
      <header className="h-12 shrink-0 border-b border-[#1E2634] bg-[#0F131B] px-5 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => setAppMode('game')}
          className="font-editorial text-base font-bold tracking-tight text-[#F5EFE6] whitespace-nowrap shrink-0 cursor-pointer"
        >
          MODESTY MATCH
        </button>

        <nav className="flex items-center gap-1.5 sm:gap-2.5 text-sm font-medium shrink-0">
          <MusicPlayerDropdown levelMusicSlots={levelMusicSlots} align="right" compact />

          <button
            type="button"
            onClick={() => setAppMode('game')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              appMode === 'game'
                ? 'bg-[#231810] text-[#F5EFE6] border border-[#D4A15A]/50'
                : 'text-[#8B949E] border border-transparent hover:text-[#E6EDF3]'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5 text-[#D4A15A]" />
            <span className="hidden sm:inline">Play Game</span>
          </button>

          <button
            type="button"
            onClick={() => setAppMode('player_card')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              appMode === 'player_card'
                ? 'bg-[#0C261A] text-[#86EFAC] border border-[#4ADE80]/60'
                : 'text-[#86EFAC]/85 border border-[#4ADE80]/25 hover:text-[#86EFAC] hover:border-[#4ADE80]/50'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-[#4ADE80]" />
            <span>My Card</span>
            <span className="text-[10.5px] font-black tabular-nums opacity-90 hidden sm:inline">
              {formatUsd(playerCard.balance)}
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenBackstage}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              appMode === 'backstage'
                ? 'bg-[#231810] text-[#F5EFE6] border border-[#D4A15A]/50'
                : 'text-[#8B949E] border border-transparent hover:text-[#E6EDF3]'
            }`}
          >
            <Mic className="w-3.5 h-3.5 text-[#D4A15A]" />
            <span>Backstage</span>
          </button>
        </nav>
      </header>

      {/* Main Content Area locked to remaining viewport height */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {appMode === 'game' ? (
          <EgyptMatchGame
            mediaSlots={mediaSlots}
            levelMusicSlots={levelMusicSlots}
            rewardVideos={rewardVideos}
            integrations={integrations}
            tipLedger={tipLedger}
            playerBalance={playerCard.balance}
            unlockedLevels={playerCard.unlockedLevels}
            onSendTip={handleSendTip}
            onSpendFromCard={handleSpendFromPlayerCard}
            onAddCredits={handleAddCredits}
            onUnlockCard={handleUnlockCreatorCard}
            onOpenPlayerDashboard={() => setAppMode('player_card')}
            onUpdateSlot={handleUpdateSlot}
            onUpdateLevelMusic={handleUpdateLevelMusic}
            onUpdateRewardVideo={handleUpdateRewardVideo}
            onUpdateIntegrations={handleUpdateIntegrations}
            onOpenBackstage={handleOpenBackstage}
          />
        ) : appMode === 'player_card' ? (
          <PlayerCardDashboard
            playerCard={playerCard}
            mediaSlots={mediaSlots}
            levelMusicSlots={levelMusicSlots}
            integrations={integrations}
            tipLedger={tipLedger}
            rewardVideos={rewardVideos}
            onLogin={handlePlayerLogin}
            onLogout={handlePlayerLogout}
            onReloadBalance={handleReloadPlayerCard}
            onSendChatMessage={handleSendPlayerChat}
            onSendTip={handleSendTip}
            onSpendFromCard={handleSpendFromPlayerCard}
            onBackToGame={() => setAppMode('game')}
          />
        ) : backstageStage === 'splash' ? (
          <CreatorOnboardingSplash onStartUpload={() => setBackstageStage('studio')} />
        ) : (
          <BackstagePanel
            mediaSlots={mediaSlots}
            levelMusicSlots={levelMusicSlots}
            rewardVideos={rewardVideos}
            customMusicUnlocked={customMusicUnlocked}
            integrations={integrations}
            tipLedger={tipLedger}
            onAddCash={handleAddBackstageCash}
            onUpdateSlot={handleUpdateSlot}
            onUpdateLevelMusic={handleUpdateLevelMusic}
            onUpdateRewardVideo={handleUpdateRewardVideo}
            onUnlockCustomMusic={handleUnlockCustomMusic}
            onUpdateIntegrations={handleUpdateIntegrations}
            onClose={() => setAppMode('game')}
          />
        )}
      </main>

      {creditToast && (
        <div
          role="status"
          className="fixed top-14 left-1/2 -translate-x-1/2 z-[130] px-4 py-2 rounded-full bg-gradient-to-r from-[#064E3B] via-[#059669] to-[#064E3B] border-2 border-[#4ADE80] text-white text-xs font-black tracking-wide shadow-[0_8px_30px_rgba(16,185,129,0.5)] whitespace-nowrap"
        >
          {creditToast}
        </div>
      )}
    </div>
  );
}
