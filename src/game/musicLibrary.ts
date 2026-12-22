import type { LevelMusicSlot } from './creatorConfigStore';

export const MAX_PLAYLIST_TRACKS = 12;
export const PLAYLIST_KEY_OFFSET = 100; // Stored in existing STORE_LEVEL_MUSIC with keys 101..112
const PLAYLIST_TITLES_KEY = 'modesty_match_playlist_titles_v1';

export const DEFAULT_STARTER_TRACKS: Record<number, { title: string; src: string }> = {
  1: { title: 'BIG TIPZ', src: '/egypt-match/media/BIG TIPZ.webm' },
  2: { title: 'Queens on the Rise', src: '/egypt-match/media/QUEENS ON THE RISE (Cover).webm' },
  3: { title: 'Brave Hero', src: '/egypt-match/media/Brave Hero.webm' },
  4: { title: 'Underground', src: '/egypt-match/media/Underground.webm' },
};

export interface PlaylistTrackItem {
  slot: number; // 1..12
  storageKey: number; // 101..112
  title: string;
  src: string | null;
  isUploaded: boolean;
  isBuiltIn: boolean;
  fileName: string | null;
  durationSec: number | null;
}

export function getTrackStorageKey(slot: number): number {
  return PLAYLIST_KEY_OFFSET + Math.max(1, Math.min(MAX_PLAYLIST_TRACKS, Math.floor(slot)));
}

export function loadPlaylistTitles(): Record<number, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PLAYLIST_TITLES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<number, string> = {};
    for (let i = 1; i <= MAX_PLAYLIST_TRACKS; i += 1) {
      const val = parsed[String(i)];
      if (typeof val === 'string' && val.trim()) {
        out[i] = val.trim();
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function savePlaylistTitles(titles: Record<number, string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLAYLIST_TITLES_KEY, JSON.stringify(titles));
  } catch {
    // Ignore storage quota errors
  }
}

export function resolvePlaylistTracks(
  levelMusicSlots: Record<number, LevelMusicSlot>,
  customTitles: Record<number, string>
): PlaylistTrackItem[] {
  const items: PlaylistTrackItem[] = [];
  for (let slot = 1; slot <= MAX_PLAYLIST_TRACKS; slot += 1) {
    const storageKey = getTrackStorageKey(slot);
    const stored = levelMusicSlots[storageKey];
    const starter = DEFAULT_STARTER_TRACKS[slot];
    const customTitle = customTitles[slot]?.trim();

    if (stored?.mode === 'custom' && stored.customObjectUrl) {
      items.push({
        slot,
        storageKey,
        title: customTitle || stored.customFileName?.replace(/\.[^.]+$/, '') || `Track ${slot}`,
        src: stored.customObjectUrl,
        isUploaded: true,
        isBuiltIn: false,
        fileName: stored.customFileName || `Track ${slot}.mp3`,
        durationSec: stored.durationSec ?? null,
      });
    } else if (starter) {
      items.push({
        slot,
        storageKey,
        title: customTitle || starter.title,
        src: starter.src,
        isUploaded: false,
        isBuiltIn: true,
        fileName: starter.title,
        durationSec: null,
      });
    } else {
      items.push({
        slot,
        storageKey,
        title: customTitle || `Track ${slot}`,
        src: null,
        isUploaded: false,
        isBuiltIn: false,
        fileName: null,
        durationSec: null,
      });
    }
  }
  return items;
}
