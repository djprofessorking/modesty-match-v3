import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FastForward,
  Headphones,
  Mail,
  MessageCircle,
  Mic,
  Pause,
  Play,
  Radar,
  Rewind,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trophy,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { audioManager } from './audio';
import { AdminStudioModal, type AdminStudioTab } from './AdminStudioModal';
import { CityRadarTab } from './CityRadarTab';
import { TermsOfServiceModal } from './TermsOfServiceModal';
import { secretTipsPlayer, type SecretTipsSnapshot } from './secretTipsPlayer';
import {
  DEFAULT_SECRET_TIP_CHAPTERS,
  loadAllSecretTipAudio,
  loadSecretTipChapters,
  type CreatorIntegrations,
  type LevelMusicSlot,
  type RewardVideoMilestone,
  type RewardVideoSlot,
  type StoredMediaSlot,
  type TipLedgerState,
} from './creatorConfigStore';

interface CreatorInboxScreenProps {
  mediaSlots: Record<string, StoredMediaSlot>;
  levelMusicSlots: Record<number, LevelMusicSlot>;
  rewardVideos: Record<RewardVideoMilestone, RewardVideoSlot>;
  integrations: CreatorIntegrations;
  tipLedger: TipLedgerState;
  musicEnabled: boolean;
  musicVolume: number;
  onToggleMusic: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onUpdateSlot: (key: string, next: StoredMediaSlot) => void;
  onUpdateLevelMusic: (level: number, next: LevelMusicSlot) => void;
  onUpdateRewardVideo: (milestone: RewardVideoMilestone, next: RewardVideoSlot) => void;
  onUpdateIntegrations: (next: CreatorIntegrations) => void;
  onJumpToGameInvite?: (message: string) => void;
  onClose: () => void;
}

type InboxTab = 'inbox' | 'radar' | 'audiobooks';
type ReplyMode = 'voice' | 'video';

interface SponsoredVoiceNote {
  id: string;
  senderId: string;
  senderName: string;
  amount: number;
  timestampLabel: string;
  durationSec: number;
  replied: boolean;
  replyType?: ReplyMode;
  replySummary?: string;
  transcriptPreview: string;
  waveBars: number[];
  avatarUrl: string;
  verifiedVip?: boolean;
  vipBioLine?: string;
  vipHobbiesLine?: string;
  vipStatsLine?: string;
}

interface ChatMessage {
  id: string;
  sender: 'player' | 'creator';
  text: string;
  timestamp: string;
  kind?: 'text' | 'voice_reply' | 'video_reply' | 'tip_pill';
  tipAmount?: number;
  tipAccepted?: boolean;
}

interface VipSpenderThread {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  totalSpent: number;
  spinsPlayed: number;
  jackpotsHit: number;
  lastMessage: string;
  unread: number;
  jackpotHistory: string[];
  messages: ChatMessage[];
  showInBottomList?: boolean;
  isSimulated?: boolean;
}

interface AudiobookChapter {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  durationSec: number;
  summary: string;
}

const INBOX_STORAGE_KEY = 'modesty_match_creator_inbox_v2';
const DEFAULT_VIP_AVATAR_URL = '/assets/aistudio/vip_donald_photo.jpg';

const DEFAULT_VOICE_NOTES: SponsoredVoiceNote[] = [
  {
    id: 'vn-donald-50',
    senderId: 'donald',
    senderName: 'Donald',
    amount: 50,
    timestampLabel: '2:48 AM • Spin #7 Winner',
    durationSec: 42,
    replied: false,
    avatarUrl: DEFAULT_VIP_AVATAR_URL,
    verifiedVip: true,
    vipBioLine: 'Doctor • $100K+/yr • Age 34 • Drives: Mercedes-Benz',
    vipHobbiesLine: 'Dancing, Golf, Pool, Poker',
    vipStatsLine: '$70 Total Spent • 14 Spins • 2 Jackpots',
    transcriptPreview:
      'That triple gold hit was wild — send me a quick shoutout voice note when you get a second!',
    waveBars: [
      22, 48, 34, 70, 56, 84, 42, 66, 92, 58, 76, 40, 62, 88, 52, 74, 38, 82, 60, 44, 68, 90,
      46, 58, 32, 64, 78, 50, 72, 30, 54, 40,
    ],
  },
  {
    id: 'vn-devon-25',
    senderId: 'devon',
    senderName: 'Devon',
    amount: 25,
    timestampLabel: '1:15 AM • Spin #3 Winner',
    durationSec: 44,
    replied: false,
    avatarUrl: DEFAULT_VIP_AVATAR_URL,
    transcriptPreview:
      'Loving the new reels tonight! Excited for the next chapter drop whenever it goes live.',
    waveBars: [
      18, 36, 60, 44, 78, 52, 68, 34, 86, 54, 40, 72, 60, 90, 42, 66, 50, 74, 38, 80, 46, 62,
      32, 56, 70, 48, 36, 58, 28, 44, 32, 20,
    ],
  },
];

const DEFAULT_DONALD_THREAD: VipSpenderThread = {
  id: 'donald',
  name: 'Donald',
  initials: 'DN',
  avatarBg: 'from-[#F5C56B] to-[#B47E2A]',
  totalSpent: 70,
  spinsPlayed: 14,
  jackpotsHit: 2,
  lastMessage: 'That triple gold hit was wild — loved your vibe!',
  unread: 0,
  showInBottomList: false,
  isSimulated: true,
  jackpotHistory: [
    '2:48 AM · Spin #7 · Triple Gold (+$50 Tip)',
    '1:52 AM · Spin #4 · Royal Emerald (+$20 Tip)',
  ],
  messages: [
    {
      id: 'm-dn-1',
      sender: 'player',
      text: 'That triple gold hit was wild — your classy, modest tease had me spinning all night! ✨',
      timestamp: '2:49 AM',
      kind: 'text',
    },
  ],
};

const DEFAULT_VIP_THREADS: VipSpenderThread[] = [
  DEFAULT_DONALD_THREAD,
  {
    id: 'devon',
    name: 'Devon',
    initials: 'DV',
    avatarBg: 'from-[#10B981] to-[#047857]',
    totalSpent: 20,
    spinsPlayed: 6,
    jackpotsHit: 1,
    lastMessage: "Can't wait for the next chapter! 🎧",
    unread: 1,
    showInBottomList: true,
    isSimulated: true,
    jackpotHistory: ['1:15 AM · Spin #3 · Crimson Match (+$25 Tip)'],
    messages: [
      {
        id: 'm-dv-1',
        sender: 'player',
        text: "Can't wait for the next chapter! 🎧",
        timestamp: '1:18 AM',
        kind: 'text',
      },
    ],
  },
];

interface SimulatedTipReply {
  amount: number;
  text: string;
}

const SIMULATED_FOMO_LOOP: SimulatedTipReply[] = [
  {
    amount: 377,
    text: "Love how classy and modest you keep it — I'm glad I can spoil you. Is that enough to cover your bills this week, or what else do you need?",
  },
  {
    amount: 225,
    text: "Your modest tease style hits way different than anyone else on here. Let me treat you right — where can I take you out to dinner this Friday?",
  },
  {
    amount: 150,
    text: "Just sent a little extra toward your goals because you earned every dollar. What's your favorite spot for a real date night?",
  },
  {
    amount: 275,
    text: "You stay so graceful and fun to watch — I don't mind handling your bills at all. Which bill or treat can I knock out for you next?",
  },
  {
    amount: 75,
    text: "Still thinking about that smile after my last spin. Keeping it classy looks incredible on you — can I plan a surprise dinner and spoil you properly?",
  },
  {
    amount: 325,
    text: "Putting this straight toward whatever makes your week lighter, gorgeous. Tell me honestly — would you rather have me fly you to dinner or take care of your next big bill?",
  },
  {
    amount: 125,
    text: "You make every spin feel effortless with that sweet modest energy. What's one thing on your wishlist I can surprise you with before the weekend?",
  },
  {
    amount: 50,
    text: "Little boost for you just because I love supporting a woman who keeps her standards high. When are you free so I can take you out somewhere special?",
  },
];

