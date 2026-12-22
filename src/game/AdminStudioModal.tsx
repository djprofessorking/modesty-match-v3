import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CreditCard,
  DollarSign,
  Headphones,
  Image as ImageIcon,
  Layers,
  Link2,
  Lock,
  Music,
  Palette,
  PhoneCall,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { AICoachVoiceThread } from './AICoachVoiceThread';
import { TwelveTrackUploader } from './TwelveTrackUploader';
import { audioManager } from './audio';
import { secretTipsPlayer } from './secretTipsPlayer';
import {
  ASSET_KEY_BG_HIGHER_LEVELS,
  ASSET_KEY_BG_LEVEL_1,
  ASSET_KEY_CABINET_FRAME,
  ASSET_KEY_CARD_BACK,
  ASSET_KEY_VIP_CARD,
  CABINET_SKINS,
  DEFAULT_SOUNDTRACK_TITLE,
  LEVEL_DEFINITIONS,
  MAX_CUSTOM_CARD_LEVEL,
  SLOT_LEVEL_IDS,
  TOTAL_LEVELS,
  clearAssetPhoto,
  clearRewardVideo,
  clearSecretTipAudio,
  loadAllSecretTipAudio,
  loadSecretTipChapters,
  makeLevelThumbKey,
  makeSlotKey,
  measureAudioDuration,
  measureVideoDuration,
  normalizeCheckoutUrl,
  saveAssetPhotoFile,
  saveAssetPhotoUrl,
  saveRewardVideo,
  saveSecretTipAudio,
  saveSecretTipChapters,
  type CabinetSkinId,
  type CreatorIntegrations,
  type LevelMusicSlot,
  type RewardVideoMilestone,
  type RewardVideoSlot,
  type SecretTipAudioSlot,
  type SecretTipChapterDef,
  type SlotLevelId,
  type StoredMediaSlot,
} from './creatorConfigStore';

export type AdminStudioTab = 'reels' | 'skins' | 'odds_ai' | 'audio_pay';

interface AdminStudioModalProps {
  mediaSlots: Record<string, StoredMediaSlot>;
  levelMusicSlots: Record<number, LevelMusicSlot>;
  rewardVideos: Record<RewardVideoMilestone, RewardVideoSlot>;
  integrations: CreatorIntegrations;
  onUpdateSlot: (key: string, next: StoredMediaSlot) => void;
  onUpdateLevelMusic: (level: number, next: LevelMusicSlot) => void;
  onUpdateRewardVideo: (milestone: RewardVideoMilestone, next: RewardVideoSlot) => void;
  onUpdateIntegrations: (next: CreatorIntegrations) => void;
  onClose: () => void;
  musicEnabled?: boolean;
  musicVolume?: number;
  onToggleMusic?: () => void;
  onChangeMusicVolume?: (volume: number) => void;
  initialTab?: AdminStudioTab;
}

const ADMIN_PIN = '1234';
export const DEFAULT_LEVEL1_PLACEHOLDER_IMG = '/assets/aistudio/image_146a27f7.png';
const DEFAULT_VIP_CARD_IMG = '/assets/aistudio/bigtipzcard_fcdda2b1.png';
const DEFAULT_CABINET_IMG = '/assets/aistudio/image_902ad1c6_68f688f2.jpg';
const DEFAULT_REEL_IMGS = [
  '/assets/aistudio/slot_reel_1.jpg',
  '/assets/aistudio/slot_reel_2.jpg',
  '/assets/aistudio/slot_reel_3.jpg',
] as const;

interface RetentionAdvice {
  badge: string;
  badgeClass: string;
  headline: string;
  tip: string;
  secondaryTip: string;
}

function getRetentionCoachAdvice(winOneIn: number, nearMissRate: number): RetentionAdvice {
  const hitPct = Math.round((1 / Math.max(1, winOneIn)) * 100);

  if (winOneIn <= 3) {
    return {
      badge: 'Hot Streak Mode',
      badgeClass: 'bg-[#059669]/25 border-[#4ADE80]/60 text-[#86EFAC]',
      headline: `Fast wins (${hitPct}% hit rate) — great for first-time players.`,
      tip: 'Pacing a win every 3 spins hooks brand-new visitors fast and triggers your reaction video before they swipe away.',
      secondaryTip:
        nearMissRate >= 45
          ? 'Keep near-misses around 25–40% when wins are already frequent so every jackpot still feels earned.'
          : 'Once regulars start staying past 10 spins, slide odds to 1 in 4 or 1 in 5 to build bigger anticipation.',
    };
  }

  if (winOneIn <= 5) {
    return {
      badge: 'Sweet Spot',
      badgeClass: 'bg-[#E5BE7A]/25 border-[#F5C56B] text-[#FFE8B0]',
      headline: `Balanced pacing (${hitPct}% hit rate) keeps players spinning longest.`,
      tip: 'Small wins spaced 4–5 spins apart give steady dopamine without burning out your reaction video surprise.',
      secondaryTip:
        nearMissRate >= 30 && nearMissRate <= 55
          ? 'Your near-miss setting is dialed right into the sweet spot — two matching portraits keep eyes locked on Reel 3.'
          : nearMissRate < 30
            ? 'Try bumping Near-Miss Rate to 35–45% so non-winning spins still feel exciting and close.'
            : 'Watch out for frustration: dropping Near-Miss Rate under 55% feels fairer during longer sessions.',
    };
  }

  if (winOneIn <= 7) {
    return {
      badge: 'High Anticipation',
      badgeClass: 'bg-[#2563EB]/25 border-[#60A5FA]/60 text-[#BFDBFE]',
      headline: `Slow burn (${hitPct}% hit rate) builds big excitement for VIP regulars.`,
      tip: 'Use 1 in 6 or 1 in 7 when you have loyal fans already chatting — every win popup feels like a rare event.',
      secondaryTip:
        nearMissRate < 35
          ? 'Raise Near-Miss Rate to 40–50% so players stay engaged during the quiet spins between jackpots.'
          : 'Pair this pace with quick voice-note replies in Creator Inbox to reward patient VIP spenders.',
    };
  }

  return {
    badge: 'Tight Odds Alert',
    badgeClass: 'bg-[#DC2626]/25 border-[#F87171]/60 text-[#FECACA]',
    headline: `Tough pacing (${hitPct}% hit rate) — risk losing new players early.`,
    tip: 'If casual visitors wait 8–10 spins without seeing your win popup, most leave before discovering the Tip button.',
    secondaryTip:
      'Best move: start new players around 1 in 4, then tighten odds later only for high-roller VIP nights.',
  };
}

