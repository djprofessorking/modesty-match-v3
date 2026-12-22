import type { SlotLevelId } from './creatorConfigStore';

export const PLAYER_CARD_STORAGE_KEY = 'modesty_match_player_card_v1';
export const EARLY_LAUNCH_CARD_BALANCE = 20.0;
export const DEFAULT_WIN_PREVIEW_IMAGE = '/src/assets/images/pink_housecoat_selfie_1797862916010.jpg';

export type UnlockActionType = 'talk' | 'chat';

export interface UnlockedCreatorCard {
  id: string;
  level: SlotLevelId;
  creatorName: string;
  portraitUrl: string;
  unlockType: UnlockActionType;
  amountPaid: number;
  unlockedAt: number;
}

export interface PlayerDirectMessage {
  id: string;
  sender: 'player' | 'creator';
  text: string;
  timestamp: number;
}

export interface PlayerCardState {
  loggedIn: boolean;
  playerName: string;
  playerEmail: string;
  balance: number;
  earlyLaunchGranted: boolean;
  unlockedLevels: number[];
  unlockedCards: UnlockedCreatorCard[];
  chatMessages: PlayerDirectMessage[];
}

export const DEFAULT_PLAYER_CARD_STATE: PlayerCardState = {
  loggedIn: false,
  playerName: '',
  playerEmail: '',
  balance: EARLY_LAUNCH_CARD_BALANCE,
  earlyLaunchGranted: true,
  unlockedLevels: [1],
  unlockedCards: [],
  chatMessages: [
    {
      id: 'welcome-maya-1',
      sender: 'creator',
      text: "Hey love, welcome to your private Big Tipz Card. You've got $20.00 ready to use anytime you want to talk or chat 1-on-1.",
      timestamp: Date.now() - 1000 * 60 * 12,
    },
  ],
};

function sanitizeBalance(value: unknown): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : EARLY_LAUNCH_CARD_BALANCE;
  return Math.max(0, Math.round(num * 100) / 100);
}

export function loadPlayerCardState(): PlayerCardState {
  if (typeof window === 'undefined') {
    return DEFAULT_PLAYER_CARD_STATE;
  }
  try {
    const raw = window.localStorage.getItem(PLAYER_CARD_STORAGE_KEY);
    if (!raw) return DEFAULT_PLAYER_CARD_STATE;
    const parsed = JSON.parse(raw) as Partial<PlayerCardState>;
    const unlockedCards = Array.isArray(parsed.unlockedCards)
      ? parsed.unlockedCards.filter(
          (item): item is UnlockedCreatorCard =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.level === 'number' &&
            item.level >= 1 &&
            item.level <= 20 &&
            typeof item.portraitUrl === 'string'
        )
      : [];
    const unlockedLevelsRaw = Array.isArray(parsed.unlockedLevels)
      ? parsed.unlockedLevels.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 20)
      : [];
    const cardLevelNums = unlockedCards.map((c) => c.level);
    const unlockedLevels = Array.from(new Set([1, ...unlockedLevelsRaw, ...cardLevelNums])).sort(
      (a, b) => a - b
    );
    const chatMessages =
      Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0
        ? parsed.chatMessages.filter(
            (m): m is PlayerDirectMessage =>
              Boolean(m) &&
              typeof m.id === 'string' &&
              (m.sender === 'player' || m.sender === 'creator') &&
              typeof m.text === 'string'
          )
        : DEFAULT_PLAYER_CARD_STATE.chatMessages;

    return {
      loggedIn: Boolean(parsed.loggedIn),
      playerName: typeof parsed.playerName === 'string' ? parsed.playerName : '',
      playerEmail: typeof parsed.playerEmail === 'string' ? parsed.playerEmail : '',
      balance: sanitizeBalance(parsed.balance),
      earlyLaunchGranted: parsed.earlyLaunchGranted !== false,
      unlockedLevels,
      unlockedCards,
      chatMessages,
    };
  } catch {
    return DEFAULT_PLAYER_CARD_STATE;
  }
}

export function savePlayerCardState(state: PlayerCardState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLAYER_CARD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatUsd(amount: number): string {
  return `$${Math.max(0, amount).toFixed(2)}`;
}