function getThreadLoopOffset(threadId: string): number {
  if (threadId === 'devon') return 0;
  if (threadId === 'donald') return 1;
  let hash = 0;
  for (let i = 0; i < threadId.length; i++) {
    hash = (hash * 31 + threadId.charCodeAt(i)) % SIMULATED_FOMO_LOOP.length;
  }
  return hash;
}

const AUDIOBOOK_CHAPTERS: AudiobookChapter[] = [
  {
    id: 'ch-1',
    number: 1,
    title: 'Welcome to the First 100',
    subtitle: 'Founders Mindset & 100% Tip Model',
    durationSec: 255,
    summary: 'How Founding Creators turn every slot spin into direct, recurring VIP income.',
  },
  {
    id: 'ch-2',
    number: 2,
    title: 'The $50 Voice Note Reply Formula',
    subtitle: 'Async Replies Without Sharing Your Number',
    durationSec: 342,
    summary: 'Exact 20-second scripts that make top spenders replay and tip again tonight.',
  },
  {
    id: 'ch-3',
    number: 3,
    title: 'Turning Casual Spins into VIP Whales',
    subtitle: 'Spotting High-Value Signals in Your Inbox',
    durationSec: 298,
    summary: 'Prioritizing highest-dollar voice notes first so your time earns max payout.',
  },
  {
    id: 'ch-4',
    number: 4,
    title: 'Recruiting Your City Team',
    subtitle: 'Scaling Beyond Solo Streams',
    durationSec: 380,
    summary: 'Simple invite templates to lock in founding spots before Sunday cutoff.',
  },
];

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

function loadSavedInbox(): {
  voiceNotes: SponsoredVoiceNote[];
  threads: VipSpenderThread[];
  baseUnlocked: number;
} {
  try {
    const raw = localStorage.getItem(INBOX_STORAGE_KEY);
    if (!raw) {
      return {
        voiceNotes: DEFAULT_VOICE_NOTES,
        threads: DEFAULT_VIP_THREADS,
        baseUnlocked: 70, // $70 earlier tonight + $50 Donald + $25 Devon = $145.00 unlocked tonight
      };
    }
    const parsed = JSON.parse(raw) as {
      voiceNotes?: SponsoredVoiceNote[];
      threads?: VipSpenderThread[];
      baseUnlocked?: number;
    };
    const loadedThreads: VipSpenderThread[] =
      Array.isArray(parsed.threads) && parsed.threads.length > 0
        ? parsed.threads.map((t) => ({
            ...t,
            isSimulated: t.isSimulated ?? true,
            showInBottomList: t.id === 'donald' ? false : (t.showInBottomList ?? true),
          }))
        : DEFAULT_VIP_THREADS;
    const ensuredThreads = loadedThreads.some((t) => t.id === 'donald')
      ? loadedThreads
      : [DEFAULT_DONALD_THREAD, ...loadedThreads];

    return {
      voiceNotes:
        Array.isArray(parsed.voiceNotes) && parsed.voiceNotes.length > 0
          ? parsed.voiceNotes
          : DEFAULT_VOICE_NOTES,
      threads: ensuredThreads,
      baseUnlocked: typeof parsed.baseUnlocked === 'number' ? parsed.baseUnlocked : 70,
    };
  } catch {
    return {
      voiceNotes: DEFAULT_VOICE_NOTES,
      threads: DEFAULT_VIP_THREADS,
      baseUnlocked: 70,
    };
  }
}

