export interface CoachPromptItem {
  id: string;
  sender: string;
  role: 'AI Coach' | 'Admin Tip';
  timestamp: string;
  durationSec: number;
  title: string;
  transcript: string;
}

export interface CreatorVoiceReply {
  id: string;
  promptId: string;
  createdAt: number;
  durationSec: number;
  audioDataUrl: string | null;
  label: string;
}

const REPLIES_STORAGE_KEY = 'modesty_match_coach_voice_replies_v1';

export const AI_COACH_PROMPTS: CoachPromptItem[] = [
  {
    id: 'coach-pacing-1',
    sender: 'AI Coach',
    role: 'AI Coach',
    timestamp: 'Today · 10:15 AM',
    durationSec: 28,
    title: 'Pace Levels 1–5 for fast early wins',
    transcript:
      'Keep your win-rate slider around 1 in 3 or 1 in 4 for new players so they hit Level 1 and Level 2 quickly, see your vertical teaser video, and build momentum toward Level 20.',
  },
  {
    id: 'coach-mp4-2',
    sender: 'Admin Tips',
    role: 'Admin Tip',
    timestamp: 'Today · 11:40 AM',
    durationSec: 34,
    title: 'Record natural 9:16 direct-to-camera MP4s',
    transcript:
      'Hold your camera vertical, smile, and speak like you are sending a personal voice note to one VIP. Start with everyday glam on Levels 1 to 6, then escalate your energy toward Level 20.',
  },
  {
    id: 'coach-pricing-3',
    sender: 'AI Coach',
    role: 'AI Coach',
    timestamp: 'Today · 1:22 PM',
    durationSec: 24,
    title: 'Price Talk higher than Chat for better tips',
    transcript:
      'Keeping Talk priced above Chat gives casual players an easy $5.99 entry point while motivating your top spenders to pay extra for live 1-on-1 voice time and keep unlocking the blurred map.',
  },
  {
    id: 'coach-blur-4',
    sender: 'Admin Tips',
    role: 'Admin Tip',
    timestamp: 'Today · 3:05 PM',
    durationSec: 29,
    title: 'Use blurred cards on Levels 3–20 to drive FOMO',
    transcript:
      'When players open the 20-level map and see blurred locked frames with golden lock icons, curiosity keeps them spinning. Reply with a warm voice note here once you upload your next batch of MP4s.',
  },
];

export function loadCoachVoiceReplies(): Record<string, CreatorVoiceReply[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(REPLIES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CreatorVoiceReply[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCoachVoiceReplies(next: Record<string, CreatorVoiceReply[]>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REPLIES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues for large blobs
  }
}