function formatSecShort(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

interface ImageSwapEditorProps {
  slotKey: string;
  title: string;
  subtitle: string;
  slot?: StoredMediaSlot;
  fallbackPreview?: React.ReactNode;
  previewAspectClass?: string;
  onUpdateSlot: (key: string, next: StoredMediaSlot) => void;
  badgeText?: string;
}

const ImageSwapEditor: React.FC<ImageSwapEditorProps> = ({
  slotKey,
  title,
  subtitle,
  slot,
  fallbackPreview,
  previewAspectClass = 'w-16 aspect-[3/4]',
  onUpdateSlot,
  badgeText,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [urlDraft, setUrlDraft] = useState(
    slot?.photoSource === 'url' && slot.photoObjectUrl ? slot.photoObjectUrl : ''
  );
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);

  useEffect(() => {
    setUrlDraft(slot?.photoSource === 'url' && slot.photoObjectUrl ? slot.photoObjectUrl : '');
    setPreviewBroken(false);
    setStatus(null);
    setError(null);
  }, [slotKey, slot?.photoSource, slot?.photoObjectUrl]);

  const hasCustom = Boolean(slot?.photoObjectUrl);

  const handleFileChange = async (file: File) => {
    setError(null);
    setStatus(null);
    if (!file.type.startsWith('image/')) {
      setError('Select a valid image file (JPG, PNG, WebP, etc.).');
      return;
    }
    setBusy(true);
    try {
      const saved = await saveAssetPhotoFile(slotKey, file, file.name);
      onUpdateSlot(slotKey, saved);
      setStatus(`Uploaded "${file.name}".`);
    } catch {
      setError('Could not save image file.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyUrl = async () => {
    setError(null);
    setStatus(null);
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      setError('Paste an https:// image URL first.');
      return;
    }
    if (!normalizeCheckoutUrl(trimmed)) {
      setError('Image URL must start with https://');
      return;
    }
    setBusy(true);
    try {
      const saved = await saveAssetPhotoUrl(slotKey, trimmed);
      onUpdateSlot(slotKey, saved);
      setStatus('Image URL applied.');
    } catch {
      setError('Could not save image URL.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const cleared = await clearAssetPhoto(slotKey);
      onUpdateSlot(slotKey, cleared);
      setUrlDraft('');
      setStatus('Reset to default.');
    } catch {
      setError('Could not reset image.');
    } finally {
      setBusy(false);
    }
  };

  const sourceLabel =
    badgeText ??
    (slot?.photoSource === 'uploaded'
      ? 'Uploaded'
      : slot?.photoSource === 'url'
        ? 'URL Swap'
        : 'Default');

  return (
    <div className="rounded-2xl bg-black/55 border border-[#E5BE7A]/30 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#F5C56B] truncate">{title}</p>
          <p className="text-[10px] text-white/55 truncate">{subtitle}</p>
        </div>
        <span
          className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
            hasCustom
              ? 'bg-[#10B981]/20 border-[#10B981]/50 text-[#4ADE80]'
              : 'bg-white/5 border-white/15 text-white/55'
          }`}
        >
          {sourceLabel}
        </span>
      </div>

      <div className="flex items-start gap-2.5">
        <div
          className={`${previewAspectClass} shrink-0 rounded-xl overflow-hidden border border-[#E5BE7A]/35 bg-[#0A0A0A] flex items-center justify-center`}
        >
          {slot?.photoObjectUrl && !previewBroken ? (
            <img
              src={slot.photoObjectUrl}
              alt={title}
              referrerPolicy="no-referrer"
              onError={() => setPreviewBroken(true)}
              className="w-full h-full object-cover block"
            />
          ) : (
            fallbackPreview ?? <ImageIcon className="w-5 h-5 text-white/30" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleFileChange(file);
              }
              e.target.value = '';
            }}
          />

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E5BE7A] hover:bg-[#F5C56B] text-[#140C07] text-[10px] font-bold cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3 h-3" />
              <span>{busy ? 'Saving...' : 'Upload Photo'}</span>
            </button>

            {hasCustom && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReset()}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-white/85 text-[10px] font-semibold cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex gap-1.5">
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://... image URL"
              className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-[10px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#F5C56B]"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleApplyUrl()}
              className="shrink-0 px-2.5 h-8 rounded-lg bg-white/10 hover:bg-white/20 border border-[#E5BE7A]/40 text-[#F5D88D] text-[10px] font-bold cursor-pointer disabled:opacity-50"
            >
              Apply
            </button>
          </div>
        </div>
      </div>

      {status && (
        <p className="text-[10px] text-[#4ADE80] flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>{status}</span>
        </p>
      )}
      {error && <p className="text-[10px] text-[#F87171]">{error}</p>}
    </div>
  );
};

export const AdminStudioModal: React.FC<AdminStudioModalProps> = ({
  mediaSlots,
  levelMusicSlots,
  rewardVideos,
  integrations,
  onUpdateSlot,
  onUpdateLevelMusic,
  onUpdateRewardVideo,
  onUpdateIntegrations,
  onClose,
  musicEnabled,
  musicVolume,
  onToggleMusic,
  onChangeMusicVolume,
  initialTab = 'reels',
}) => {
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminStudioTab>(initialTab);

  // Collapsible Level 1..20 accordion state inside Pix & Vid tab (default Level 1 open)
  const [openPhotoLevels, setOpenPhotoLevels] = useState<Record<number, boolean>>({
    1: true,
  });
  const [levelRangeFilter, setLevelRangeFilter] = useState<'1-5' | '6-10' | '11-15' | '16-20' | 'all'>('1-5');
  const [levelVideoBusy, setLevelVideoBusy] = useState<Partial<Record<SlotLevelId, boolean>>>({});
  const [levelVideoStatus, setLevelVideoStatus] = useState<Partial<Record<SlotLevelId, string>>>({});
  const [levelVideoError, setLevelVideoError] = useState<Partial<Record<SlotLevelId, string>>>({});
  const levelVideoInputRefs = useRef<Partial<Record<SlotLevelId, HTMLInputElement | null>>>({});

  // Reel / Extra level selector state
  const [showAdvancedVisuals, setShowAdvancedVisuals] = useState(false);
  const [selectedCardLevel, setSelectedCardLevel] = useState<number>(4);
  const [levelInputDraft, setLevelInputDraft] = useState('4');

  // Win Probability & Near-Miss sliders (live sync immediately to parent & localStorage)
  const winFreqOneIn = Math.max(2, Math.min(12, Math.round(integrations.winFrequencyOneIn || 3)));
  const nearMissRate = Math.max(0, Math.min(80, Math.round(integrations.nearMissRate ?? 35)));
  const activeSkin: CabinetSkinId = integrations.cabinetSkin || 'classic';
  const retentionAdvice = useMemo(
    () => getRetentionCoachAdvice(winFreqOneIn, nearMissRate),
    [winFreqOneIn, nearMissRate]
  );

  // Secret Tips MP3 Training Chapters state
  const [secretChapters, setSecretChapters] = useState<SecretTipChapterDef[]>(() =>
    loadSecretTipChapters()
  );
  const [secretAudioMap, setSecretAudioMap] = useState<Record<string, SecretTipAudioSlot>>({});
  const [secretBusyId, setSecretBusyId] = useState<string | null>(null);
  const [secretStatus, setSecretStatus] = useState<string | null>(null);
  const [secretError, setSecretError] = useState<string | null>(null);
  const [previewingChapterId, setPreviewingChapterId] = useState<string | null>(null);
  const [newChTitle, setNewChTitle] = useState('');
  const [newChSubtitle, setNewChSubtitle] = useState('');
  const chapterFileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Payout, Earnings, Pricing, Tip Links & Hero Video controls
  const [bossLadyUrl, setBossLadyUrl] = useState(integrations.bossLadyPaypalUrl);
  const [bossPrincessUrl, setBossPrincessUrl] = useState(integrations.bossPrincessPaypalUrl);
  const [queenExecutiveUrl, setQueenExecutiveUrl] = useState(integrations.queenExecutivePaypalUrl);
  const [cashAppInput, setCashAppInput] = useState(integrations.cashAppInput || '');
  const [venmoInput, setVenmoInput] = useState(integrations.venmoInput || '');
  const [paypalTipInput, setPaypalTipInput] = useState(integrations.paypalInput || '');
  const [talkPriceInput, setTalkPriceInput] = useState(String(integrations.talkPrice ?? 9.99));
  const [chatPriceInput, setChatPriceInput] = useState(String(integrations.chatPrice ?? 5.99));
  const [defaultUnlockInput, setDefaultUnlockInput] = useState(
    String(integrations.defaultUnlockPrice ?? 9.99)
  );
  const [minTipInput, setMinTipInput] = useState(String(integrations.minTipAmount ?? 5));
  const [tipPresetsInput, setTipPresetsInput] = useState(
    integrations.tipRatePresets || '5, 10, 25, 50, 100'
  );
  const [phoneInput, setPhoneInput] = useState(
    integrations.level3PhoneInput || '+1 (516) 453-8305'
  );
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setBossLadyUrl(integrations.bossLadyPaypalUrl);
    setBossPrincessUrl(integrations.bossPrincessPaypalUrl);
    setQueenExecutiveUrl(integrations.queenExecutivePaypalUrl);
    setCashAppInput(integrations.cashAppInput || '');
    setVenmoInput(integrations.venmoInput || '');
    setPaypalTipInput(integrations.paypalInput || '');
    setTalkPriceInput(String(integrations.talkPrice ?? 9.99));
    setChatPriceInput(String(integrations.chatPrice ?? 5.99));
    setDefaultUnlockInput(String(integrations.defaultUnlockPrice ?? 9.99));
    setMinTipInput(String(integrations.minTipAmount ?? 5));
    setTipPresetsInput(integrations.tipRatePresets || '5, 10, 25, 50, 100');
    setPhoneInput(integrations.level3PhoneInput || '+1 (516) 453-8305');
  }, [integrations]);

  useEffect(() => {
    let active = true;
    void loadAllSecretTipAudio().then((map) => {
      if (!active) return;
      setSecretAudioMap(map);
    });
    return () => {
      active = false;
      audioManager.stopMusicPreview();
    };
  }, []);

  const syncSecretTipsLibrary = (
    nextChapters: SecretTipChapterDef[],
    nextAudio: Record<string, SecretTipAudioSlot>
  ) => {
    setSecretChapters(nextChapters);
    setSecretAudioMap(nextAudio);
    saveSecretTipChapters(nextChapters);
    secretTipsPlayer.setLibrary(nextChapters, nextAudio);
  };

  const setClampedLevel = (lvl: number) => {
    const clamped = Math.max(1, Math.min(MAX_CUSTOM_CARD_LEVEL, Math.floor(lvl)));
    setSelectedCardLevel(clamped);
    setLevelInputDraft(String(clamped));
  };

  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      setUnlocked(true);
      setPinError(null);
    } else {
      setPinError('Incorrect PIN. Enter 1234 to access Admin Studio.');
      setPinInput('');
    }
  };

  const handleSelectSkin = (skinId: CabinetSkinId) => {
    onUpdateIntegrations({
      ...integrations,
      cabinetSkin: skinId,
    });
  };

  const handleUpdateWinFrequency = (val: number) => {
    const clamped = Math.max(2, Math.min(12, Math.round(val)));
    onUpdateIntegrations({
      ...integrations,
      winFrequencyOneIn: clamped,
    });
  };

  const handleUpdateNearMissRate = (val: number) => {
    const clamped = Math.max(0, Math.min(80, Math.round(val)));
    onUpdateIntegrations({
      ...integrations,
      nearMissRate: clamped,
    });
  };

  const handleUploadSecretTipMp3 = async (chapter: SecretTipChapterDef, file: File) => {
    setSecretError(null);
    setSecretStatus(null);
    if (!file.type.startsWith('audio/') && !/\.(mp3|webm|m4a|wav|ogg)$/i.test(file.name)) {
      setSecretError('Please select a valid audio file (MP3, M4A, WAV, or WebM).');
      return;
    }
    setSecretBusyId(chapter.id);
    try {
      const durationSec = await measureAudioDuration(file);
      const saved = await saveSecretTipAudio(chapter.id, file, file.name, durationSec);
      const nextAudio = { ...secretAudioMap, [chapter.id]: saved };
      const nextChapters = secretChapters.map((c) =>
        c.id === chapter.id ? { ...c, durationSec: Math.round(durationSec) } : c
      );
      syncSecretTipsLibrary(nextChapters, nextAudio);
      setSecretStatus(`Uploaded "${file.name}" for Ch. ${chapter.number}.`);
    } catch {
      setSecretError('Could not save MP3 file.');
    } finally {
      setSecretBusyId(null);
    }
  };

  const handleClearSecretTipMp3 = async (chapter: SecretTipChapterDef) => {
    setSecretBusyId(chapter.id);
    setSecretError(null);
    setSecretStatus(null);
    if (previewingChapterId === chapter.id) {
      audioManager.stopMusicPreview();
      setPreviewingChapterId(null);
    }
    try {
      const cleared = await clearSecretTipAudio(chapter.id);
      const nextAudio = { ...secretAudioMap, [chapter.id]: cleared };
      syncSecretTipsLibrary(secretChapters, nextAudio);
      setSecretStatus(`Reset Ch. ${chapter.number} to script preview.`);
    } catch {
      setSecretError('Could not reset chapter audio.');
    } finally {
      setSecretBusyId(null);
    }
  };

  const handleAddSecretTipChapter = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newChTitle.trim();
    if (!title) {
      setSecretError('Enter a chapter title first.');
      return;
    }
    setSecretError(null);
    const id = `ch-custom-${Date.now()}`;
    const newCh: SecretTipChapterDef = {
      id,
      number: secretChapters.length + 1,
      title,
      subtitle: newChSubtitle.trim() || 'Founder Voice Training',
      durationSec: 180,
      summary: 'Custom founder-voiced Secret Tips training chapter for Drive Mode.',
      isCustom: true,
    };
    const nextChapters = [...secretChapters, newCh];
    syncSecretTipsLibrary(nextChapters, secretAudioMap);
    setNewChTitle('');
    setNewChSubtitle('');
    setSecretStatus(`Added Ch. ${newCh.number}: "${title}". Tap Upload MP3 to attach audio.`);
  };

  const handleDeleteCustomChapter = async (chapter: SecretTipChapterDef) => {
    if (!chapter.isCustom) return;
    if (previewingChapterId === chapter.id) {
      audioManager.stopMusicPreview();
      setPreviewingChapterId(null);
    }
    await clearSecretTipAudio(chapter.id);
    const nextAudio = { ...secretAudioMap };
    delete nextAudio[chapter.id];
    const nextChapters = secretChapters
      .filter((c) => c.id !== chapter.id)
      .map((c, idx) => ({ ...c, number: idx + 1 }));
    syncSecretTipsLibrary(nextChapters, nextAudio);
    setSecretStatus(`Removed "${chapter.title}".`);
  };

  const handleToggleChapterPreview = (chapter: SecretTipChapterDef) => {
    const slot = secretAudioMap[chapter.id];
    if (!slot?.objectUrl) return;
    if (previewingChapterId === chapter.id) {
      audioManager.stopMusicPreview();
      setPreviewingChapterId(null);
      return;
    }
    setPreviewingChapterId(chapter.id);
    audioManager.previewAudioSrc(slot.objectUrl, () => {
      setPreviewingChapterId(null);
    });
  };

  const handleToggleLevelThumbBlur = (level: SlotLevelId) => {
    const currentMap = integrations.levelThumbBlur || {};
    const currentVal = typeof currentMap[level] === 'boolean' ? currentMap[level] : level >= 3;
    onUpdateIntegrations({
      ...integrations,
      levelThumbBlur: {
        ...currentMap,
        [level]: !currentVal,
      },
    });
  };

  const handleUploadSlotLevelVideo = async (level: SlotLevelId, file: File) => {
    setLevelVideoError((prev) => ({ ...prev, [level]: undefined }));
    setLevelVideoStatus((prev) => ({ ...prev, [level]: undefined }));
    if (!file.type.startsWith('video/')) {
      setLevelVideoError((prev) => ({
        ...prev,
        [level]: 'Select a valid video file (MP4, WebM, or MOV).',
      }));
      return;
    }
    setLevelVideoBusy((prev) => ({ ...prev, [level]: true }));
    try {
      const durationSec = await measureVideoDuration(file);
      if (durationSec > 61) {
        setLevelVideoError((prev) => ({
          ...prev,
          [level]: `Video is ${durationSec.toFixed(0)}s — please upload a clip up to 60 seconds.`,
        }));
        return;
      }
      const saved = await saveRewardVideo(level, file, file.name, durationSec);
      onUpdateRewardVideo(level, saved);
      setLevelVideoStatus((prev) => ({
        ...prev,
        [level]: `Saved "${file.name}" (${durationSec.toFixed(1)}s) for Level ${level}.`,
      }));
    } catch {
      setLevelVideoError((prev) => ({
        ...prev,
        [level]: 'Could not save video file. Try MP4 or WebM.',
      }));
    } finally {
      setLevelVideoBusy((prev) => ({ ...prev, [level]: false }));
    }
  };

  const handleClearSlotLevelVideo = async (level: SlotLevelId) => {
    setLevelVideoBusy((prev) => ({ ...prev, [level]: true }));
    setLevelVideoError((prev) => ({ ...prev, [level]: undefined }));
    setLevelVideoStatus((prev) => ({ ...prev, [level]: undefined }));
    try {
      const cleared = await clearRewardVideo(level);
      onUpdateRewardVideo(level, cleared);
      setLevelVideoStatus((prev) => ({
        ...prev,
        [level]: `Cleared Level ${level} video slot.`,
      }));
    } catch {
      setLevelVideoError((prev) => ({
        ...prev,
        [level]: 'Could not clear video.',
      }));
    } finally {
      setLevelVideoBusy((prev) => ({ ...prev, [level]: false }));
    }
  };

  const handleSaveLinks = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveMessage(null);

    const fields: Array<[string, string]> = [
      ['Boss Lady PayPal URL', bossLadyUrl],
      ['Boss Princess PayPal URL', bossPrincessUrl],
      ['Queen Executive PayPal URL', queenExecutiveUrl],
    ];

    for (const [label, val] of fields) {
      if (val.trim() && !normalizeCheckoutUrl(val)) {
        setSaveError(`${label} must start with https://`);
        return;
      }
    }

    const parsedTalk = Number(talkPriceInput);
    const parsedChat = Number(chatPriceInput);
    const parsedUnlock = Number(defaultUnlockInput);
    const parsedMinTip = Number(minTipInput);

    onUpdateIntegrations({
      ...integrations,
      cashAppInput: cashAppInput.trim(),
      venmoInput: venmoInput.trim(),
      paypalInput: paypalTipInput.trim(),
      level3PhoneInput: phoneInput.trim() || '+1 (516) 453-8305',
      bossLadyPaypalUrl: bossLadyUrl.trim(),
      bossPrincessPaypalUrl: bossPrincessUrl.trim(),
      queenExecutivePaypalUrl: queenExecutiveUrl.trim(),
      talkPrice: Number.isFinite(parsedTalk) && parsedTalk > 0 ? Math.round(parsedTalk * 100) / 100 : 9.99,
      chatPrice: Number.isFinite(parsedChat) && parsedChat > 0 ? Math.round(parsedChat * 100) / 100 : 5.99,
      defaultUnlockPrice:
        Number.isFinite(parsedUnlock) && parsedUnlock > 0 ? Math.round(parsedUnlock * 100) / 100 : 9.99,
      minTipAmount: Number.isFinite(parsedMinTip) && parsedMinTip >= 1 ? Math.round(parsedMinTip) : 5,
      tipRatePresets: tipPresetsInput.trim() || '5, 10, 25, 50, 100',
    });
    setSaveMessage('Pricing, tip rates & payout handles saved!');
  };

  const builtInDef =
    selectedCardLevel <= LEVEL_DEFINITIONS.length ? LEVEL_DEFINITIONS[selectedCardLevel - 1] : null;

  const tabs: Array<{ id: AdminStudioTab; label: string; icon: React.ReactNode }> = [
    { id: 'reels', label: '20 Levels', icon: <ImageIcon className="w-3 h-3" /> },
    { id: 'skins', label: 'Skins', icon: <Palette className="w-3 h-3" /> },
    { id: 'odds_ai', label: 'Odds/AI', icon: <SlidersHorizontal className="w-3 h-3" /> },
    { id: 'audio_pay', label: 'Music/Pay', icon: <Music className="w-3 h-3" /> },
  ];

  return (
    <div className="absolute inset-0 z-[70] bg-black/90 backdrop-blur-md flex items-center justify-center p-2.5">
      <div className="relative w-full max-w-md max-h-[94%] flex flex-col rounded-3xl bg-[#110E09] border border-[#E5BE7A]/50 shadow-[0_24px_70px_rgba(0,0,0,0.9)] text-[#F8F1E5] overflow-hidden">
        {/* Sticky Modal Header */}
        <div className="shrink-0 p-4 pb-3 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#E5BE7A]/20 border border-[#E5BE7A]/50 flex items-center justify-center text-[#E5BE7A]">
              {unlocked ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#F5C56B]">
                Admin Studio
              </h3>
              <p className="text-[10px] text-white/60">
                {unlocked ? 'Reels · VIP Skins · Odds AI · Secret Tips' : 'PIN Protected Access (PIN: 1234)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              audioManager.stopMusicPreview();
              onClose();
            }}
            aria-label="Close Admin Studio"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Optional Player Music Info Bar (Muted by default) */}
        <div className="shrink-0 px-4 py-2 bg-[#0B1710] border-b border-[#22C55E]/25 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Music className="w-3.5 h-3.5 text-[#E7BA5A] shrink-0" />
            <span className="text-[10.5px] font-bold text-white/80 truncate">
              12-Track Player Library · Muted by default (no auto-play)
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-black/50 border border-[#E7BA5A]/45 text-[9px] font-black uppercase tracking-wider text-[#FFE8B0] shrink-0">
            Opt-In
          </span>
        </div>

        {!unlocked ? (
          <form onSubmit={handleVerifyPin} className="p-5 space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-white/75 mb-1.5">
                Enter Admin Studio PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="4-digit PIN"
                autoFocus
                className="w-full h-11 px-3 rounded-xl bg-black/60 border border-[#E5BE7A]/40 text-center text-lg font-mono tracking-[0.3em] text-white focus:outline-none focus:border-[#F5C56B]"
              />
            </div>

            {pinError && <p className="text-[11px] text-[#F87171] text-center">{pinError}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#F5C56B] via-[#E2B571] to-[#C98A36] text-[#140C07] text-xs font-black uppercase tracking-wider cursor-pointer hover:brightness-105 transition"
            >
              Unlock Admin Studio
            </button>
          </form>
        ) : (
          <>
            {/* Compact 4-Tab Bar */}
            <div className="shrink-0 grid grid-cols-4 gap-1 px-3 py-2 bg-black/40 border-b border-white/10">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                    }}
                    className={`h-8 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#E5BE7A] text-[#140C07]'
                        : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-3.5 space-y-3">
              {/* TAB 1: ALL 20 LEVEL UPLOAD DROPDOWN ACCORDIONS (LEVEL 1 TO LEVEL 20) */}
              {activeTab === 'reels' && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-[#0B1710]/90 border border-[#22C55E]/35 px-3 py-2 space-y-2">
                    <div>
                      <p className="text-[11px] font-black text-[#4ADE80]">
                        20-Level Photos & Full-Screen 9:16 MP4 Videos
                      </p>
                      <p className="text-[10px] text-white/75 leading-snug mt-0.5">
                        Level 1 keeps your live demo placeholder intact. Upload custom reel photos & direct-to-camera MP4 videos for any level 1–20.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: '1-5', label: 'L1–5' },
                          { id: '6-10', label: 'L6–10' },
                          { id: '11-15', label: 'L11–15' },
                          { id: '16-20', label: 'L16–20' },
                          { id: 'all', label: 'All 20' },
                        ] as const
                      ).map((rng) => (
                        <button
                          key={rng.id}
                          type="button"
                          onClick={() => setLevelRangeFilter(rng.id)}
                          className={`px-2 py-1 rounded-lg text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                            levelRangeFilter === rng.id
                              ? 'bg-[#E7BA5A] text-[#1A0D02]'
                              : 'bg-white/10 text-white/70 hover:text-white'
                          }`}
                        >
                          {rng.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {SLOT_LEVEL_IDS.filter((lvl) => {
                    if (levelRangeFilter === 'all') return true;
                    if (levelRangeFilter === '1-5') return lvl >= 1 && lvl <= 5;
                    if (levelRangeFilter === '6-10') return lvl >= 6 && lvl <= 10;
                    if (levelRangeFilter === '11-15') return lvl >= 11 && lvl <= 15;
                    return lvl >= 16 && lvl <= 20;
                  }).map((lvl) => {
                    const def = LEVEL_DEFINITIONS[lvl - 1];
                    const cfg = {
                      level: lvl as SlotLevelId,
                      title: `Level ${lvl}`,
                      badge:
                        lvl === 1
                          ? 'Live Demo'
                          : lvl === TOTAL_LEVELS
                            ? 'Grand Finale'
                            : def?.shortTitle || `Stage ${lvl}`,
                      helper:
                        lvl === 1
                          ? 'Level 1 keeps its current demo placeholder intact until you upload custom reel photos or a full-screen 9:16 MP4 video.'
                          : lvl === TOTAL_LEVELS
                            ? 'Grand Finale stage! Upload your 3 closing reel photos and exclusive Level 20 direct-to-camera MP4 video.'
                            : `Upload 3 slot-reel portraits and a direct-to-camera 9:16 MP4 video for Level ${lvl} (${def?.shortTitle || 'Stage'}).`,
                      videoTitle: `Level ${lvl} Full-Screen 9:16 MP4 Video`,
                      thumbTitle: `Level ${lvl} Thumbnail Still`,
                    };
                    const isOpen = Boolean(openPhotoLevels[cfg.level]);
                    const uploadedPhotosCount = [0, 1, 2].filter((idx) =>
                      Boolean(mediaSlots[makeSlotKey(cfg.level, idx)]?.photoObjectUrl)
                    ).length;
                    const levelVideo = rewardVideos[cfg.level];
                    const hasVideo = Boolean(levelVideo?.objectUrl);
                    const thumbKey = makeLevelThumbKey(cfg.level);
                    const blurOn = Boolean(
                      integrations.levelThumbBlur?.[cfg.level] ?? cfg.level === 3
                    );
                    const busyVid = Boolean(levelVideoBusy[cfg.level]);
                    const vidStatus = levelVideoStatus[cfg.level];
                    const vidErr = levelVideoError[cfg.level];

                    return (
                      <div
                        key={`acc-level-${cfg.level}`}
                        className={`rounded-2xl border overflow-hidden transition-colors ${
                          isOpen
                            ? 'bg-black/60 border-[#E5BE7A]/65'
                            : 'bg-black/45 border-white/15 hover:border-[#E5BE7A]/40'
                        }`}
                      >
                        {/* Accordion Trigger */}
                        <button
                          type="button"
                          onClick={() => {
                            setOpenPhotoLevels((prev) => ({
                              ...prev,
                              [cfg.level]: !prev[cfg.level],
                            }));
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-black uppercase tracking-wider text-[#F5C56B]">
                                {cfg.title}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-[8px] font-bold uppercase text-white/80">
                                {cfg.badge}
                              </span>
                            </div>
                            <p className="text-[9.5px] text-white/60 mt-0.5 tabular-nums">
                              {uploadedPhotosCount}/3 custom photos · {hasVideo ? '1/1 video' : '0/1 video'}
                              {blurOn ? ' · Blur ON' : ''}
                            </p>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-[#F5C56B] shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-white/60 shrink-0" />
                          )}
                        </button>

                        {/* Accordion Body */}
                        {isOpen && (
                          <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-white/10">
                            {/* Required Level Helper Text */}
                            <p className="rounded-xl bg-[#1A1309] border border-[#E5BE7A]/35 px-2.5 py-2 text-[10px] text-[#FFE8B0] leading-relaxed">
                              {cfg.helper}
                            </p>

                            {/* 3 Slot Reel Photo Upload Slots */}
                            {[0, 1, 2].map((slotIdx) => {
                              const key = makeSlotKey(cfg.level, slotIdx);
                              const fallbackSrc =
                                cfg.level === 1
                                  ? DEFAULT_REEL_IMGS[slotIdx]
                                  : undefined;
                              return (
                                <ImageSwapEditor
                                  key={key}
                                  slotKey={key}
                                  title={`${cfg.title} · Reel Photo ${slotIdx + 1}`}
                                  subtitle={`Populates Reel ${slotIdx + 1} during ${cfg.title}`}
                                  slot={mediaSlots[key]}
                                  previewAspectClass="w-14 aspect-[3/4]"
                                  onUpdateSlot={onUpdateSlot}
                                  fallbackPreview={
                                    fallbackSrc ? (
                                      <img
                                        src={fallbackSrc}
                                        alt={`${cfg.title} Photo ${slotIdx + 1}`}
                                        className="w-full h-full object-cover object-center block"
                                      />
                                    ) : (
                                      <ImageIcon className="w-4 h-4 text-white/30" />
                                    )
                                  }
                                />
                              );
                            })}

                            {/* 1 Video Upload Slot (up to 60 seconds) */}
                            <div className="rounded-2xl bg-black/55 border border-[#E5BE7A]/30 p-3 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Video className="w-3.5 h-3.5 text-[#F5C56B] shrink-0" />
                                  <p className="text-xs font-bold text-[#F5C56B] truncate">
                                    {cfg.videoTitle}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                                    hasVideo
                                      ? 'bg-[#10B981]/20 border-[#10B981]/50 text-[#4ADE80]'
                                      : 'bg-white/5 border-white/15 text-white/55'
                                  }`}
                                >
                                  {hasVideo ? 'Uploaded' : 'Empty'}
                                </span>
                              </div>

                              <div className="flex items-start gap-2.5">
                                <div className="w-14 aspect-[9/16] shrink-0 rounded-xl overflow-hidden border border-[#E5BE7A]/35 bg-[#0A0A0A] flex items-center justify-center">
                                  {hasVideo && levelVideo?.objectUrl ? (
                                    <video
                                      src={levelVideo.objectUrl}
                                      muted
                                      playsInline
                                      loop
                                      autoPlay
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Video className="w-4 h-4 text-white/30" />
                                  )}
                                </div>

                                <div className="flex-1 min-w-0 space-y-1.5">
                                  <p className="text-[10px] text-white/75 truncate">
                                    {hasVideo
                                      ? `${levelVideo.fileName} (${levelVideo.durationSec.toFixed(1)}s)`
                                      : 'MP4, WebM, or MOV · max 60s'}
                                  </p>
                                  <input
                                    ref={(el) => {
                                      levelVideoInputRefs.current[cfg.level] = el;
                                    }}
                                    type="file"
                                    accept="video/mp4,video/webm,video/quicktime,video/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) void handleUploadSlotLevelVideo(cfg.level, file);
                                      e.target.value = '';
                                    }}
                                  />
                                  <div className="flex flex-wrap gap-1.5">
                                    <button
                                      type="button"
                                      disabled={busyVid}
                                      onClick={() => levelVideoInputRefs.current[cfg.level]?.click()}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E5BE7A] hover:bg-[#F5C56B] text-[#140C07] text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                    >
                                      <Upload className="w-3 h-3" />
                                      <span>{busyVid ? 'Saving...' : hasVideo ? 'Swap Video' : 'Upload Video'}</span>
                                    </button>
                                    {hasVideo && (
                                      <button
                                        type="button"
                                        disabled={busyVid}
                                        onClick={() => void handleClearSlotLevelVideo(cfg.level)}
                                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-white/85 text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>Clear</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {vidStatus && (
                                <p className="text-[10px] text-[#4ADE80] flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  <span>{vidStatus}</span>
                                </p>
                              )}
                              {vidErr && <p className="text-[10px] text-[#F87171]">{vidErr}</p>}
                            </div>

                            {/* 1 Thumbnail Still Upload */}
                            <ImageSwapEditor
                              slotKey={thumbKey}
                              title={cfg.thumbTitle}
                              subtitle="Shown on the post-win paywall popup before unlocking"
                              slot={mediaSlots[thumbKey]}
                              previewAspectClass="w-14 aspect-[3/4]"
                              onUpdateSlot={onUpdateSlot}
                              fallbackPreview={
                                <ImageIcon className="w-4 h-4 text-white/30" />
                              }
                            />

                            {/* Blur Thumbnail Before Unlock Toggle */}
                            <button
                              type="button"
                              onClick={() => handleToggleLevelThumbBlur(cfg.level)}
                              role="switch"
                              aria-checked={blurOn}
                              className={`w-full rounded-xl px-3 py-2.5 border flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                                blurOn
                                  ? 'bg-[#059669]/20 border-[#4ADE80]/60'
                                  : 'bg-white/5 border-white/15'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-[10.5px] font-black text-white">
                                  Blur Thumbnail Before Unlock
                                </p>
                                <p className="text-[9.5px] text-white/65 truncate">
                                  {blurOn
                                    ? 'Blurred on paywall until player pays'
                                    : 'Shown clear on paywall before unlock'}
                                </p>
                              </div>
                              <div
                                className={`shrink-0 w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                                  blurOn ? 'bg-[#00D632] justify-end' : 'bg-white/20 justify-start'
                                }`}
                              >
                                <span className="w-4 h-4 rounded-full bg-white shadow block" />
                              </div>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Collapsible Extra Card & Background Slots */}
                  <button
                    type="button"
                    onClick={() => setShowAdvancedVisuals((v) => !v)}
                    className="w-full h-9 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 flex items-center justify-between text-[11px] font-bold text-[#F5D37F] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      <span>Extra Reel Photos & Card Visuals</span>
                    </span>
                    {showAdvancedVisuals ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {showAdvancedVisuals && (
                    <div className="space-y-3 pt-1">
                      <div className="rounded-2xl bg-black/55 border border-[#E5BE7A]/35 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#F5C56B]">
                            Extra Level Slots (1–{MAX_CUSTOM_CARD_LEVEL})
                          </span>
                          <span className="text-[10px] text-white/55 truncate">
                            {builtInDef ? builtInDef.shortTitle : `Custom Level ${selectedCardLevel}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setClampedLevel(selectedCardLevel - 1)}
                            disabled={selectedCardLevel <= 1}
                            aria-label="Previous level"
                            className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-white disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={MAX_CUSTOM_CARD_LEVEL}
                            value={levelInputDraft}
                            onChange={(e) => {
                              setLevelInputDraft(e.target.value);
                              const parsed = Number(e.target.value);
                              if (Number.isFinite(parsed) && parsed >= 1 && parsed <= MAX_CUSTOM_CARD_LEVEL) {
                                setSelectedCardLevel(Math.floor(parsed));
                              }
                            }}
                            onBlur={() => {
                              const parsed = Number(levelInputDraft);
                              setClampedLevel(Number.isFinite(parsed) ? parsed : selectedCardLevel);
                            }}
                            className="flex-1 h-8 px-2 rounded-lg bg-[#0B0906] border border-[#E5BE7A]/40 text-center text-xs font-mono font-bold text-[#FFE8B0]"
                          />
                          <button
                            type="button"
                            onClick={() => setClampedLevel(selectedCardLevel + 1)}
                            disabled={selectedCardLevel >= MAX_CUSTOM_CARD_LEVEL}
                            aria-label="Next level"
                            className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-white disabled:opacity-35 cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {[0, 1].map((slotIndex) => {
                        const key = makeSlotKey(selectedCardLevel, slotIndex);
                        const pose = builtInDef?.poses[slotIndex];
                        return (
                          <ImageSwapEditor
                            key={key}
                            slotKey={key}
                            title={`Level ${selectedCardLevel} · Extra Portrait ${slotIndex + 1}`}
                            subtitle={pose ? pose.outfitTitle : `Bonus reel photo slot ${slotIndex + 1}`}
                            slot={mediaSlots[key]}
                            previewAspectClass="w-14 aspect-[3/4]"
                            onUpdateSlot={onUpdateSlot}
                            fallbackPreview={
                              pose?.defaultImageSrc ? (
                                <img
                                  src={pose.defaultImageSrc}
                                  alt={pose.outfitTitle}
                                  className="w-full h-full object-cover object-top"
                                />
                              ) : (
                                <ImageIcon className="w-5 h-5 text-white/30" />
                              )
                            }
                          />
                        );
                      })}

                      <ImageSwapEditor
                        slotKey={ASSET_KEY_CARD_BACK}
                        title="Custom Card Back Design"
                        subtitle="Legacy card back artwork"
                        slot={mediaSlots[ASSET_KEY_CARD_BACK]}
                        previewAspectClass="w-14 aspect-[3/4]"
                        onUpdateSlot={onUpdateSlot}
                      />

                      <ImageSwapEditor
                        slotKey={ASSET_KEY_BG_LEVEL_1}
                        title="Level 1 Background Image"
                        subtitle="Backdrop visual"
                        slot={mediaSlots[ASSET_KEY_BG_LEVEL_1]}
                        previewAspectClass="w-14 aspect-[9/16]"
                        onUpdateSlot={onUpdateSlot}
                      />

                      <ImageSwapEditor
                        slotKey={ASSET_KEY_BG_HIGHER_LEVELS}
                        title="Higher Levels Background (2–120)"
                        subtitle="Backdrop visual"
                        slot={mediaSlots[ASSET_KEY_BG_HIGHER_LEVELS]}
                        previewAspectClass="w-14 aspect-[9/16]"
                        onUpdateSlot={onUpdateSlot}
                      />

                      <ImageSwapEditor
                        slotKey={ASSET_KEY_VIP_CARD}
                        title="VIP Founders Card Photo"
                        subtitle="Displayed in the emerald Backstage dashboard"
                        slot={mediaSlots[ASSET_KEY_VIP_CARD]}
                        previewAspectClass="w-24 aspect-[257/157]"
                        onUpdateSlot={onUpdateSlot}
                        fallbackPreview={
                          <img
                            src={DEFAULT_VIP_CARD_IMG}
                            alt="Big Tipz VIP Founders Card"
                            className="w-full h-full object-cover block"
                          />
                        }
                      />
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: CABINET SKIN SELECTOR (VIP EDITION) */}
              {activeTab === 'skins' && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-black/55 border border-[#E5BE7A]/35 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#F5C56B]">
                        <Palette className="w-4 h-4" />
                        <span>Cabinet Skin Selector (VIP Edition)</span>
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-wider text-[#4ADE80]">
                        Live
                      </span>
                    </div>
                    <p className="text-[10px] text-white/65">
                      Tap any skin preset to transform the main MODESTY MATCH 3 slot cabinet immediately.
                    </p>

                    <div className="grid grid-cols-1 gap-2">
                      {CABINET_SKINS.map((skin) => {
                        const selected = activeSkin === skin.id && !mediaSlots[ASSET_KEY_CABINET_FRAME]?.photoObjectUrl;
                        return (
                          <button
                            key={skin.id}
                            type="button"
                            onClick={() => handleSelectSkin(skin.id)}
                            className={`w-full rounded-xl p-2.5 border flex items-center gap-3 text-left transition-all cursor-pointer active:scale-[0.99] ${
                              selected
                                ? 'bg-[#E5BE7A]/18 border-[#FFD60A] shadow-[0_0_16px_rgba(255,214,10,0.22)]'
                                : 'bg-white/5 border-white/15 hover:bg-white/10'
                            }`}
                          >
                            <div
                              className={`w-11 h-11 rounded-lg bg-gradient-to-br ${skin.swatchClass} border-2 shrink-0 ${
                                selected ? 'border-[#FFF3B0]' : 'border-white/25'
                              }`}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-black text-white truncate">{skin.name}</p>
                                {skin.badgeText && (
                                  <span className="px-1.5 py-0.5 rounded bg-black/45 border border-[#F5D37F]/50 text-[8px] font-black uppercase text-[#FFE8B0] shrink-0">
                                    {skin.badgeText}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-white/65 truncate">{skin.tagline}</p>
                            </div>
                            {selected && (
                              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Frame Upload Slot */}
                  <ImageSwapEditor
                    slotKey={ASSET_KEY_CABINET_FRAME}
                    title="Custom Cabinet Frame Upload"
                    subtitle="Upload a custom 3:4 slot frame to override presets live"
                    slot={mediaSlots[ASSET_KEY_CABINET_FRAME]}
                    previewAspectClass="w-16 aspect-[3/4]"
                    onUpdateSlot={onUpdateSlot}
                    fallbackPreview={
                      <img
                        src={DEFAULT_CABINET_IMG}
                        alt="Default slot cabinet"
                        className="w-full h-full object-cover block"
                      />
                    }
                  />
                </div>
              )}

              {/* TAB 3: WIN-PROBABILITY HELPER & TWO-WAY AI COACHING VOICE THREAD */}
              {activeTab === 'odds_ai' && (
                <div className="space-y-3.5">
                  {/* Win Frequency Slider */}
                  <div className="rounded-2xl bg-black/55 border border-[#E5BE7A]/35 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#F5C56B]">
                        Win-Probability Helper (20-Level Pace)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#064E3B] border border-[#4ADE80]/60 text-[10px] font-black text-[#86EFAC] tabular-nums">
                        1 in {winFreqOneIn} (~{Math.round((1 / winFreqOneIn) * 100)}%)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      step={1}
                      value={winFreqOneIn}
                      onChange={(e) => handleUpdateWinFrequency(Number(e.target.value))}
                      aria-label="Win frequency slider"
                      className="w-full h-2 accent-[#00D632] cursor-pointer"
                    />
                    <div className="flex justify-between text-[9.5px] font-semibold text-white/55">
                      <span>1 in 2 (Fast)</span>
                      <span>1 in 6 (Balanced)</span>
                      <span>1 in 12 (Slow Burn)</span>
                    </div>
                    <p className="rounded-xl bg-[#0B1710] border border-[#4ADE80]/30 px-2.5 py-1.5 text-[10px] font-semibold text-[#86EFAC] tabular-nums">
                      Est. player pace: ~{winFreqOneIn} spins/level · ~{winFreqOneIn * TOTAL_LEVELS} spins to unlock all 20 levels.
                    </p>
                  </div>

                  {/* Near-Miss Rate Slider */}
                  <div className="rounded-2xl bg-black/55 border border-[#E5BE7A]/35 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#F5C56B]">Near-Miss Rate</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#3A2809] border border-[#F5D37F]/70 text-[10px] font-black text-[#FFE8B0] tabular-nums">
                        {nearMissRate}% tease spins
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={5}
                      value={nearMissRate}
                      onChange={(e) => handleUpdateNearMissRate(Number(e.target.value))}
                      aria-label="Near-miss rate slider"
                      className="w-full h-2 accent-[#F5C56B] cursor-pointer"
                    />
                    <div className="flex justify-between text-[9.5px] font-semibold text-white/55">
                      <span>0% (Random)</span>
                      <span>40% (Suspense)</span>
                      <span>80% (Max Tease)</span>
                    </div>
                  </div>

                  {/* Live AI Retention Coach Summary */}
                  <div className="rounded-2xl border-2 border-[#E7BA5A]/75 bg-gradient-to-b from-[#0E5133]/85 via-[#0A3120] to-[#081A12] p-3.5 space-y-2 shadow-[0_8px_24px_rgba(0,0,0,0.5)]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-black text-[#FFE8B0]">
                        <Brain className="w-4 h-4 text-[#4ADE80]" />
                        <span>AI Retention Coach</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[8.5px] font-black uppercase tracking-wider ${retentionAdvice.badgeClass}`}
                      >
                        {retentionAdvice.badge}
                      </span>
                    </div>

                    <p className="text-[11.5px] font-bold text-white leading-snug">
                      {retentionAdvice.headline}
                    </p>
                    <p className="text-[10.5px] text-[#D1FAE5] leading-relaxed">
                      {retentionAdvice.tip}
                    </p>
                    <div className="rounded-xl bg-black/35 border border-[#E7BA5A]/30 px-2.5 py-2 flex items-start gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-[#FFD60A] shrink-0 mt-0.5" />
                      <p className="text-[10px] text-[#FFF3D1] leading-snug">
                        {retentionAdvice.secondaryTip}
                      </p>
                    </div>
                  </div>

                  {/* Two-Way AI Coaching & Async Voice Message Thread */}
                  <AICoachVoiceThread />
                </div>
              )}

              {/* TAB 4: SECRET TIPS MP3 UPLOADS + PAYOUT & TIP LINKS + EXTRA MEDIA */}
              {activeTab === 'audio_pay' && (
                <div className="space-y-3">
                  {/* Secret Tips Founder-Voiced MP3 Upload Slots */}
                  <div className="rounded-2xl bg-black/55 border border-[#E5BE7A]/40 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#F5C56B]">
                        <Headphones className="w-4 h-4 text-[#4ADE80]" />
                        <span>Secret Tips Training MP3s</span>
                      </div>
                      <span className="text-[9px] font-black uppercase tracking-wider text-white/60">
                        Drive Mode
                      </span>
                    </div>
                    <p className="text-[10px] text-white/65 leading-snug">
                      Upload founder-voiced MP3 chapters — they persist locally and play continuously in the background inside the Secret Tips tab.
                    </p>

                    <div className="space-y-2">
                      {secretChapters.map((ch) => {
                        const slot = secretAudioMap[ch.id];
                        const hasMp3 = Boolean(slot?.objectUrl);
                        const isBusy = secretBusyId === ch.id;
                        const isPrev = previewingChapterId === ch.id;
                        return (
                          <div
                            key={ch.id}
                            className="rounded-xl bg-[#0B1710]/85 border border-white/15 p-2.5 space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] font-black text-white truncate">
                                  Ch. {ch.number}: {ch.title}
                                </p>
                                <p className="text-[9.5px] text-white/60 truncate">
                                  {hasMp3
                                    ? `${slot.fileName} (${formatSecShort(slot.durationSec)})`
                                    : 'No MP3 uploaded yet (script preview)'}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase border ${
                                  hasMp3
                                    ? 'bg-[#10B981]/20 border-[#4ADE80]/60 text-[#4ADE80]'
                                    : 'bg-white/5 border-white/15 text-white/50'
                                }`}
                              >
                                {hasMp3 ? 'MP3 Live' : 'Demo'}
                              </span>
                            </div>

                            <input
                              ref={(el) => {
                                chapterFileRefs.current[ch.id] = el;
                              }}
                              type="file"
                              accept="audio/mpeg,audio/mp3,audio/mp4,audio/m4a,audio/wav,audio/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleUploadSecretTipMp3(ch, file);
                                e.target.value = '';
                              }}
                            />

                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => chapterFileRefs.current[ch.id]?.click()}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E5BE7A] hover:bg-[#F5C56B] text-[#140C07] text-[9.5px] font-black cursor-pointer disabled:opacity-50"
                              >
                                <Upload className="w-3 h-3" />
                                <span>{isBusy ? 'Saving...' : hasMp3 ? 'Replace MP3' : 'Upload MP3'}</span>
                              </button>

                              {hasMp3 && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleChapterPreview(ch)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[9.5px] font-bold cursor-pointer"
                                  >
                                    {isPrev ? (
                                      <>
                                        <Square className="w-2.5 h-2.5 fill-current" />
                                        <span>Stop</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play className="w-2.5 h-2.5 fill-current" />
                                        <span>Play</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleClearSecretTipMp3(ch)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-white/80 text-[9.5px] font-semibold cursor-pointer"
                                  >
                                    <RotateCcw className="w-2.5 h-2.5" />
                                    <span>Clear</span>
                                  </button>
                                </>
                              )}

                              {ch.isCustom && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteCustomChapter(ch)}
                                  aria-label={`Delete ${ch.title}`}
                                  className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg border border-[#F87171]/40 bg-[#DC2626]/20 text-[#FCA5A5] text-[9.5px] font-bold cursor-pointer"
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add New Secret Tips Training Chapter */}
                    <form
                      onSubmit={handleAddSecretTipChapter}
                      className="pt-2 border-t border-white/10 space-y-1.5"
                    >
                      <p className="text-[10px] font-bold text-[#F5D37F]">
                        Add New Training Chapter
                      </p>
                      <input
                        type="text"
                        value={newChTitle}
                        onChange={(e) => setNewChTitle(e.target.value)}
                        placeholder="Chapter title (e.g., Closing $100 VIP Tips)"
                        className="w-full h-8 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-[10.5px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#F5C56B]"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={newChSubtitle}
                          onChange={(e) => setNewChSubtitle(e.target.value)}
                          placeholder="Short subtitle (optional)"
                          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-[10.5px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#F5C56B]"
                        />
                        <button
                          type="submit"
                          className="shrink-0 px-2.5 h-8 rounded-lg bg-[#059669] hover:bg-[#10B981] text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                      </div>
                    </form>

                    {secretStatus && (
                      <p className="text-[10px] text-[#4ADE80] flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>{secretStatus}</span>
                      </p>
                    )}
                    {secretError && <p className="text-[10px] text-[#F87171]">{secretError}</p>}
                  </div>

                  {/* Earnings, Pricing Settings & Payout Handles */}
                  <form
                    onSubmit={handleSaveLinks}
                    className="rounded-2xl bg-black/55 border border-[#22C55E]/40 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#4ADE80]">
                      <CreditCard className="w-4 h-4" />
                      <span>Earnings, Unlock Prices & Payout Handles</span>
                    </div>
                    <p className="text-[10px] text-white/65 leading-snug">
                      Set your own unlock prices, tip rates, and direct Cash App, Venmo, or PayPal handles.
                    </p>

                    <div className="grid grid-cols-2 gap-2 pb-2 border-b border-white/10">
                      <div>
                        <label className="block text-[9.5px] font-bold text-[#FFE8B0] mb-0.5">
                          Talk Unlock Price ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.99"
                          value={talkPriceInput}
                          onChange={(e) => setTalkPriceInput(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg bg-[#0B0906] border border-[#E7BA5A]/45 text-xs text-white tabular-nums focus:outline-none focus:border-[#FFD60A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-bold text-[#FFE8B0] mb-0.5">
                          Chat Unlock Price ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.99"
                          value={chatPriceInput}
                          onChange={(e) => setChatPriceInput(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg bg-[#0B0906] border border-[#E7BA5A]/45 text-xs text-white tabular-nums focus:outline-none focus:border-[#FFD60A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-bold text-white/80 mb-0.5">
                          Level Map Price ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.99"
                          value={defaultUnlockInput}
                          onChange={(e) => setDefaultUnlockInput(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-xs text-white tabular-nums focus:outline-none focus:border-[#4ADE80]"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] font-bold text-white/80 mb-0.5">
                          Min Tip ($)
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="1"
                          value={minTipInput}
                          onChange={(e) => setMinTipInput(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-xs text-white tabular-nums focus:outline-none focus:border-[#4ADE80]"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[9.5px] font-bold text-white/80 mb-0.5">
                          Quick Tip Rate Presets ($)
                        </label>
                        <input
                          type="text"
                          value={tipPresetsInput}
                          onChange={(e) => setTipPresetsInput(e.target.value)}
                          placeholder="5, 10, 25, 50, 100"
                          className="w-full h-9 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-xs text-white focus:outline-none focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="block text-[10px] font-bold text-white/80 mb-0.5">
                          Cash App Handle
                        </label>
                        <input
                          type="text"
                          value={cashAppInput}
                          onChange={(e) => setCashAppInput(e.target.value)}
                          placeholder="$yourcashtag or https://cash.app/..."
                          className="w-full h-9 px-3 rounded-lg bg-[#0B0906] border border-white/20 text-xs text-white focus:outline-none focus:border-[#4ADE80]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-white/80 mb-0.5">
                          Venmo Handle
                        </label>
                        <input
                          type="text"
                          value={venmoInput}
                          onChange={(e) => setVenmoInput(e.target.value)}
                          placeholder="@yourvenmo or https://venmo.com/..."
                          className="w-full h-9 px-3 rounded-lg bg-[#0B0906] border border-white/20 text-xs text-white focus:outline-none focus:border-[#4ADE80]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-white/80 mb-0.5">
                          PayPal Handle / Link
                        </label>
                        <input
                          type="text"
                          value={paypalTipInput}
                          onChange={(e) => setPaypalTipInput(e.target.value)}
                          placeholder="yourname or https://paypal.me/..."
                          className="w-full h-9 px-3 rounded-lg bg-[#0B0906] border border-white/20 text-xs text-white focus:outline-none focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <p className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#F5C56B]">
                        <Link2 className="w-3 h-3" />
                        <span>Founding Package PayPal URLs & Phone</span>
                      </p>
                      <input
                        type="url"
                        value={bossLadyUrl}
                        onChange={(e) => setBossLadyUrl(e.target.value)}
                        placeholder="Boss Lady ($40) https://www.paypal.com/..."
                        className="w-full h-8 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-[10.5px] text-white focus:outline-none focus:border-[#F5C56B]"
                      />
                      <input
                        type="url"
                        value={bossPrincessUrl}
                        onChange={(e) => setBossPrincessUrl(e.target.value)}
                        placeholder="Boss Princess ($102) https://www.paypal.com/..."
                        className="w-full h-8 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-[10.5px] text-white focus:outline-none focus:border-[#F5C56B]"
                      />
                      <input
                        type="url"
                        value={queenExecutiveUrl}
                        onChange={(e) => setQueenExecutiveUrl(e.target.value)}
                        placeholder="Queen Executive ($500) https://www.paypal.com/..."
                        className="w-full h-8 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-[10.5px] text-white focus:outline-none focus:border-[#F5C56B]"
                      />
                      <div className="flex items-center gap-2">
                        <PhoneCall className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                        <input
                          type="tel"
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder="+1 (516) 453-8305"
                          className="flex-1 h-8 px-2.5 rounded-lg bg-[#0B0906] border border-white/20 text-[10.5px] text-white focus:outline-none focus:border-[#4ADE80]"
                        />
                      </div>
                    </div>

                    {saveError && <p className="text-[11px] text-[#F87171]">{saveError}</p>}
                    {saveMessage && (
                      <p className="text-[11px] text-[#4ADE80] flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{saveMessage}</span>
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full h-10 rounded-xl bg-gradient-to-r from-[#F5C56B] via-[#E2B571] to-[#C98A36] text-[#140C07] text-xs font-black uppercase tracking-wider cursor-pointer"
                    >
                      Save Pricing & Payout Settings
                    </button>
                  </form>

                  {/* 12-Track MP3/WAV Uploader for Player Music Dropdown */}
                  <TwelveTrackUploader
                    levelMusicSlots={levelMusicSlots}
                    onUpdateLevelMusic={onUpdateLevelMusic}
                  />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