function saveInboxState(
  voiceNotes: SponsoredVoiceNote[],
  threads: VipSpenderThread[],
  baseUnlocked: number
): void {
  try {
    localStorage.setItem(
      INBOX_STORAGE_KEY,
      JSON.stringify({ voiceNotes, threads, baseUnlocked })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export const CreatorInboxScreen: React.FC<CreatorInboxScreenProps> = ({
  mediaSlots,
  levelMusicSlots,
  rewardVideos,
  integrations,
  tipLedger,
  musicEnabled,
  musicVolume,
  onToggleMusic,
  onChangeMusicVolume,
  onUpdateSlot,
  onUpdateLevelMusic,
  onUpdateRewardVideo,
  onUpdateIntegrations,
  onJumpToGameInvite,
  onClose,
}) => {
  const initialData = useMemo(() => loadSavedInbox(), []);
  const [activeTab, setActiveTab] = useState<InboxTab>('inbox');
  const [voiceNotes, setVoiceNotes] = useState<SponsoredVoiceNote[]>(initialData.voiceNotes);
  const [threads, setThreads] = useState<VipSpenderThread[]>(initialData.threads);
  const [baseUnlocked, setBaseUnlocked] = useState<number>(initialData.baseUnlocked);
  const [initialTipBalanceRef] = useState<number>(tipLedger.creatorBalance);

  // Voice note playback state
  const [playingNoteId, setPlayingNoteId] = useState<string | null>(null);
  const [noteProgressSec, setNoteProgressSec] = useState<Record<string, number>>({});
  const playTimerRef = useRef<number | null>(null);

  // Voice / Video reply recorder modal state
  const [replyTarget, setReplyTarget] = useState<SponsoredVoiceNote | null>(null);
  const [replyMode, setReplyMode] = useState<ReplyMode>('voice');
  const [recording, setRecording] = useState(false);
  const [recordedReady, setRecordedReady] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [replyNoteDraft, setReplyNoteDraft] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recTimerRef = useRef<number | null>(null);

  // Direct chat drawer state
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [chatDraft, setChatDraft] = useState('');
  const [typingThreads, setTypingThreads] = useState<Record<string, boolean>>({});
  const [earningsFlash, setEarningsFlash] = useState(false);
  const replyTimersRef = useRef<Record<string, number>>({});
  const flashTimerRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Secret Tips persistent Drive Mode background audio player snapshot
  const [tipsSnap, setTipsSnap] = useState<SecretTipsSnapshot>(() => secretTipsPlayer.getSnapshot());

  // Admin studio modal
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminStudioTab>('reels');
  const [showTos, setShowTos] = useState(false);

  // Hydrate Secret Tips library from localStorage + IndexedDB and subscribe to background player
  useEffect(() => {
    let mounted = true;
    const unsubscribe = secretTipsPlayer.subscribe((snap) => {
      if (mounted) setTipsSnap(snap);
    });
    const savedChapters = loadSecretTipChapters();
    void loadAllSecretTipAudio().then((audioMap) => {
      if (!mounted) return;
      secretTipsPlayer.setLibrary(savedChapters, audioMap);
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Persist inbox updates
  useEffect(() => {
    saveInboxState(voiceNotes, threads, baseUnlocked);
  }, [voiceNotes, threads, baseUnlocked]);

  // Keep game music completely stopped while inside Creator Inbox
  useEffect(() => {
    audioManager.setMusicSuppressed(true, 'creator-inbox');
    audioManager.stopMusic();
    audioManager.stopPoseVoice();
    return () => {
      audioManager.setMusicSuppressed(false, 'creator-inbox');
    };
  }, []);

  // Sort voice notes highest dollar amount first
  const sortedVoiceNotes = useMemo(
    () => [...voiceNotes].sort((a, b) => b.amount - a.amount),
    [voiceNotes]
  );

  const unreadVoiceCount = useMemo(
    () => voiceNotes.filter((n) => !n.replied).length,
    [voiceNotes]
  );

  const liveTipDelta = Math.max(0, tipLedger.creatorBalance - initialTipBalanceRef);
  const totalUnlockedTonight = useMemo(() => {
    const voiceTotal = voiceNotes.reduce((sum, n) => sum + n.amount, 0);
    return baseUnlocked + voiceTotal + liveTipDelta;
  }, [baseUnlocked, voiceNotes, liveTipDelta]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || null,
    [threads, activeThreadId]
  );

  const visibleBottomThreads = useMemo(
    () => threads.filter((t) => t.showInBottomList !== false),
    [threads]
  );

  // Audio playback ticker for voice notes
  useEffect(() => {
    if (playTimerRef.current !== null) {
      window.clearInterval(playTimerRef.current);
      playTimerRef.current = null;
    }
    if (!playingNoteId) return;
    const target = voiceNotes.find((n) => n.id === playingNoteId);
    if (!target) {
      setPlayingNoteId(null);
      return;
    }

    playTimerRef.current = window.setInterval(() => {
      setNoteProgressSec((prev) => {
        const nextVal = (prev[playingNoteId] || 0) + 0.25;
        if (nextVal >= target.durationSec) {
          setPlayingNoteId(null);
          return { ...prev, [playingNoteId]: 0 };
        }
        return { ...prev, [playingNoteId]: nextVal };
      });
    }, 250);

    return () => {
      if (playTimerRef.current !== null) {
        window.clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }
    };
  }, [playingNoteId, voiceNotes]);

  // Clean up media stream when recorder closes
  const stopMediaStream = () => {
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(
    () => () => {
      stopMediaStream();
      Object.values(replyTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
      replyTimersRef.current = {};
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    },
    []
  );

  // Attempt live camera/mic preview inside recorder modal when switching mode
  useEffect(() => {
    if (!replyTarget) {
      stopMediaStream();
      setCameraError(null);
      return;
    }
    let cancelled = false;
    const initPreview = async () => {
      stopMediaStream();
      setCameraError(null);
      if (replyMode !== 'video') return;
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera preview unavailable here — tap Record to save a simulated video reply.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mediaStreamRef.current = stream;
        if (previewVideoRef.current) {
          previewVideoRef.current.srcObject = stream;
          void previewVideoRef.current.play().catch(() => {});
        }
      } catch {
        if (!cancelled) {
          setCameraError('Camera permission not granted — you can still record & send a quick reply.');
        }
      }
    };
    void initPreview();
    return () => {
      cancelled = true;
    };
  }, [replyTarget, replyMode]);

  const handleTogglePlayNote = (note: SponsoredVoiceNote) => {
    setPlayingNoteId((prev) => (prev === note.id ? null : note.id));
  };

  const handleOpenReplyModal = (note: SponsoredVoiceNote) => {
    setPlayingNoteId(null);
    setReplyTarget(note);
    setReplyMode('voice');
    setRecording(false);
    setRecordedReady(false);
    setRecordSec(0);
    setReplyNoteDraft('');
  };

  const handleStartRecording = () => {
    setRecordedReady(false);
    setRecordSec(0);
    setRecording(true);
    if (recTimerRef.current !== null) window.clearInterval(recTimerRef.current);
    recTimerRef.current = window.setInterval(() => {
      setRecordSec((s) => s + 1);
    }, 1000);
  };

  const handleStopRecording = () => {
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    setRecording(false);
    setRecordedReady(true);
  };

  const handleSendRecordedReply = () => {
    if (!replyTarget) return;
    const clipLen = Math.max(3, recordSec || 8);
    const summaryLabel =
      replyMode === 'video'
        ? `Sent ${formatDuration(clipLen)} Video Reply`
        : `Sent ${formatDuration(clipLen)} Voice Reply`;
    const customMsg =
      replyNoteDraft.trim() ||
      (replyMode === 'video'
        ? `🎥 Selfie video reply (${formatDuration(clipLen)}) sent privately!`
        : `🎙️ Voice note reply (${formatDuration(clipLen)}) sent privately!`);

    setVoiceNotes((prev) =>
      prev.map((n) =>
        n.id === replyTarget.id
          ? {
              ...n,
              replied: true,
              replyType: replyMode,
              replySummary: summaryLabel,
            }
          : n
      )
    );

    // Log reply right inside that VIP player's Direct Chat thread too
    const nowLabel = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setThreads((prev) =>
      prev.map((t) =>
        t.id === replyTarget.senderId
          ? {
              ...t,
              unread: 0,
              lastMessage: customMsg,
              messages: [
                ...t.messages,
                {
                  id: `reply-${Date.now()}`,
                  sender: 'creator',
                  text: customMsg,
                  timestamp: nowLabel,
                  kind: replyMode === 'video' ? 'video_reply' : 'voice_reply',
                },
              ],
            }
          : t
      )
    );

    stopMediaStream();
    setReplyTarget(null);
  };

  const handleOpenThread = (threadId: string) => {
    setActiveThreadId(threadId);
    setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t)));
  };

  // Auto-scroll private chat drawer to newest message or typing indicator
  const activeThreadTyping = activeThreadId ? Boolean(typingThreads[activeThreadId]) : false;
  useEffect(() => {
    if (!activeThreadId) return;
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeThread?.messages.length, activeThreadTyping, activeThreadId]);

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !chatDraft.trim()) return;
    const text = chatDraft.trim();
    const threadId = activeThread.id;
    const isSimulatedThread = activeThread.isSimulated !== false;
    const priorTipCount = activeThread.messages.filter((m) => m.kind === 'tip_pill').length;
    const nowLabel = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              lastMessage: text,
              unread: 0,
              messages: [
                ...t.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: 'creator',
                  text,
                  timestamp: nowLabel,
                  kind: 'text',
                },
              ],
            }
          : t
      )
    );
    setChatDraft('');

    // Continuous FOMO money-and-date simulation loop across Donald, Devon, and all simulated threads
    if (isSimulatedThread && replyTimersRef.current[threadId] === undefined) {
      setTypingThreads((prev) => ({ ...prev, [threadId]: true }));
      const scriptIdx = (priorTipCount + getThreadLoopOffset(threadId)) % SIMULATED_FOMO_LOOP.length;
      const scriptedReply = SIMULATED_FOMO_LOOP[scriptIdx];

      replyTimersRef.current[threadId] = window.setTimeout(() => {
        delete replyTimersRef.current[threadId];
        setTypingThreads((prev) => ({ ...prev, [threadId]: false }));
        const dropTime = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        const tipAmount = scriptedReply.amount;
        const formattedTip = tipAmount.toFixed(2);
        const tipLine = scriptedReply.text;

        // Keep tip pending until the creator explicitly taps "ACCEPT $[AMOUNT] TIP"
        setThreads((prev) =>
          prev.map((t) => {
            if (t.id !== threadId) return t;
            return {
              ...t,
              lastMessage: tipLine,
              unread: 0,
              messages: [
                ...t.messages,
                {
                  id: `${threadId}-tip-msg-${Date.now()}`,
                  sender: 'player',
                  text: tipLine,
                  timestamp: dropTime,
                  kind: 'text',
                },
                {
                  id: `${threadId}-tip-pill-${Date.now()}`,
                  sender: 'player',
                  text: `ACCEPT $${formattedTip} TIP`,
                  timestamp: dropTime,
                  kind: 'tip_pill',
                  tipAmount,
                  tipAccepted: false,
                },
              ],
            };
          })
        );
      }, 2000);
    }
  };

  const handleAcceptTip = (threadId: string, msgId: string) => {
    const thread = threads.find((t) => t.id === threadId);
    const msg = thread?.messages.find((m) => m.id === msgId);
    if (!thread || !msg || msg.kind !== 'tip_pill') return;

    // Prevent double-claiming accepted tips or legacy auto-credited entries
    const isLegacyAccepted = msg.tipAccepted === undefined && msg.text.includes('TIP RECEIVED');
    if (msg.tipAccepted || isLegacyAccepted) return;

    const parsedFallback = Number(msg.text.replace(/[^0-9.]/g, ''));
    const tipAmount =
      typeof msg.tipAmount === 'number' && msg.tipAmount > 0
        ? msg.tipAmount
        : Number.isFinite(parsedFallback) && parsedFallback > 0
          ? parsedFallback
          : 0;
    if (tipAmount <= 0) return;

    const formattedTip = tipAmount.toFixed(2);
    const claimTime = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

    setBaseUnlocked((prev) => prev + tipAmount);
    setEarningsFlash(true);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      setEarningsFlash(false);
    }, 2600);

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          totalSpent: t.totalSpent + tipAmount,
          jackpotHistory: [
            `${claimTime} · Private Lounge Tip (+$${formattedTip})`,
            ...t.jackpotHistory.slice(0, 5),
          ],
          messages: t.messages.map((m) =>
            m.id === msgId
              ? {
                  ...m,
                  tipAmount,
                  tipAccepted: true,
                  text: `TIP ACCEPTED • +$${formattedTip}`,
                }
              : m
          ),
        };
      })
    );
  };

  const activeChapter =
    tipsSnap.chapters[tipsSnap.activeIndex] ||
    tipsSnap.chapters[0] ||
    DEFAULT_SECRET_TIP_CHAPTERS[0];
  const bookDurationSec = tipsSnap.durationSec || activeChapter.durationSec || 180;
  const bookProgressPct =
    bookDurationSec > 0
      ? Math.min(100, (tipsSnap.elapsedSec / bookDurationSec) * 100)
      : 0;

  return (
    <div className="absolute inset-0 z-40 h-full w-full overflow-hidden flex flex-col bg-[radial-gradient(circle_at_50%_18%,#451434_0%,#210B1F_45%,#0C040D_100%)] text-white select-none">
      {/* Subtle Vegas lounge sparkle accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-6 left-4 w-2 h-2 rounded-full bg-[#FFE89C] animate-[marqueeBulbTwinkle_1.8s_ease-in-out_infinite]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 right-5 w-1.5 h-1.5 rounded-full bg-[#FFD60A] animate-[marqueeBulbTwinkle_2.3s_ease-in-out_infinite_0.5s]"
      />

      {/* BRASS & NEON MARQUEE OUTER FRAME */}
      <div className="relative flex-1 min-h-0 m-1.5 mb-0 rounded-t-[26px] border-2 border-[#E7BA5A] bg-gradient-to-b from-[#2A0E24] via-[#1B091B] to-[#0D1E15] shadow-[0_0_28px_rgba(231,186,90,0.28),inset_0_0_20px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden">
        {/* Decorative Glowing Marquee Bulb Rails (Left & Right) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-3 left-0.5 w-2 flex flex-col justify-between items-center z-20"
        >
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={`lb-${i}`}
              className="w-1.5 h-1.5 rounded-full bg-[#FFF2AE] shadow-[0_0_6px_rgba(255,214,10,0.95)]"
              style={{
                animation: `marqueeBulbTwinkle ${1.4 + (i % 3) * 0.35}s ease-in-out ${i * 0.12}s infinite`,
              }}
            />
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-3 right-0.5 w-2 flex flex-col justify-between items-center z-20"
        >
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={`rb-${i}`}
              className="w-1.5 h-1.5 rounded-full bg-[#FFF2AE] shadow-[0_0_6px_rgba(255,214,10,0.95)]"
              style={{
                animation: `marqueeBulbTwinkle ${1.4 + ((i + 1) % 3) * 0.35}s ease-in-out ${i * 0.15}s infinite`,
              }}
            />
          ))}
        </div>

        {/* 1. HOTEL MARQUEE HEADER */}
        <div className="relative shrink-0 px-3.5 pt-2.5 pb-2 bg-gradient-to-b from-[#4C1224] via-[#310C1E] to-[#210A1D] border-b-2 border-[#E7BA5A]/80 shadow-[0_6px_18px_rgba(0,0,0,0.65)]">
          <div className="flex items-center justify-between gap-2">
            {/* LEFT HOTEL LAMP: MESSAGE WAITING */}
            <div className="flex flex-col items-center shrink-0 w-[86px]">
              <div className="relative flex flex-col items-center">
                {/* Brass hotel lantern icon */}
                <div
                  className={`w-9 h-9 rounded-t-xl rounded-b-md border-2 border-[#F5C56B] bg-gradient-to-b from-[#FDE68A] via-[#EF4444] to-[#7F1D1D] flex items-center justify-center shadow-[0_0_18px_rgba(239,68,68,0.85)] ${
                    unreadVoiceCount > 0 ? 'animate-[lampPulseGlow_1.3s_ease-in-out_infinite]' : 'opacity-65'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-[#FFF9D6]" />
                </div>
                <span className="mt-0.5 text-[8px] font-black leading-none tracking-wider uppercase text-[#FFE8B0] text-center">
                  Message
                  <br />
                  Waiting
                </span>
              </div>
              <div className="mt-1 px-1.5 py-0.5 rounded bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#991B1B] border border-[#F5C56B]/80 text-[6.8px] font-black uppercase tracking-tight text-white whitespace-nowrap shadow">
                {unreadVoiceCount} Unread Voice {unreadVoiceCount === 1 ? 'Note' : 'Notes'}
              </div>
            </div>

            {/* CENTER BRASS & NEON MARQUEE */}
            <div className="relative flex-1 min-w-0 rounded-2xl border-2 border-[#FFD60A] bg-gradient-to-b from-[#7F1D1D] via-[#5B1018] to-[#3B080E] px-2 py-2 shadow-[0_0_24px_rgba(255,214,10,0.45),inset_0_2px_10px_rgba(0,0,0,0.6)] text-center">
              <div
                aria-hidden="true"
                className="flex items-center justify-around mb-0.5 px-1"
              >
                {Array.from({ length: 7 }).map((_, i) => (
                  <span
                    key={`tb-${i}`}
                    className="w-1.5 h-1.5 rounded-full bg-[#FFF5B8] shadow-[0_0_5px_#FFD60A]"
                  />
                ))}
              </div>
              <h1 className="font-game text-[clamp(17px,2.8vh,24px)] leading-[0.95] tracking-wide uppercase bg-gradient-to-b from-[#FFF6C2] via-[#FFD60A] to-[#C88A16] bg-clip-text text-transparent drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                Creator
                <br />
                Inbox
              </h1>
              <div
                aria-hidden="true"
                className="flex items-center justify-around mt-0.5 px-1"
              >
                {Array.from({ length: 7 }).map((_, i) => (
                  <span
                    key={`bb-${i}`}
                    className="w-1.5 h-1.5 rounded-full bg-[#FFF5B8] shadow-[0_0_5px_#FFD60A]"
                  />
                ))}
              </div>
            </div>

            {/* RIGHT EMERALD CASINO CHIP: LIVE EARNINGS */}
            <div className="shrink-0 w-[86px] flex flex-col items-center">
              <div
                className={`w-[74px] h-[74px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#4ADE80_0%,#10B981_38%,#047857_75%,#022C22_100%)] border-[3px] border-dashed border-[#FFF2AE] ring-2 ring-[#10B981] flex flex-col items-center justify-center text-center px-1 transition-transform duration-300 ${
                  earningsFlash
                    ? 'scale-110 shadow-[0_0_34px_rgba(74,222,128,1)] ring-[#FFF2AE]'
                    : 'shadow-[0_0_22px_rgba(16,185,129,0.75)]'
                }`}
              >
                <span className="text-[11px] font-black leading-none text-[#FFF9D6] drop-shadow tabular-nums">
                  +${totalUnlockedTonight.toFixed(2)}
                </span>
                <span className="mt-0.5 text-[6.5px] font-extrabold uppercase leading-[1.05] tracking-wider text-white/95">
                  Unlocked
                  <br />
                  Tonight
                </span>
              </div>
            </div>
          </div>

          {/* Brass Star Divider Bar */}
          <div className="mt-2 h-3 rounded-full bg-gradient-to-r from-[#855B15] via-[#F5D37F] to-[#855B15] flex items-center justify-center gap-3 shadow-inner">
            <span className="text-[9px] text-[#3B2106]">★</span>
            <span className="text-[11px] text-[#3B2106]">★</span>
            <span className="text-[9px] text-[#3B2106]">★</span>
          </div>

          {/* Creator Lounge Quick Tab Switcher (Inbox | City Radar | Secret Tips) */}
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-black/45 border border-[#E7BA5A]/45 p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('inbox');
              }}
              className={`h-7 rounded-lg text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all ${
                activeTab === 'inbox'
                  ? 'bg-gradient-to-b from-[#FFE68F] to-[#C88A16] text-[#1D0F02] shadow-[0_0_10px_rgba(245,197,107,0.5)]'
                  : 'text-[#F5D37F]/85 hover:text-white'
              }`}
            >
              <Mail className="w-3 h-3 shrink-0" />
              <span>Inbox</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('radar');
              }}
              className={`h-7 rounded-lg text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all ${
                activeTab === 'radar'
                  ? 'bg-gradient-to-b from-[#4ADE80] to-[#059669] text-[#052E16] shadow-[0_0_12px_rgba(74,222,128,0.65)]'
                  : 'text-[#86EFAC] hover:text-white'
              }`}
            >
              <Radar className="w-3 h-3 shrink-0" />
              <span>City Radar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('audiobooks');
              }}
              className={`h-7 rounded-lg text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all ${
                activeTab === 'audiobooks'
                  ? 'bg-gradient-to-b from-[#FFE68F] to-[#C88A16] text-[#1D0F02] shadow-[0_0_10px_rgba(245,197,107,0.5)]'
                  : 'text-[#F5D37F]/85 hover:text-white'
              }`}
            >
              <Headphones className="w-3 h-3 shrink-0" />
              <span>Secret Tips</span>
            </button>
          </div>
        </div>

        {/* MAIN SCROLLABLE LOUNGE CONTENT */}
        {activeTab === 'radar' ? (
          <CityRadarTab
            creatorName="Maya"
            onSendGameInvite={(_player, _url) => {
              // Invite toast and push message are handled directly inside CityRadarTab
            }}
            onJumpToGame={(msg) => {
              onClose();
              onJumpToGameInvite?.(msg);
            }}
          />
        ) : activeTab === 'inbox' ? (
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden studio-scroll px-3 py-2.5 space-y-2.5">
            {/* 2. SPONSORED VOICE NOTES QUEUE */}
            <section className="space-y-2">
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-0.5 rounded-full bg-gradient-to-r from-[#064E3B] via-[#0F7A49] to-[#064E3B] border border-[#F5C56B] text-[9.5px] font-black uppercase tracking-[0.14em] text-[#FFF1B8] shadow">
                  <span>★</span>
                  <span>Sponsored Voice Notes</span>
                  <span>★</span>
                </div>
              </div>

              {sortedVoiceNotes.map((note, idx) => {
                const isPlaying = playingNoteId === note.id;
                const elapsed = noteProgressSec[note.id] || 0;
                const pct = note.durationSec > 0 ? Math.min(100, (elapsed / note.durationSec) * 100) : 0;
                const isTopCard = idx === 0;

                return (
                  <div
                    key={note.id}
                    className={`relative rounded-2xl border-2 border-[#E7BA5A] bg-gradient-to-b from-[#661923] via-[#48101A] to-[#2F0A12] shadow-[0_8px_22px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,232,160,0.3)] overflow-hidden ${
                      isTopCard ? 'p-3 space-y-2' : 'p-2.5 space-y-2'
                    }`}
                  >
                    {/* Card Header Row with Realistic Profile Photo */}
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0 w-11 h-11 rounded-xl overflow-hidden border-2 border-[#F5D37F] shadow-[0_4px_12px_rgba(0,0,0,0.55)] bg-[#1B091B]">
                          <img
                            src={note.avatarUrl || DEFAULT_VIP_AVATAR_URL}
                            alt={note.senderName}
                            className="w-full h-full object-cover block"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-[13px] font-black text-white leading-tight truncate">
                              {note.senderName}{' '}
                              <span className="text-[#FFD60A]">• ${note.amount} PAID</span>
                            </p>
                            {!note.replied && isTopCard && (
                              <span
                                aria-label="Unread voice note"
                                className="w-2.5 h-2.5 rounded-full bg-[#EF4444] shadow-[0_0_10px_#EF4444] animate-[lampPulseGlow_1.15s_ease-in-out_infinite] shrink-0"
                              />
                            )}
                          </div>
                          <p className="text-[10px] font-semibold text-[#F5D37F]/90 mt-0.5 truncate">
                            {note.timestampLabel}
                          </p>
                        </div>
                      </div>

                      {/* Top card shows green $50 PAID chip; second card shows glowing red hotel light alone */}
                      {isTopCard ? (
                        <div className="shrink-0 w-11 h-11 rounded-full bg-[radial-gradient(circle_at_35%_30%,#4ADE80_0%,#16A34A_48%,#065F46_100%)] border-2 border-dashed border-[#FFF3B0] ring-1 ring-[#4ADE80]/80 shadow-[0_0_14px_rgba(34,197,94,0.65)] flex flex-col items-center justify-center text-center">
                          <span className="text-[11px] font-black text-white leading-none tabular-nums">
                            ${note.amount}
                          </span>
                          <span className="text-[6.5px] font-black uppercase text-[#DCFCE7] leading-none mt-0.5">
                            PAID
                          </span>
                        </div>
                      ) : !note.replied ? (
                        <div
                          aria-label="Unread message light"
                          className="shrink-0 w-10 h-10 rounded-t-xl rounded-b-md border-2 border-[#F5C56B] bg-gradient-to-b from-[#FDE68A] via-[#EF4444] to-[#7F1D1D] flex items-center justify-center shadow-[0_0_18px_rgba(239,68,68,0.95)] animate-[lampPulseGlow_1.15s_ease-in-out_infinite]"
                        >
                          <Sparkles className="w-4 h-4 text-[#FFF9D6]" />
                        </div>
                      ) : (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#059669]/35 border border-[#4ADE80]/80 text-[#86EFAC] text-[8.5px] font-black uppercase tracking-wider">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>LOCKED</span>
                        </span>
                      )}
                    </div>

                    {/* Donald's Verified VIP Profile Box (right inside his top card — tap to open Private Chat) */}
                    {note.verifiedVip && (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenThread(note.senderId)}
                        onKeyDown={(ev) => {
                          if (ev.key === 'Enter' || ev.key === ' ') {
                            ev.preventDefault();
                            handleOpenThread(note.senderId);
                          }
                        }}
                        className="rounded-xl bg-[#2A0910]/90 hover:bg-[#3A0C16]/95 border border-[#E7BA5A]/55 hover:border-[#F5D37F] px-2.5 py-2 space-y-1 shadow-inner transition-colors cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[10px] font-bold text-[#FFF3D1] leading-snug">
                            {note.vipBioLine}
                          </p>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="px-1.5 py-0.5 rounded bg-[#9E7822]/45 border border-[#F5D37F]/75 text-[7.5px] font-black uppercase tracking-wider text-[#FFEFA8]">
                              VERIFIED VIP
                            </span>
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#059669]/35 border border-[#4ADE80]/80 text-[7.5px] font-black uppercase tracking-wider text-[#86EFAC]">
                              <MessageCircle className="w-2.5 h-2.5" />
                              <span>Chat</span>
                            </span>
                          </div>
                        </div>
                        {note.vipHobbiesLine && (
                          <p className="text-[9.5px] text-white/90 leading-tight">
                            <span className="font-black text-[#F5C56B]">Hobbies:</span>{' '}
                            {note.vipHobbiesLine}
                          </p>
                        )}
                        {(() => {
                          const linkedThread = threads.find((t) => t.id === note.senderId);
                          const liveStats = linkedThread
                            ? `$${linkedThread.totalSpent} Total Spent • ${linkedThread.spinsPlayed} Spins • ${linkedThread.jackpotsHit} Jackpot${linkedThread.jackpotsHit === 1 ? '' : 's'}`
                            : note.vipStatsLine;
                          if (!liveStats) return null;
                          return (
                            <p className="text-[9.5px] text-white/90 leading-tight tabular-nums">
                              <span className="font-black text-[#F5C56B]">Stats:</span>{' '}
                              {liveStats}
                            </p>
                          );
                        })()}
                      </div>
                    )}

                    {/* Interactive Waveform Audio Player */}
                    <div className="relative rounded-xl bg-black/35 border border-[#E7BA5A]/30 px-2.5 py-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePlayNote(note)}
                        aria-label={isPlaying ? `Pause ${note.senderName}'s voice note` : `Play ${note.senderName}'s voice note`}
                        className="shrink-0 w-9 h-9 rounded-full bg-gradient-to-b from-[#4ADE80] via-[#00D632] to-[#047857] border-2 border-[#FFF3B0] shadow-[0_0_14px_rgba(0,214,50,0.7)] flex items-center justify-center text-white cursor-pointer active:scale-95 transition-transform"
                      >
                        {isPlaying ? (
                          <Pause className="w-4 h-4 fill-white" />
                        ) : (
                          <Play className="w-4 h-4 fill-white ml-0.5" />
                        )}
                      </button>

                      {/* Golden Audio Waveform */}
                      <div className="flex-1 min-w-0 h-8 flex items-center gap-[2px] overflow-hidden">
                        {note.waveBars.map((barH, bIdx) => {
                          const barPct = (bIdx / note.waveBars.length) * 100;
                          const isLit = isPlaying && barPct <= pct;
                          return (
                            <span
                              key={bIdx}
                              className={`flex-1 rounded-full transition-colors origin-center ${
                                isLit
                                  ? 'bg-[#FFF099] shadow-[0_0_6px_#FFD60A]'
                                  : isPlaying
                                    ? 'bg-[#F5C56B]/70'
                                    : 'bg-gradient-to-t from-[#B47E2A] via-[#FFD60A] to-[#FFF1B8]'
                              }`}
                              style={{
                                height: `${Math.max(18, barH)}%`,
                                animation: isPlaying
                                  ? `waveBarBounce ${0.42 + (bIdx % 4) * 0.14}s ease-in-out ${bIdx * 0.04}s infinite`
                                  : 'none',
                              }}
                            />
                          );
                        })}
                      </div>

                      <span className="shrink-0 text-[10px] font-mono font-bold text-[#FFE8B0] tabular-nums">
                        {isPlaying ? formatDuration(elapsed) : formatDuration(note.durationSec)}
                      </span>
                    </div>

                    {/* Full-Width Gold Reply Button & Clean Replied Badge */}
                    <div className="flex flex-col items-center gap-1.5 pt-0.5">
                      {note.replied && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#059669]/30 border border-[#4ADE80]/80 text-[#86EFAC] text-[9px] font-black uppercase tracking-wider">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>REPLIED • ${note.amount} LOCKED</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenReplyModal(note)}
                        className="w-full h-9 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#FFF1B8] via-[#F5C56B] to-[#C88A16] border border-[#FFF8DC] text-[#2E1803] text-[10px] font-black uppercase tracking-wide shadow-[0_4px_14px_rgba(245,197,107,0.45)] cursor-pointer active:scale-95 transition-transform px-3"
                      >
                        <Mic className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {note.replied ? 'Send Follow-Up (Voice or Video)' : 'Tap to Reply (Voice or Video)'}
                        </span>
                        <Video className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* DIRECT CHAT (Devon only — zero duplicate Donald) */}
            {visibleBottomThreads.length > 0 && (
              <section className="relative rounded-2xl border-2 border-[#E7BA5A] bg-gradient-to-b from-[#0E6A42] via-[#0B5133] to-[#083B24] p-2.5 shadow-[inset_0_4px_16px_rgba(0,0,0,0.45)] space-y-2">
                <div className="flex justify-center">
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-0.5 rounded-full bg-gradient-to-r from-[#855B15] via-[#E7BA5A] to-[#855B15] border border-[#FFF3B0]/80 text-[9.5px] font-black uppercase tracking-[0.14em] text-[#2B1502]">
                    <span>Direct Chat</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {visibleBottomThreads.map((thread) => (
                    <button
                      key={thread.id}
                      type="button"
                      onClick={() => handleOpenThread(thread.id)}
                      className="w-full text-left rounded-xl bg-[#073A24]/90 hover:bg-[#0B4D30] border border-[#E7BA5A]/60 px-2.5 py-2 flex items-center gap-2.5 transition-colors cursor-pointer active:scale-[0.99]"
                    >
                      <div className="relative shrink-0 w-10 h-10 rounded-full overflow-hidden border-2 border-[#F5D37F] shadow bg-[#062417]">
                        <img
                          src={DEFAULT_VIP_AVATAR_URL}
                          alt={thread.name}
                          className="w-full h-full object-cover block"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-black text-white leading-tight truncate">
                          {thread.name}{' '}
                          <span className="text-[#F5D37F] font-bold">
                            • ${thread.totalSpent} Total Spent • {thread.spinsPlayed} Spins
                          </span>
                        </p>
                        <p className="text-[10px] text-white/80 truncate mt-0.5">
                          {thread.lastMessage}
                        </p>
                      </div>

                      {thread.unread > 0 && (
                        <span className="shrink-0 w-5 h-5 rounded-full bg-[#00D632] text-[#052E16] text-[10px] font-black flex items-center justify-center shadow-[0_0_10px_rgba(0,214,50,0.8)]">
                          {thread.unread}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          /* DRIVE MODE SECRET TIPS AUDIO PLAYER (Background-Persistent) */
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden studio-scroll px-3.5 py-3 space-y-3 bg-gradient-to-b from-[#17121E] via-[#0F1E18] to-[#081510]">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#064E3B] border border-[#F5C56B] text-[9.5px] font-black uppercase tracking-widest text-[#FFF1B8]">
                <Headphones className="w-3 h-3 text-[#4ADE80]" />
                <span>Secret Tips · Drive Mode</span>
              </div>
              <p className="text-[10.5px] text-white/75">
                Keeps playing in the background while driving or browsing the game
              </p>
            </div>

            {/* Active Chapter Now-Playing Deck */}
            <div className="rounded-2xl border-2 border-[#E7BA5A] bg-gradient-to-b from-[#0E5133] via-[#0A3A25] to-[#062417] p-4 space-y-3 shadow-[0_12px_28px_rgba(0,0,0,0.65)]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#F5D37F]">
                      Chapter {activeChapter.number} of {tipsSnap.chapters.length}
                    </p>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase border ${
                        tipsSnap.hasRealAudio
                          ? 'bg-[#10B981]/25 border-[#4ADE80]/70 text-[#86EFAC]'
                          : 'bg-black/40 border-[#F5D37F]/45 text-[#FFE8B0]'
                      }`}
                    >
                      {tipsSnap.hasRealAudio ? 'Founder MP3' : 'Demo Preview'}
                    </span>
                  </div>
                  <h2 className="text-sm font-black text-white leading-snug mt-0.5">
                    {activeChapter.title}
                  </h2>
                  <p className="text-[11px] text-[#A7F3D0] mt-0.5">{activeChapter.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    secretTipsPlayer.cycleSpeed();
                  }}
                  className="shrink-0 px-2 py-1 rounded-lg bg-black/40 border border-[#F5C56B]/60 text-[10px] font-black text-[#FFE8B0] cursor-pointer"
                >
                  {tipsSnap.speed}x
                </button>
              </div>

              <p className="text-[11px] text-white/80 leading-relaxed">{activeChapter.summary}</p>

              {/* Background Active Pill */}
              {tipsSnap.playing && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 border border-[#4ADE80]/55 text-[9.5px] font-bold text-[#86EFAC]">
                  <span className="w-2 h-2 rounded-full bg-[#4ADE80] animate-ping" />
                  <span>Playing in background • Safe while driving</span>
                </div>
              )}

              {/* Interactive Scrubbing Progress Bar */}
              <div className="space-y-1">
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, Math.floor(bookDurationSec))}
                  value={Math.min(Math.floor(bookDurationSec), Math.floor(tipsSnap.elapsedSec))}
                  onChange={(e) => secretTipsPlayer.seekTo(Number(e.target.value))}
                  aria-label="Secret Tips playback position"
                  className="w-full h-2 accent-[#00D632] cursor-pointer"
                />
                <div className="w-full h-1.5 rounded-full bg-black/50 border border-[#F5C56B]/25 overflow-hidden -mt-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00D632] via-[#FFD60A] to-[#00D632] transition-all duration-300"
                    style={{ width: `${bookProgressPct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-[#FFE8B0] tabular-nums">
                  <span>{formatDuration(tipsSnap.elapsedSec)}</span>
                  <span>{formatDuration(bookDurationSec)}</span>
                </div>
              </div>

              {/* Oversized Drive-Safe Controls */}
              <div className="flex items-center justify-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    secretTipsPlayer.seekBy(-15);
                  }}
                  aria-label="Rewind 15 seconds"
                  className="w-12 h-12 rounded-full bg-black/45 border border-[#F5C56B]/60 flex items-center justify-center text-[#FFE8B0] cursor-pointer active:scale-95"
                >
                  <Rewind className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    secretTipsPlayer.togglePlay();
                  }}
                  aria-label={tipsSnap.playing ? 'Pause Secret Tips' : 'Play Secret Tips'}
                  className="w-16 h-16 rounded-full bg-gradient-to-b from-[#4ADE80] via-[#00D632] to-[#047857] border-2 border-[#FFF3B0] shadow-[0_0_24px_rgba(0,214,50,0.75)] flex items-center justify-center text-white cursor-pointer active:scale-95"
                >
                  {tipsSnap.playing ? (
                    <Pause className="w-7 h-7 fill-white" />
                  ) : (
                    <Play className="w-7 h-7 fill-white ml-1" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    secretTipsPlayer.seekBy(15);
                  }}
                  aria-label="Forward 15 seconds"
                  className="w-12 h-12 rounded-full bg-black/45 border border-[#F5C56B]/60 flex items-center justify-center text-[#FFE8B0] cursor-pointer active:scale-95"
                >
                  <FastForward className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Chapter List */}
            <div className="space-y-2">
              {tipsSnap.chapters.map((ch, idx) => {
                const isSelected = idx === tipsSnap.activeIndex;
                const slot = tipsSnap.audioMap[ch.id];
                const hasMp3 = Boolean(slot?.objectUrl);
                const chDur = hasMp3 && slot.durationSec > 0 ? slot.durationSec : ch.durationSec;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      secretTipsPlayer.selectChapter(idx, true);
                    }}
                    className={`w-full text-left rounded-xl p-2.5 border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#0C4F32] border-[#FFD60A] shadow-[0_0_14px_rgba(255,214,10,0.28)]'
                        : 'bg-black/35 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[11px] font-black text-white truncate">
                          {ch.number}. {ch.title}
                        </p>
                        {hasMp3 && (
                          <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#059669]/35 border border-[#4ADE80]/60 text-[7.5px] font-black uppercase text-[#86EFAC]">
                            MP3
                          </span>
                        )}
                      </div>
                      <p className="text-[9.5px] text-white/65 truncate">{ch.subtitle}</p>
                    </div>
                    <span className="shrink-0 text-[10px] font-mono text-[#F5D37F] tabular-nums">
                      {formatDuration(chDur)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Founder MP3 Upload Shortcut */}
            <button
              type="button"
              onClick={() => {
                setAdminInitialTab('audio_pay');
                setAdminOpen(true);
              }}
              className="w-full h-10 rounded-xl bg-gradient-to-r from-[#3D2B0D] via-[#593F14] to-[#3D2B0D] border border-[#E7BA5A]/80 text-[#FFE8B0] text-[10.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99]"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#FFD60A]" />
              <span>Upload New Training MP3s (Admin PIN: 1234)</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. BOTTOM 4-BUTTON NAVIGATION BAR */}
      <nav className="relative z-30 shrink-0 h-16 px-2 bg-gradient-to-b from-[#0F5B38] via-[#094028] to-[#052919] border-t-2 border-[#E7BA5A] grid grid-cols-4 gap-1.5 items-center shadow-[0_-8px_20px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={() => {
            onClose();
          }}
          className="h-11 rounded-xl bg-gradient-to-b from-[#177246] to-[#0A4528] border border-[#E7BA5A] text-white flex items-center justify-center gap-1 px-1.5 cursor-pointer active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-4 h-4 text-[#FFD60A] shrink-0" />
          <span className="text-[8.5px] font-black uppercase leading-tight text-left">
            Back to
            <br />
            Game
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('inbox');
          }}
          className={`h-11 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-all ${
            activeTab === 'inbox'
              ? 'bg-[#042415] border-[#FFD60A] text-[#FFD60A] shadow-[inset_0_0_12px_rgba(255,214,10,0.28)]'
              : 'bg-black/25 border-white/20 text-white/80 hover:text-white'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span className="text-[8.5px] font-black uppercase tracking-wider leading-none">
            Inbox
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('audiobooks');
          }}
          className={`h-11 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-all ${
            activeTab === 'audiobooks'
              ? 'bg-[#042415] border-[#FFD60A] text-[#FFD60A] shadow-[inset_0_0_12px_rgba(255,214,10,0.28)]'
              : 'bg-gradient-to-b from-[#177246] to-[#0A4528] border-[#E7BA5A]/80 text-white'
          }`}
        >
          <Headphones className="w-4 h-4" />
          <span className="text-[8px] font-black uppercase tracking-tight leading-none">
            Secret Tips
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAdminOpen(true);
          }}
          className="h-11 rounded-xl bg-gradient-to-b from-[#177246] to-[#0A4528] border border-[#E7BA5A] text-white flex items-center justify-center gap-1 px-1 cursor-pointer active:scale-95 transition-transform"
        >
          <UserCheck className="w-4 h-4 text-[#FFD60A] shrink-0" />
          <span className="text-[8px] font-black uppercase leading-tight text-left">
            Admin
            <br />
            <span className="text-[#F5D37F]">(PIN: 1234)</span>
          </span>
        </button>
      </nav>

      {/* Permanent Terms & Entertainment Policy Footer */}
      <div className="relative z-30 shrink-0 bg-[#042014] border-t border-[#E7BA5A]/30 py-1 px-3 flex items-center justify-center">
        <button
          type="button"
          onClick={() => {
            setShowTos(true);
          }}
          className="inline-flex items-center gap-1 text-[9.5px] font-semibold tracking-wide text-[#F5D37F]/90 hover:text-white underline underline-offset-2 cursor-pointer"
        >
          <ShieldCheck className="w-3 h-3 text-[#4ADE80] shrink-0" />
          <span>Terms &amp; Entertainment Policy</span>
        </button>
      </div>

      {/* VIDEOASK-STYLE VOICE OR VIDEO REPLY RECORDER MODAL */}
      {replyTarget && (
        <div
          className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3"
          onClick={() => {
            stopMediaStream();
            setReplyTarget(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[350px] rounded-3xl border-2 border-[#E7BA5A] bg-gradient-to-b from-[#3E1021] via-[#210A16] to-[#0E070B] p-4 space-y-3 shadow-[0_20px_60px_rgba(0,0,0,0.92)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#FFD60A] truncate">
                  Private Reply to {replyTarget.senderName}
                </h3>
                <p className="text-[10px] text-[#86EFAC] font-semibold">
                  ${replyTarget.amount} Paid • Your phone number stays hidden
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopMediaStream();
                  setReplyTarget(null);
                }}
                aria-label="Close reply recorder"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Toggle: Voice vs Selfie Video */}
            <div className="grid grid-cols-2 gap-1.5 bg-black/45 p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setRecording(false);
                  setRecordedReady(false);
                  setRecordSec(0);
                  setReplyMode('voice');
                }}
                className={`h-8 rounded-lg text-[10.5px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer ${
                  replyMode === 'voice'
                    ? 'bg-[#F5C56B] text-[#2B1402]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Voice Note</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecording(false);
                  setRecordedReady(false);
                  setRecordSec(0);
                  setReplyMode('video');
                }}
                className={`h-8 rounded-lg text-[10.5px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer ${
                  replyMode === 'video'
                    ? 'bg-[#F5C56B] text-[#2B1402]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Selfie Video</span>
              </button>
            </div>

            {/* Preview / Waveform Area */}
            {replyMode === 'video' ? (
              <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-black border border-[#E7BA5A]/50 flex items-center justify-center">
                <video
                  ref={previewVideoRef}
                  muted
                  playsInline
                  autoPlay
                  className="w-full h-full object-cover"
                />
                {cameraError && (
                  <div className="absolute inset-0 bg-[#1A0D16]/95 flex flex-col items-center justify-center p-4 text-center gap-2">
                    <Video className="w-8 h-8 text-[#F5C56B]" />
                    <p className="text-[11px] text-white/80 leading-snug">{cameraError}</p>
                  </div>
                )}
                {recording && (
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#DC2626] text-[10px] font-black text-white">
                    <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    REC {formatDuration(recordSec)}
                  </span>
                )}
              </div>
            ) : (
              <div className="rounded-2xl bg-black/50 border border-[#E7BA5A]/45 p-4 flex flex-col items-center justify-center gap-2.5">
                <div className="w-full h-10 flex items-center justify-center gap-1">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-1.5 rounded-full ${
                        recording
                          ? 'bg-[#00D632] shadow-[0_0_8px_#00D632]'
                          : recordedReady
                            ? 'bg-[#FFD60A]'
                            : 'bg-white/25'
                      }`}
                      style={{
                        height: recording
                          ? `${28 + ((i * 19) % 72)}%`
                          : recordedReady
                            ? `${32 + ((i * 13) % 58)}%`
                            : '24%',
                        animation: recording
                          ? `waveBarBounce ${0.38 + (i % 4) * 0.12}s ease-in-out ${i * 0.05}s infinite`
                          : 'none',
                      }}
                    />
                  ))}
                </div>
                <p className="text-xs font-mono font-bold text-[#FFE8B0] tabular-nums">
                  {recording
                    ? `Recording... ${formatDuration(recordSec)}`
                    : recordedReady
                      ? `Ready to send · ${formatDuration(Math.max(1, recordSec))}`
                      : 'Tap Record to capture your private voice reply'}
                </p>
              </div>
            )}

            <input
              type="text"
              maxLength={90}
              value={replyNoteDraft}
              onChange={(e) => setReplyNoteDraft(e.target.value)}
              placeholder={`Optional note for ${replyTarget.senderName}...`}
              className="w-full h-9 px-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#FFD60A]"
            />

            {/* Record / Stop / Send Controls */}
            <div className="flex items-center gap-2">
              {!recording ? (
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="flex-1 h-10 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] border border-white/25 text-white text-[11px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {replyMode === 'video' ? (
                    <Video className="w-3.5 h-3.5" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" />
                  )}
                  <span>{recordedReady ? 'Re-Record' : 'Start Recording'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="flex-1 h-10 rounded-xl bg-[#F5C56B] text-[#2B1402] text-[11px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSendRecordedReply}
                disabled={recording}
                className={`flex-1 h-10 rounded-xl bg-gradient-to-b from-[#4ADE80] via-[#00D632] to-[#047857] border border-[#FFF3B0]/80 text-[#052E16] text-[11px] font-black uppercase flex items-center justify-center gap-1.5 ${
                  recording ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-95'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send &amp; Lock ${replyTarget.amount}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIRECT CHAT DRAWER FOR VIP SPENDER */}
      {activeThread && (
        <div
          className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col justify-end"
          onClick={() => setActiveThreadId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[82%] rounded-t-[28px] border-t-2 border-x-2 border-[#E7BA5A] bg-gradient-to-b from-[#0E5637] via-[#0A3A25] to-[#062216] flex flex-col overflow-hidden shadow-[0_-18px_50px_rgba(0,0,0,0.85)]"
          >
            {/* Drawer Header */}
            <div className="shrink-0 p-3.5 border-b border-[#E7BA5A]/40 flex flex-col gap-2 bg-black/25">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0 w-10 h-10 rounded-full overflow-hidden border-2 border-[#FFD60A] bg-[#062417]">
                    <img
                      src={DEFAULT_VIP_AVATAR_URL}
                      alt={activeThread.name}
                      className="w-full h-full object-cover block"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-white truncate">{activeThread.name}</h3>
                    <p
                      className={`text-[10px] font-bold truncate tabular-nums transition-colors ${
                        earningsFlash ? 'text-[#4ADE80]' : 'text-[#F5D37F]'
                      }`}
                    >
                      ${activeThread.totalSpent} Total Spent • {activeThread.spinsPlayed} Spins •{' '}
                      {activeThread.jackpotsHit} Jackpot{activeThread.jackpotsHit === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveThreadId(null)}
                  aria-label="Close chat drawer"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {activeThread.isSimulated !== false && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-[#9E7822]/30 border border-[#F5D37F]/70 px-2.5 py-1">
                  <span className="text-[9px] font-black uppercase tracking-[0.12em] text-[#FFEFA8]">
                    DEMO SIMULATION PREVIEW
                  </span>
                  <span className="text-[9px] font-semibold text-[#FFF3D1]/85 truncate">
                    Live tips replace demo after signup
                  </span>
                </div>
              )}
            </div>

            {/* Jackpot History Strip */}
            <div className="shrink-0 px-3.5 py-2 bg-black/30 border-b border-white/10 space-y-1">
              <p className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider text-[#FFD60A]">
                <Trophy className="w-3 h-3" />
                <span>Jackpot History</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeThread.jackpotHistory.map((item, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md bg-[#FFD60A]/15 border border-[#FFD60A]/40 text-[9.5px] font-semibold text-[#FFF1B8]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-3.5 space-y-2">
              {activeThread.messages.map((msg) => {
                if (msg.kind === 'tip_pill') {
                  const isLegacyAccepted =
                    msg.tipAccepted === undefined && msg.text.includes('TIP RECEIVED');
                  const isAccepted = Boolean(msg.tipAccepted) || isLegacyAccepted;
                  const displayAmount =
                    typeof msg.tipAmount === 'number' && msg.tipAmount > 0
                      ? msg.tipAmount.toFixed(2)
                      : msg.text.replace(/[^0-9.]/g, '') || '0.00';

                  return (
                    <div key={msg.id} className="flex justify-center py-1">
                      {isAccepted ? (
                        <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#059669]/35 border-2 border-[#4ADE80]/85 text-[#86EFAC] text-[11px] font-black uppercase tracking-wider shadow-[0_0_16px_rgba(34,197,94,0.45)]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {msg.tipAccepted
                              ? msg.text
                              : `TIP ACCEPTED • +$${displayAmount}`}
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAcceptTip(activeThread.id, msg.id)}
                          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-[#F5C56B] via-[#00D632] to-[#F5C56B] border-2 border-[#FFF3B0] text-[#052E16] text-[11.5px] font-black uppercase tracking-wider shadow-[0_0_24px_rgba(0,214,50,0.9),0_4px_12px_rgba(0,0,0,0.45)] animate-pulse hover:scale-[1.03] active:scale-95 transition-transform cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>{`ACCEPT $${displayAmount} TIP`}</span>
                        </button>
                      )}
                    </div>
                  );
                }
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === 'creator' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-snug ${
                        msg.sender === 'creator'
                          ? 'bg-gradient-to-b from-[#F5C56B] to-[#C88A16] text-[#281302] font-semibold'
                          : 'bg-black/45 border border-white/15 text-white'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[9px] text-white/55 mt-0.5 px-1">{msg.timestamp}</span>
                  </div>
                );
              })}

              {/* Pulsing "[Name] is typing..." indicator */}
              {activeThreadTyping && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl bg-black/50 border border-[#F5D37F]/45 px-3 py-2 text-[11px] font-semibold text-[#FFF1B8] animate-pulse">
                    <span>{activeThread.name} is typing...</span>
                    <span className="inline-flex items-center gap-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-bounce [animation-delay:120ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-bounce [animation-delay:240ms]" />
                    </span>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Text Reply Box */}
            <form
              onSubmit={handleSendChatMessage}
              className="shrink-0 p-3 bg-black/40 border-t border-[#E7BA5A]/35 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder={`Reply privately to ${activeThread.name}...`}
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-black/60 border border-[#E7BA5A]/45 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#00D632]"
              />
              <button
                type="submit"
                className="h-10 px-3.5 rounded-xl bg-gradient-to-b from-[#4ADE80] via-[#00D632] to-[#047857] border border-[#FFF3B0]/70 text-[#052E16] text-xs font-black uppercase flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>

            <div className="shrink-0 px-3 pb-2.5 bg-black/40 flex items-center justify-center gap-1 text-[9px] text-white/55">
              <ShieldCheck className="w-3 h-3 text-[#4ADE80]" />
              <span>Private Creator Lounge • Phone number never shared</span>
            </div>
          </div>
        </div>
      )}

      {/* PIN-LOCKED ADMIN STUDIO (PIN: 1234) */}
      {adminOpen && (
        <AdminStudioModal
          initialTab={adminInitialTab}
          mediaSlots={mediaSlots}
          levelMusicSlots={levelMusicSlots}
          rewardVideos={rewardVideos}
          integrations={integrations}
          musicEnabled={musicEnabled}
          musicVolume={musicVolume}
          onToggleMusic={onToggleMusic}
          onChangeMusicVolume={onChangeMusicVolume}
          onUpdateSlot={onUpdateSlot}
          onUpdateLevelMusic={onUpdateLevelMusic}
          onUpdateRewardVideo={onUpdateRewardVideo}
          onUpdateIntegrations={onUpdateIntegrations}
          onClose={() => {
            setAdminOpen(false);
            setAdminInitialTab('reels');
          }}
        />
      )}

      <TermsOfServiceModal open={showTos} onClose={() => setShowTos(false)} />
    </div>
  );
};
