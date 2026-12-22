import React, { useEffect, useState } from 'react';
import { SlotMachineStage } from './SlotMachineStage';
import { audioManager } from './audio';
import { loadSaveState, persistSaveState } from './storage';
import {
  TOTAL_LEVELS,
  type CreatorIntegrations,
  type LevelMusicSlot,
  type RewardVideoMilestone,
  type RewardVideoSlot,
  type SlotLevelId,
  type StoredMediaSlot,
  type TipActivityItem,
  type TipLedgerState,
} from './creatorConfigStore';
import type { UnlockActionType } from './playerCardStore';
import type { SaveState } from './types';

interface EgyptMatchGameProps {
  mediaSlots: Record<string, StoredMediaSlot>;
  levelMusicSlots: Record<number, LevelMusicSlot>;
  rewardVideos: Record<RewardVideoMilestone, RewardVideoSlot>;
  integrations: CreatorIntegrations;
  tipLedger: TipLedgerState;
  playerBalance: number;
  unlockedLevels: number[];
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
  onUpdateSlot: (key: string, next: StoredMediaSlot) => void;
  onUpdateLevelMusic: (level: number, next: LevelMusicSlot) => void;
  onUpdateRewardVideo: (milestone: RewardVideoMilestone, next: RewardVideoSlot) => void;
  onUpdateIntegrations: (next: CreatorIntegrations) => void;
  onOpenBackstage: () => void;
}

export const EgyptMatchGame: React.FC<EgyptMatchGameProps> = ({
  mediaSlots,
  levelMusicSlots,
  rewardVideos,
  integrations,
  tipLedger,
  playerBalance,
  unlockedLevels,
  onSendTip,
  onSpendFromCard,
  onAddCredits,
  onUnlockCard,
  onOpenPlayerDashboard,
  onUpdateSlot,
  onUpdateLevelMusic,
  onUpdateRewardVideo,
  onUpdateIntegrations,
  onOpenBackstage,
}) => {
  const [save, setSave] = useState<SaveState>(() => loadSaveState());

  useEffect(() => {
    audioManager.setPreferences(save.musicEnabled, save.soundEnabled, save.musicVolume);
    persistSaveState(save);
  }, [save]);

  useEffect(() => {
    audioManager.setActiveLevel(1);
  }, []);

  const handleToggleMusic = () => {
    setSave((prev) => ({
      ...prev,
      musicEnabled: !prev.musicEnabled,
      musicVolume: !prev.musicEnabled && prev.musicVolume <= 0 ? 0.35 : prev.musicVolume,
    }));
  };

  const handleChangeMusicVolume = (volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    audioManager.unlock();
    audioManager.setMusicVolume(clamped);
    setSave((prev) => ({
      ...prev,
      musicVolume: clamped,
      musicEnabled: clamped > 0,
    }));
  };

  const handlePayUnlocked = () => {
    setSave((prev) => ({
      ...prev,
      paidUnlocked: true,
      unlockedLevel: Math.max(prev.unlockedLevel, TOTAL_LEVELS),
    }));
  };

  return (
    <SlotMachineStage
      mediaSlots={mediaSlots}
      levelMusicSlots={levelMusicSlots}
      rewardVideos={rewardVideos}
      integrations={integrations}
      tipLedger={tipLedger}
      playerBalance={playerBalance}
      unlockedLevels={unlockedLevels}
      musicEnabled={save.musicEnabled}
      musicVolume={save.musicVolume}
      paidUnlocked={save.paidUnlocked}
      onPayUnlocked={handlePayUnlocked}
      onSendTip={onSendTip}
      onSpendFromCard={onSpendFromCard}
      onAddCredits={onAddCredits}
      onUnlockCard={onUnlockCard}
      onOpenPlayerDashboard={onOpenPlayerDashboard}
      onToggleMusic={handleToggleMusic}
      onChangeMusicVolume={handleChangeMusicVolume}
      onUpdateSlot={onUpdateSlot}
      onUpdateLevelMusic={onUpdateLevelMusic}
      onUpdateRewardVideo={onUpdateRewardVideo}
      onUpdateIntegrations={onUpdateIntegrations}
      onOpenBackstage={onOpenBackstage}
    />
  );
};
