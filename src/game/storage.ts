import type { SaveState } from './types';

const STORAGE_KEY = 'modesty_match_save_v1';
const LEGACY_STORAGE_KEY = 'egypt_match_save_v1';

export const DEFAULT_SAVE: SaveState = {
  unlockedLevel: 1,
  starsByLevel: {},
  plus20Chances: 5,
  musicEnabled: false,
  musicVolume: 0.5,
  soundEnabled: true,
  paidUnlocked: false,
};

export function loadSaveState(): SaveState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    return {
      unlockedLevel:
        typeof parsed.unlockedLevel === 'number' && parsed.unlockedLevel >= 1
          ? Math.min(120, Math.floor(parsed.unlockedLevel))
          : 1,
      starsByLevel:
        parsed.starsByLevel && typeof parsed.starsByLevel === 'object'
          ? parsed.starsByLevel
          : {},
      plus20Chances:
        typeof parsed.plus20Chances === 'number' && parsed.plus20Chances >= 0
          ? Math.floor(parsed.plus20Chances)
          : 5,
      musicEnabled: parsed.musicEnabled ?? true,
      musicVolume:
        typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)
          ? Math.max(0, Math.min(1, parsed.musicVolume))
          : 0.35,
      soundEnabled: parsed.soundEnabled ?? true,
      paidUnlocked: parsed.paidUnlocked ?? false,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function persistSaveState(state: SaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetSaveState(): SaveState {
  const fresh: SaveState = { ...DEFAULT_SAVE };
  persistSaveState(fresh);
  return fresh;
}
