export const TOTAL_LEVELS = 20;
export const MAX_CUSTOM_CARD_LEVEL = 120;
export const GLOBAL_MUSIC_LEVEL_KEY = 0;

export const ASSET_KEY_CARD_BACK = 'asset:card-back';
export const ASSET_KEY_BG_LEVEL_1 = 'asset:bg-level-1';
export const ASSET_KEY_BG_HIGHER_LEVELS = 'asset:bg-higher-levels';
export const ASSET_KEY_VIP_CARD = 'asset:vip-card';
export const ASSET_KEY_CABINET_FRAME = 'asset:cabinet-frame';

export type CabinetSkinId = 'classic' | 'noir_gold' | 'royal_blue' | 'candy_cane';

export interface CabinetSkinDef {
  id: CabinetSkinId;
  name: string;
  tagline: string;
  swatchClass: string;
  badgeText?: string;
}

export const CABINET_SKINS: CabinetSkinDef[] = [
  {
    id: 'classic',
    name: 'Classic Gold & Emerald',
    tagline: 'Signature Vegas marquee',
    swatchClass: 'from-[#F5C56B] via-[#0E6A42] to-[#B47E2A]',
    badgeText: 'Default',
  },
  {
    id: 'noir_gold',
    name: 'Jet Black & Champagne Gold',
    tagline: 'Ultra-VIP dark velvet chrome',
    swatchClass: 'from-[#18181B] via-[#D4AF37] to-[#09090B]',
    badgeText: 'VIP',
  },
  {
    id: 'royal_blue',
    name: 'Royal Blue & Gold',
    tagline: 'High-roller sapphire floor',
    swatchClass: 'from-[#1D4ED8] via-[#F5C56B] to-[#0B1F52]',
  },
  {
    id: 'candy_cane',
    name: 'Holiday Candy Cane',
    tagline: 'Festive red, white & gold trim',
    swatchClass: 'from-[#DC2626] via-[#FFFFFF] to-[#DC2626]',
    badgeText: 'Limited',
  },
];

export type TipProvider = 'cashapp' | 'venmo' | 'paypal';

export type LandmarkId =
  | 'coffee-shop'
  | 'luxury-car'
  | 'nail-salon'
  | 'shopping-mall'
  | 'rooftop-lounge'
  | 'sunset-walk'
  | 'her-bedroom';

export interface LevelPoseSlot {
  slotIndex: number;
  label: string;
  outfitTitle: string;
  defaultImageSrc: string;
  defaultPhrase: string;
}

export interface LevelStoryDef {
  level: number;
  landmarkId: LandmarkId;
  title: string;
  shortTitle: string;
  subtitle: string;
  durationSec: number;
  gridLayout: '2x2';
  isGrandFinale?: boolean;
  poses: LevelPoseSlot[];
}

export interface StoredMediaSlot {
  key: string; // `${level}:${slotIndex}` or `asset:*`
  photoSource: 'default' | 'uploaded' | 'url';
  photoFileName: string;
  photoObjectUrl: string | null;
  voiceSource: 'default' | 'uploaded' | 'recorded';
  voiceFileName: string;
  voiceDurationSec: number;
  voiceObjectUrl: string | null;
}

export const SLOT_LEVEL_IDS: number[] = Array.from({ length: TOTAL_LEVELS }, (_, idx) => idx + 1);
export type SlotLevelId = number;

export type LevelThumbBlurMap = Record<number, boolean>;

export function makeLevelThumbKey(level: SlotLevelId): string {
  return `asset:level-thumb-${level}`;
}

export interface CreatorIntegrations {
  taggboxEmbedInput: string;
  cashAppInput: string;
  venmoInput: string;
  paypalInput: string;
  level3PhoneInput: string;
  bossLadyPaypalUrl: string;
  bossPrincessPaypalUrl: string;
  queenExecutivePaypalUrl: string;
  bgMusicUrl: string;
  cabinetSkin: CabinetSkinId;
  winFrequencyOneIn: number; // 2..12 (1 in N spins wins)
  nearMissRate: number; // 0..80 (% of non-winning spins that tease 2 matching reels)
  levelThumbBlur: LevelThumbBlurMap;
  talkPrice: number; // default $9.99
  chatPrice: number; // default $5.99
  defaultUnlockPrice: number; // default $9.99
  minTipAmount: number; // default $5
  tipRatePresets: string; // comma-separated quick tip amounts
}

export const DEFAULT_LEVEL3_PHONE = '+1 (516) 453-8305';

export const DEFAULT_SOUNDTRACK_TITLE = 'KING JUDAH GAMEZ — Official Soundtrack';

export type RewardVideoMilestone = number;

export const REWARD_VIDEO_MILESTONES: Array<{
  milestone: RewardVideoMilestone;
  slotLabel: string;
  nextStopLabel: string;
}> = SLOT_LEVEL_IDS.map((lvl) => ({
  milestone: lvl,
  slotLabel:
    lvl === 1
      ? 'Level 1 Demo / Direct-to-Camera MP4 Video'
      : lvl === TOTAL_LEVELS
        ? `Level ${lvl} Grand Finale MP4 Video`
        : `Level ${lvl} Direct-to-Camera MP4 Video`,
  nextStopLabel: lvl < TOTAL_LEVELS ? `Advance to Level ${lvl + 1}` : 'Complete All 20 Levels',
}));

export interface RewardVideoSlot {
  milestone: RewardVideoMilestone;
  label: string;
  source: 'default' | 'uploaded';
  fileName: string;
  durationSec: number;
  objectUrl: string | null;
}

export interface LevelMusicSlot {
  level: number;
  mode: 'default' | 'removed' | 'custom';
  trackTitle: string;
  customFileName: string | null;
  customObjectUrl: string | null;
  durationSec: number | null;
}

const IMG_COFFEE_1 = '/src/assets/images/level3_coffee_run_pose1_1796690179721.jpg';
const IMG_COFFEE_2 = '/src/assets/images/level3_coffee_run_pose2_1796690180079.jpg';
const IMG_CAR_1 = '/src/assets/images/level2_car_driving_pose1_1796690178575.jpg';
const IMG_CAR_2 = '/src/assets/images/level2_car_driving_pose2_1796690178741.jpg';
const IMG_SALON_1 = '/src/assets/images/level3_nail_salon_pose1_1796690486660.jpg';
const IMG_MIRROR_1 = '/src/assets/images/pose_1_mirror_outfit_1_1796689019835.jpg';
const IMG_MALL_1 = '/src/assets/images/level4_shopping_mall_pose1_1796690486660.jpg';
const IMG_XMAS_1 = '/src/assets/images/christmas_couture_pose1_1796690180628.jpg';
const IMG_ROOFTOP_1 = '/src/assets/images/level5_rooftop_lounge_pose1_1796690487658.jpg';
const IMG_MIRROR_2 = '/src/assets/images/pose_2_mirror_outfit_2_1796689020941.jpg';
const IMG_SUNSET_1 = '/src/assets/images/level6_sunset_walk_pose1_1796690487879.jpg';
const IMG_XMAS_2 = '/src/assets/images/christmas_couture_pose2_1796690180191.jpg';
const IMG_BEDROOM_1 = '/src/assets/images/level7_bedroom_housecoat_pose1_1796690487678.jpg';
const IMG_BEDROOM_2 = '/src/assets/images/level7_bedroom_housecoat_pose2_1796690488926.jpg';

export const LEVEL_DEFINITIONS: LevelStoryDef[] = [
  {
    level: 1,
    landmarkId: 'coffee-shop',
    title: 'Morning Glamour',
    shortTitle: 'Morning Glamour',
    subtitle: 'Silk camisole & morning glow',
    durationSec: 4.0,
    gridLayout: '2x2',
    poses: [
      {
        slotIndex: 0,
        label: 'Pose 1',
        outfitTitle: 'Silk Cami & Duster Robe',
        defaultImageSrc: IMG_COFFEE_1,
        defaultPhrase: 'Morning sunlight through the window in my silk cami.',
      },
      {
        slotIndex: 1,
        label: 'Pose 2',
        outfitTitle: 'Satin Lounge Slip',
        defaultImageSrc: IMG_COFFEE_2,
        defaultPhrase: 'Sipping coffee in soft satin loungewear.',
      },
    ],
  },
  {
    level: 2,
    landmarkId: 'luxury-car',
    title: 'City Drive Glamour',
    shortTitle: 'City Drive',
    subtitle: 'Silk slip dress & sheer wrap',
    durationSec: 3.7,
    gridLayout: '2x2',
    poses: [
      {
        slotIndex: 0,
        label: 'Pose 1',
        outfitTitle: 'Satin Halter & Silk Wrap',
        defaultImageSrc: IMG_CAR_1,
        defaultPhrase: 'City lights reflecting on smooth silk.',
      },
      {
        slotIndex: 1,
        label: 'Pose 2',
        outfitTitle: 'Silk Midi Slip Dress',
        defaultImageSrc: IMG_CAR_2,
        defaultPhrase: 'Flowing silk lines for a sunset cruise.',
      },
    ],
  },
  {
    level: 3,
    landmarkId: 'nail-salon',
    title: 'Vanity & Silk Lounge',
    shortTitle: 'Vanity Lounge',
    subtitle: 'Luxury silk robe & fresh glam',
    durationSec: 3.4,
    gridLayout: '2x2',
    poses: [
      {
        slotIndex: 0,
        label: 'Pose 1',
        outfitTitle: 'Sheer Organza & Satin Slip',
        defaultImageSrc: IMG_SALON_1,
        defaultPhrase: 'Glamour check at the lighted vanity.',
      },
      {
        slotIndex: 1,
        label: 'Pose 2',
        outfitTitle: 'Plush Silk Kimono',
        defaultImageSrc: IMG_MIRROR_1,
        defaultPhrase: 'Relaxing in pure silk between glam sessions.',
      },
    ],
  },
  {
    level: 4,
    landmarkId: 'shopping-mall',
    title: 'Boutique Loungewear',
    shortTitle: 'Boutique Lounge',
    subtitle: 'Flowing satin & evening gowns',
    durationSec: 3.1,
    gridLayout: '2x2',
    poses: [
      {
        slotIndex: 0,
        label: 'Pose 1',
        outfitTitle: 'Satin Wrap Gown',
        defaultImageSrc: IMG_MALL_1,
        defaultPhrase: 'Boutique shopping in flowing satin.',
      },
      {
        slotIndex: 1,
        label: 'Pose 2',
        outfitTitle: 'Velvet Evening Slip',
        defaultImageSrc: IMG_XMAS_1,
        defaultPhrase: 'Rich velvet and golden hour glow.',
      },
    ],
  },
  {
    level: 5,
    landmarkId: 'rooftop-lounge',
    title: 'Rooftop Silk & Satin',
    shortTitle: 'Rooftop Silk',
    subtitle: 'Champagne satin evening slip',
    durationSec: 2.9,
    gridLayout: '2x2',
    poses: [
      {
        slotIndex: 0,
        label: 'Pose 1',
        outfitTitle: 'Champagne Satin Cami Gown',
        defaultImageSrc: IMG_ROOFTOP_1,
        defaultPhrase: 'Rooftop breeze on flowing silk.',
      },
      {
        slotIndex: 1,
        label: 'Pose 2',
        outfitTitle: 'Emerald Silk Backless Slip',
        defaultImageSrc: IMG_MIRROR_2,
        defaultPhrase: 'Stunning silhouette glowing under the lounge lanterns.',
      },
    ],
  },
  {
    level: 6,
    landmarkId: 'sunset-walk',
    title: 'Golden Hour Loungewear',
    shortTitle: 'Golden Lounge',
    subtitle: 'Soft cashmere & silk loungewear',
    durationSec: 2.7,
    gridLayout: '2x2',
    poses: [
      {
        slotIndex: 0,
        label: 'Pose 1',
        outfitTitle: 'Cashmere Knit & Silk Slip',
        defaultImageSrc: IMG_SUNSET_1,
        defaultPhrase: 'Evening stroll wrapped in luxurious silk fabrics.',
      },
      {
        slotIndex: 1,
        label: 'Pose 2',
        outfitTitle: 'Flowing Satin Lounge Robe',
        defaultImageSrc: IMG_XMAS_2,
        defaultPhrase: 'Cozy evening glow before winding down in satin.',
      },
    ],
  },
  {
    level: 7,
    landmarkId: 'her-bedroom',
    title: 'Her Apartment Kitchen',
    shortTitle: 'Apartment Kitchen',
    subtitle: 'Grand Finale · Cooking in her housecoat',
    durationSec: 2.5,
    gridLayout: '2x2',
    isGrandFinale: true,
    poses: [
      {
        slotIndex: 0,
        label: 'Pose 1',
        outfitTitle: 'Silk Housecoat & Kitchen Cooking',
        defaultImageSrc: IMG_BEDROOM_1,
        defaultPhrase: 'Cooking breakfast in my favorite silk housecoat — fresh coffee is ready.',
      },
      {
        slotIndex: 1,
        label: 'Pose 2',
        outfitTitle: 'Velvet Housecoat & Midnight Cooking',
        defaultImageSrc: IMG_BEDROOM_2,
        defaultPhrase: 'Just making a late-night bite in my comfortable housecoat.',
      },
    ],
  },
  {
    level: 8,
    landmarkId: 'coffee-shop',
    title: 'Coffee Date Story',
    shortTitle: 'Coffee Date',
    subtitle: 'Level 8 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Everyday Chic', defaultImageSrc: IMG_COFFEE_1, defaultPhrase: 'Level 8 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Cafe Glam', defaultImageSrc: IMG_COFFEE_2, defaultPhrase: 'Level 8 preview.' },
    ],
  },
  {
    level: 9,
    landmarkId: 'luxury-car',
    title: 'Afternoon Drive',
    shortTitle: 'Afternoon Drive',
    subtitle: 'Level 9 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Sunroof Glam', defaultImageSrc: IMG_CAR_1, defaultPhrase: 'Level 9 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Cruise Look', defaultImageSrc: IMG_CAR_2, defaultPhrase: 'Level 9 preview.' },
    ],
  },
  {
    level: 10,
    landmarkId: 'nail-salon',
    title: 'Self-Care Lounge',
    shortTitle: 'Self-Care',
    subtitle: 'Level 10 milestone — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Fresh Glam', defaultImageSrc: IMG_SALON_1, defaultPhrase: 'Level 10 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Mirror Glow', defaultImageSrc: IMG_MIRROR_1, defaultPhrase: 'Level 10 preview.' },
    ],
  },
  {
    level: 11,
    landmarkId: 'shopping-mall',
    title: 'Boutique Try-On',
    shortTitle: 'Boutique',
    subtitle: 'Level 11 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Silk Wrap', defaultImageSrc: IMG_MALL_1, defaultPhrase: 'Level 11 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Couture Look', defaultImageSrc: IMG_XMAS_1, defaultPhrase: 'Level 11 preview.' },
    ],
  },
  {
    level: 12,
    landmarkId: 'rooftop-lounge',
    title: 'Skyline Sunset',
    shortTitle: 'Skyline',
    subtitle: 'Level 12 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Champagne Satin', defaultImageSrc: IMG_ROOFTOP_1, defaultPhrase: 'Level 12 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Evening Glow', defaultImageSrc: IMG_MIRROR_2, defaultPhrase: 'Level 12 preview.' },
    ],
  },
  {
    level: 13,
    landmarkId: 'sunset-walk',
    title: 'Golden Walk',
    shortTitle: 'Golden Walk',
    subtitle: 'Level 13 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Cashmere Knit', defaultImageSrc: IMG_SUNSET_1, defaultPhrase: 'Level 13 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Satin Robe', defaultImageSrc: IMG_XMAS_2, defaultPhrase: 'Level 13 preview.' },
    ],
  },
  {
    level: 14,
    landmarkId: 'coffee-shop',
    title: 'Private Morning',
    shortTitle: 'Morning VIP',
    subtitle: 'Level 14 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Silk Cami', defaultImageSrc: IMG_COFFEE_1, defaultPhrase: 'Level 14 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Cozy Satin', defaultImageSrc: IMG_COFFEE_2, defaultPhrase: 'Level 14 preview.' },
    ],
  },
  {
    level: 15,
    landmarkId: 'luxury-car',
    title: 'VIP Night Drive',
    shortTitle: 'Night Drive',
    subtitle: 'Level 15 milestone — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'City Lights', defaultImageSrc: IMG_CAR_1, defaultPhrase: 'Level 15 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Velvet Evening', defaultImageSrc: IMG_CAR_2, defaultPhrase: 'Level 15 preview.' },
    ],
  },
  {
    level: 16,
    landmarkId: 'nail-salon',
    title: 'Candlelight Vanity',
    shortTitle: 'Vanity VIP',
    subtitle: 'Level 16 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Soft Silk', defaultImageSrc: IMG_SALON_1, defaultPhrase: 'Level 16 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Lounge Robe', defaultImageSrc: IMG_MIRROR_1, defaultPhrase: 'Level 16 preview.' },
    ],
  },
  {
    level: 17,
    landmarkId: 'rooftop-lounge',
    title: 'Penthouse Tease',
    shortTitle: 'Penthouse',
    subtitle: 'Level 17 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Evening Satin', defaultImageSrc: IMG_ROOFTOP_1, defaultPhrase: 'Level 17 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Emerald Slip', defaultImageSrc: IMG_MIRROR_2, defaultPhrase: 'Level 17 preview.' },
    ],
  },
  {
    level: 18,
    landmarkId: 'sunset-walk',
    title: 'Midnight Loungewear',
    shortTitle: 'Midnight Lounge',
    subtitle: 'Level 18 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Plush Lounge', defaultImageSrc: IMG_SUNSET_1, defaultPhrase: 'Level 18 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Satin Wrap', defaultImageSrc: IMG_XMAS_2, defaultPhrase: 'Level 18 preview.' },
    ],
  },
  {
    level: 19,
    landmarkId: 'her-bedroom',
    title: 'Late-Night Kitchen',
    shortTitle: 'Kitchen VIP',
    subtitle: 'Level 19 placeholder — upload custom media backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Housecoat Look', defaultImageSrc: IMG_BEDROOM_1, defaultPhrase: 'Level 19 preview.' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Cozy Evening', defaultImageSrc: IMG_BEDROOM_2, defaultPhrase: 'Level 19 preview.' },
    ],
  },
  {
    level: 20,
    landmarkId: 'her-bedroom',
    title: 'Level 20 Grand Finale',
    shortTitle: 'Grand Finale',
    subtitle: 'Final Stage — upload your exclusive finale MP4 backstage',
    durationSec: 2.5,
    gridLayout: '2x2',
    isGrandFinale: true,
    poses: [
      { slotIndex: 0, label: 'Pose 1', outfitTitle: 'Finale Silk Robe', defaultImageSrc: IMG_BEDROOM_1, defaultPhrase: 'Level 20 Grand Finale!' },
      { slotIndex: 1, label: 'Pose 2', outfitTitle: 'Finale Evening Glow', defaultImageSrc: IMG_BEDROOM_2, defaultPhrase: 'Level 20 Grand Finale!' },
    ],
  },
];

export function getLevelDef(level: number): LevelStoryDef {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  return LEVEL_DEFINITIONS[clamped - 1];
}

export function makeSlotKey(level: number, slotIndex: number): string {
  return `${level}:${slotIndex}`;
}

export function createDefaultMediaMap(): Record<string, StoredMediaSlot> {
  const map: Record<string, StoredMediaSlot> = {};
  for (const lvl of LEVEL_DEFINITIONS) {
    for (const pose of lvl.poses) {
      const key = makeSlotKey(lvl.level, pose.slotIndex);
      map[key] = {
        key,
        photoSource: 'default',
        photoFileName: 'Default portrait',
        photoObjectUrl: null,
        voiceSource: 'default',
        voiceFileName: 'Built-in voice clip',
        voiceDurationSec: 2.0,
        voiceObjectUrl: null,
      };
    }
  }
  return map;
}

const DB_NAME = 'modesty_match_creator_db_v3';
const DB_VERSION = 4;
const STORE_MEDIA = 'level_media';
const STORE_LEVEL_MUSIC = 'level_music';
const STORE_REWARD_VIDEOS = 'reward_videos';
const STORE_SECRET_TIPS = 'secret_tips_audio';
const INTEGRATIONS_KEY = 'modesty_match_integrations_v1';
const CUSTOM_MUSIC_UNLOCKED_KEY = 'modesty_match_custom_music_unlocked_v1';
const SECRET_TIPS_META_KEY = 'modesty_match_secret_tips_meta_v1';

interface PersistedMediaRecord {
  key: string;
  photoBlob?: Blob;
  photoUrl?: string;
  photoFileName?: string;
  voiceBlob?: Blob;
  voiceSource?: 'uploaded' | 'recorded';
  voiceFileName?: string;
  voiceDurationSec?: number;
}

interface PersistedLevelMusicRecord {
  level: number;
  mode: 'default' | 'removed' | 'custom';
  musicBlob?: Blob;
  customFileName?: string;
  durationSec?: number;
}

interface PersistedRewardVideoRecord {
  milestone: RewardVideoMilestone;
  videoBlob?: Blob;
  fileName?: string;
  durationSec?: number;
}

const memoryFallback = new Map<string, PersistedMediaRecord>();
const musicMemoryFallback = new Map<number, PersistedLevelMusicRecord>();
const rewardVideoMemoryFallback = new Map<RewardVideoMilestone, PersistedRewardVideoRecord>();

function openCreatorDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_MEDIA)) {
          db.createObjectStore(STORE_MEDIA, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_LEVEL_MUSIC)) {
          db.createObjectStore(STORE_LEVEL_MUSIC, { keyPath: 'level' });
        }
        if (!db.objectStoreNames.contains(STORE_REWARD_VIDEOS)) {
          db.createObjectStore(STORE_REWARD_VIDEOS, { keyPath: 'milestone' });
        }
        if (!db.objectStoreNames.contains(STORE_SECRET_TIPS)) {
          db.createObjectStore(STORE_SECRET_TIPS, { keyPath: 'chapterId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function recordToSlot(key: string, rec?: PersistedMediaRecord): StoredMediaSlot {
  let photoSource: StoredMediaSlot['photoSource'] = 'default';
  let photoFileName = 'Default portrait';
  let photoObjectUrl: string | null = null;

  if (rec?.photoBlob) {
    photoSource = 'uploaded';
    photoFileName = rec.photoFileName || 'Custom photo';
    photoObjectUrl = URL.createObjectURL(rec.photoBlob);
  } else if (rec?.photoUrl) {
    photoSource = 'url';
    photoFileName = rec.photoFileName || rec.photoUrl;
    photoObjectUrl = rec.photoUrl;
  }

  return {
    key,
    photoSource,
    photoFileName,
    photoObjectUrl,
    voiceSource: rec?.voiceBlob ? rec.voiceSource || 'uploaded' : 'default',
    voiceFileName: rec?.voiceBlob ? rec.voiceFileName || 'Custom voice clip' : 'Built-in voice clip',
    voiceDurationSec: rec?.voiceBlob ? rec.voiceDurationSec || 2.0 : 2.0,
    voiceObjectUrl: rec?.voiceBlob ? URL.createObjectURL(rec.voiceBlob) : null,
  };
}

export async function loadAllCreatorMedia(): Promise<Record<string, StoredMediaSlot>> {
  const map = createDefaultMediaMap();
  const db = await openCreatorDb();

  if (!db) {
    for (const [key, rec] of memoryFallback.entries()) {
      map[key] = recordToSlot(key, rec);
    }
    return map;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const req = tx.objectStore(STORE_MEDIA).getAll();
      req.onsuccess = () => {
        const records = (req.result as PersistedMediaRecord[] | undefined) ?? [];
        for (const rec of records) {
          if (rec?.key) {
            map[rec.key] = recordToSlot(rec.key, rec);
          }
        }
        resolve();
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });

  db.close();
  return map;
}

async function readRecord(key: string): Promise<PersistedMediaRecord> {
  const mem = memoryFallback.get(key);
  const db = await openCreatorDb();
  if (!db) return mem ? { ...mem } : { key };

  const rec = await new Promise<PersistedMediaRecord>((resolve) => {
    try {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const req = tx.objectStore(STORE_MEDIA).get(key);
      req.onsuccess = () => resolve((req.result as PersistedMediaRecord | undefined) ?? { key });
      req.onerror = () => resolve(mem ? { ...mem } : { key });
    } catch {
      resolve(mem ? { ...mem } : { key });
    }
  });
  db.close();
  return rec;
}

async function writeRecord(rec: PersistedMediaRecord): Promise<void> {
  memoryFallback.set(rec.key, rec);
  const db = await openCreatorDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).put(rec);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  db.close();
}

export async function saveAssetPhotoFile(
  key: string,
  file: Blob,
  fileName: string
): Promise<StoredMediaSlot> {
  const existing = await readRecord(key);
  const updated: PersistedMediaRecord = {
    ...existing,
    key,
    photoBlob: file,
    photoUrl: undefined,
    photoFileName: fileName,
  };
  await writeRecord(updated);
  return recordToSlot(key, updated);
}

export async function saveAssetPhotoUrl(
  key: string,
  rawUrl: string,
  label?: string
): Promise<StoredMediaSlot> {
  const normalized = normalizeCheckoutUrl(rawUrl);
  if (!normalized) {
    throw new Error('Image URL must start with https://');
  }
  const existing = await readRecord(key);
  const updated: PersistedMediaRecord = {
    ...existing,
    key,
    photoBlob: undefined,
    photoUrl: normalized,
    photoFileName: label || normalized,
  };
  await writeRecord(updated);
  return recordToSlot(key, updated);
}

export async function clearAssetPhoto(key: string): Promise<StoredMediaSlot> {
  const existing = await readRecord(key);
  const updated: PersistedMediaRecord = {
    ...existing,
    key,
    photoBlob: undefined,
    photoUrl: undefined,
    photoFileName: undefined,
  };
  await writeRecord(updated);
  return recordToSlot(key, updated);
}

export async function saveSlotPhoto(
  level: number,
  slotIndex: number,
  file: Blob,
  fileName: string
): Promise<StoredMediaSlot> {
  return saveAssetPhotoFile(makeSlotKey(level, slotIndex), file, fileName);
}

export async function clearSlotPhoto(
  level: number,
  slotIndex: number
): Promise<StoredMediaSlot> {
  return clearAssetPhoto(makeSlotKey(level, slotIndex));
}

export async function saveSlotVoice(
  level: number,
  slotIndex: number,
  blob: Blob,
  source: 'uploaded' | 'recorded',
  fileName: string,
  durationSec: number
): Promise<StoredMediaSlot> {
  const key = makeSlotKey(level, slotIndex);
  const existing = await readRecord(key);
  const updated: PersistedMediaRecord = {
    ...existing,
    key,
    voiceBlob: blob,
    voiceSource: source,
    voiceFileName: fileName,
    voiceDurationSec: durationSec,
  };
  await writeRecord(updated);
  return recordToSlot(key, updated);
}

export async function clearSlotVoice(
  level: number,
  slotIndex: number
): Promise<StoredMediaSlot> {
  const key = makeSlotKey(level, slotIndex);
  const existing = await readRecord(key);
  const updated: PersistedMediaRecord = {
    ...existing,
    key,
    voiceBlob: undefined,
    voiceSource: undefined,
    voiceFileName: undefined,
    voiceDurationSec: undefined,
  };
  await writeRecord(updated);
  return recordToSlot(key, updated);
}

export async function measureAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    const cleanup = () => URL.revokeObjectURL(url);
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 2.0;
      cleanup();
      resolve(Math.max(0.2, Math.round(dur * 10) / 10));
    };
    audio.onerror = () => {
      cleanup();
      resolve(2.0);
    };
    audio.src = url;
  });
}

export function createDefaultLevelMusicMap(): Record<number, LevelMusicSlot> {
  const map: Record<number, LevelMusicSlot> = {};
  for (const lvl of LEVEL_DEFINITIONS) {
    map[lvl.level] = {
      level: lvl.level,
      mode: 'default',
      trackTitle: DEFAULT_SOUNDTRACK_TITLE,
      customFileName: null,
      customObjectUrl: null,
      durationSec: null,
    };
  }
  return map;
}

function recordToLevelMusicSlot(
  level: number,
  rec?: PersistedLevelMusicRecord
): LevelMusicSlot {
  if (!rec || rec.mode === 'default') {
    return {
      level,
      mode: 'default',
      trackTitle: DEFAULT_SOUNDTRACK_TITLE,
      customFileName: null,
      customObjectUrl: null,
      durationSec: null,
    };
  }
  if (rec.mode === 'removed') {
    return {
      level,
      mode: 'removed',
      trackTitle: 'Default Soundtrack Removed',
      customFileName: null,
      customObjectUrl: null,
      durationSec: null,
    };
  }
  if (rec.musicBlob) {
    return {
      level,
      mode: 'custom',
      trackTitle: rec.customFileName || `Custom Song · Level ${level}`,
      customFileName: rec.customFileName || `Custom Song · Level ${level}`,
      customObjectUrl: URL.createObjectURL(rec.musicBlob),
      durationSec: rec.durationSec ?? null,
    };
  }
  return {
    level,
    mode: 'default',
    trackTitle: DEFAULT_SOUNDTRACK_TITLE,
    customFileName: null,
    customObjectUrl: null,
    durationSec: null,
  };
}

async function writeLevelMusicRecord(rec: PersistedLevelMusicRecord): Promise<void> {
  musicMemoryFallback.set(rec.level, rec);
  const db = await openCreatorDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_LEVEL_MUSIC, 'readwrite');
      tx.objectStore(STORE_LEVEL_MUSIC).put(rec);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  db.close();
}

export async function loadAllLevelMusic(): Promise<Record<number, LevelMusicSlot>> {
  const map = createDefaultLevelMusicMap();
  const db = await openCreatorDb();

  if (!db) {
    for (const [level, rec] of musicMemoryFallback.entries()) {
      map[level] = recordToLevelMusicSlot(level, rec);
    }
    return map;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_LEVEL_MUSIC, 'readonly');
      const req = tx.objectStore(STORE_LEVEL_MUSIC).getAll();
      req.onsuccess = () => {
        const records = (req.result as PersistedLevelMusicRecord[] | undefined) ?? [];
        for (const rec of records) {
          if (typeof rec?.level === 'number') {
            map[rec.level] = recordToLevelMusicSlot(rec.level, rec);
          }
        }
        resolve();
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });

  db.close();
  return map;
}

export async function saveLevelCustomMusic(
  level: number,
  file: Blob,
  fileName: string,
  durationSec: number
): Promise<LevelMusicSlot> {
  const rec: PersistedLevelMusicRecord = {
    level,
    mode: 'custom',
    musicBlob: file,
    customFileName: fileName,
    durationSec,
  };
  await writeLevelMusicRecord(rec);
  return recordToLevelMusicSlot(level, rec);
}

export async function setLevelMusicRemoved(level: number): Promise<LevelMusicSlot> {
  const rec: PersistedLevelMusicRecord = {
    level,
    mode: 'removed',
  };
  await writeLevelMusicRecord(rec);
  return recordToLevelMusicSlot(level, rec);
}

export async function restoreLevelDefaultMusic(level: number): Promise<LevelMusicSlot> {
  const rec: PersistedLevelMusicRecord = {
    level,
    mode: 'default',
  };
  await writeLevelMusicRecord(rec);
  return recordToLevelMusicSlot(level, rec);
}

export function loadCustomMusicUnlocked(): boolean {
  try {
    return localStorage.getItem(CUSTOM_MUSIC_UNLOCKED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveCustomMusicUnlocked(unlocked: boolean): void {
  try {
    localStorage.setItem(CUSTOM_MUSIC_UNLOCKED_KEY, unlocked ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

export async function measureVideoDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const cleanup = () => {
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
    };
    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) ? video.duration : 10.0;
      cleanup();
      resolve(Math.max(0.5, Math.round(dur * 10) / 10));
    };
    video.onerror = () => {
      cleanup();
      resolve(10.0);
    };
    video.src = url;
  });
}

export function createDefaultRewardVideoMap(): Record<RewardVideoMilestone, RewardVideoSlot> {
  const map: Record<RewardVideoMilestone, RewardVideoSlot> = {};
  for (const item of REWARD_VIDEO_MILESTONES) {
    map[item.milestone] = {
      milestone: item.milestone,
      label: item.slotLabel,
      source: 'default',
      fileName: `No Level ${item.milestone} MP4 uploaded yet`,
      durationSec: 60.0,
      objectUrl: null,
    };
  }
  return map;
}

function recordToRewardVideoSlot(
  milestone: RewardVideoMilestone,
  rec?: PersistedRewardVideoRecord
): RewardVideoSlot {
  const meta = REWARD_VIDEO_MILESTONES.find((m) => m.milestone === milestone);
  const label = meta?.slotLabel || `After Level ${milestone} Reward Video (10s)`;
  if (rec?.videoBlob) {
    return {
      milestone,
      label,
      source: 'uploaded',
      fileName: rec.fileName || `Level_${milestone}_Reward.mp4`,
      durationSec: rec.durationSec ?? 10.0,
      objectUrl: URL.createObjectURL(rec.videoBlob),
    };
  }
  return {
    milestone,
    label,
    source: 'default',
    fileName: `No Level ${milestone} MP4 uploaded yet`,
    durationSec: 60.0,
    objectUrl: null,
  };
}

async function writeRewardVideoRecord(rec: PersistedRewardVideoRecord): Promise<void> {
  rewardVideoMemoryFallback.set(rec.milestone, rec);
  const db = await openCreatorDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_REWARD_VIDEOS, 'readwrite');
      tx.objectStore(STORE_REWARD_VIDEOS).put(rec);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  db.close();
}

async function deleteRewardVideoRecord(milestone: RewardVideoMilestone): Promise<void> {
  rewardVideoMemoryFallback.delete(milestone);
  const db = await openCreatorDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_REWARD_VIDEOS, 'readwrite');
      tx.objectStore(STORE_REWARD_VIDEOS).delete(milestone);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
  db.close();
}

export async function loadAllRewardVideos(): Promise<Record<RewardVideoMilestone, RewardVideoSlot>> {
  const map = createDefaultRewardVideoMap();
  const db = await openCreatorDb();

  if (!db) {
    for (const item of REWARD_VIDEO_MILESTONES) {
      const rec = rewardVideoMemoryFallback.get(item.milestone);
      if (rec) map[item.milestone] = recordToRewardVideoSlot(item.milestone, rec);
    }
    return map;
  }

  await Promise.all(
    REWARD_VIDEO_MILESTONES.map(
      (item) =>
        new Promise<void>((resolve) => {
          try {
            const tx = db.transaction(STORE_REWARD_VIDEOS, 'readonly');
            const req = tx.objectStore(STORE_REWARD_VIDEOS).get(item.milestone);
            req.onsuccess = () => {
              const rec = req.result as PersistedRewardVideoRecord | undefined;
              if (rec) {
                map[item.milestone] = recordToRewardVideoSlot(item.milestone, rec);
              }
              resolve();
            };
            req.onerror = () => resolve();
          } catch {
            resolve();
          }
        })
    )
  );

  db.close();
  return map;
}

export async function saveRewardVideo(
  milestone: RewardVideoMilestone,
  file: Blob,
  fileName: string,
  durationSec: number
): Promise<RewardVideoSlot> {
  const rec: PersistedRewardVideoRecord = {
    milestone,
    videoBlob: file,
    fileName,
    durationSec,
  };
  await writeRewardVideoRecord(rec);
  return recordToRewardVideoSlot(milestone, rec);
}

export async function clearRewardVideo(
  milestone: RewardVideoMilestone
): Promise<RewardVideoSlot> {
  await deleteRewardVideoRecord(milestone);
  return recordToRewardVideoSlot(milestone);
}

function buildDefaultBlurMap(): LevelThumbBlurMap {
  const map: LevelThumbBlurMap = {};
  for (const lvl of SLOT_LEVEL_IDS) {
    map[lvl] = lvl >= 3;
  }
  return map;
}

export const DEFAULT_INTEGRATIONS: CreatorIntegrations = {
  taggboxEmbedInput: '',
  cashAppInput: '',
  venmoInput: '',
  paypalInput: '',
  level3PhoneInput: '+1 (516) 453-8305',
  bossLadyPaypalUrl: '',
  bossPrincessPaypalUrl: '',
  queenExecutivePaypalUrl: '',
  bgMusicUrl: '',
  cabinetSkin: 'classic',
  winFrequencyOneIn: 3,
  nearMissRate: 35,
  levelThumbBlur: buildDefaultBlurMap(),
  talkPrice: 9.99,
  chatPrice: 5.99,
  defaultUnlockPrice: 9.99,
  minTipAmount: 5,
  tipRatePresets: '5, 10, 25, 50, 100',
};

function isValidCabinetSkin(val: unknown): val is CabinetSkinId {
  return val === 'classic' || val === 'noir_gold' || val === 'royal_blue' || val === 'candy_cane';
}

function sanitizePrice(val: unknown, fallback: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : Number(val);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(0.99, Math.min(999.99, Math.round(num * 100) / 100));
}

export function loadCreatorIntegrations(): CreatorIntegrations {
  const defaultBlur = buildDefaultBlurMap();
  try {
    const raw = localStorage.getItem(INTEGRATIONS_KEY);
    if (!raw) {
      return {
        ...DEFAULT_INTEGRATIONS,
        levelThumbBlur: defaultBlur,
      };
    }
    const parsed = JSON.parse(raw) as Partial<CreatorIntegrations>;
    const rawFreq = typeof parsed.winFrequencyOneIn === 'number' ? parsed.winFrequencyOneIn : 3;
    const rawNear = typeof parsed.nearMissRate === 'number' ? parsed.nearMissRate : 35;
    const rawBlur = parsed.levelThumbBlur as Partial<LevelThumbBlurMap> | undefined;
    const mergedBlur: LevelThumbBlurMap = { ...defaultBlur };
    if (rawBlur && typeof rawBlur === 'object') {
      for (const lvl of SLOT_LEVEL_IDS) {
        if (typeof rawBlur[lvl] === 'boolean') {
          mergedBlur[lvl] = rawBlur[lvl];
        }
      }
    }
    return {
      taggboxEmbedInput:
        typeof parsed.taggboxEmbedInput === 'string' ? parsed.taggboxEmbedInput : '',
      cashAppInput: typeof parsed.cashAppInput === 'string' ? parsed.cashAppInput : '',
      venmoInput: typeof parsed.venmoInput === 'string' ? parsed.venmoInput : '',
      paypalInput: typeof parsed.paypalInput === 'string' ? parsed.paypalInput : '',
      level3PhoneInput:
        typeof parsed.level3PhoneInput === 'string' && parsed.level3PhoneInput.trim()
          ? parsed.level3PhoneInput
          : '+1 (516) 453-8305',
      bossLadyPaypalUrl:
        typeof parsed.bossLadyPaypalUrl === 'string' ? parsed.bossLadyPaypalUrl : '',
      bossPrincessPaypalUrl:
        typeof parsed.bossPrincessPaypalUrl === 'string' ? parsed.bossPrincessPaypalUrl : '',
      queenExecutivePaypalUrl:
        typeof parsed.queenExecutivePaypalUrl === 'string' ? parsed.queenExecutivePaypalUrl : '',
      bgMusicUrl: typeof parsed.bgMusicUrl === 'string' ? parsed.bgMusicUrl : '',
      cabinetSkin: isValidCabinetSkin(parsed.cabinetSkin) ? parsed.cabinetSkin : 'classic',
      winFrequencyOneIn: Math.max(2, Math.min(12, Math.round(rawFreq))),
      nearMissRate: Math.max(0, Math.min(80, Math.round(rawNear))),
      levelThumbBlur: mergedBlur,
      talkPrice: sanitizePrice(parsed.talkPrice, 9.99),
      chatPrice: sanitizePrice(parsed.chatPrice, 5.99),
      defaultUnlockPrice: sanitizePrice(parsed.defaultUnlockPrice, 9.99),
      minTipAmount: Math.max(1, Math.min(500, Math.round(Number(parsed.minTipAmount) || 5))),
      tipRatePresets:
        typeof parsed.tipRatePresets === 'string' && parsed.tipRatePresets.trim()
          ? parsed.tipRatePresets
          : '5, 10, 25, 50, 100',
    };
  } catch {
    return {
      ...DEFAULT_INTEGRATIONS,
      levelThumbBlur: defaultBlur,
    };
  }
}

export function normalizeCheckoutUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function saveCreatorIntegrations(next: CreatorIntegrations): void {
  try {
    localStorage.setItem(INTEGRATIONS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ParsedTaggboxEmbed {
  valid: boolean;
  iframeSrc: string | null;
  reason?: string;
}

const ALLOWED_EMBED_HOSTS = [
  'widget.taggbox.com',
  'embed.taggbox.com',
  'taggbox.com',
  'www.taggbox.com',
  'app.taggbox.com',
  'www.youtube.com',
  'youtube.com',
  'player.vimeo.com',
];

export function parseTaggboxEmbed(rawInput: string): ParsedTaggboxEmbed {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, iframeSrc: null };
  }

  const widgetIdMatch = trimmed.match(/data-widget-id\s*=\s*["']([a-zA-Z0-9_-]{3,64})["']/i);
  if (widgetIdMatch?.[1]) {
    return {
      valid: true,
      iframeSrc: `https://widget.taggbox.com/${widgetIdMatch[1]}`,
    };
  }

  const iframeSrcMatch = trimmed.match(/<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i);
  const candidate = (iframeSrcMatch?.[1] ?? trimmed).trim();

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:') {
      return {
        valid: false,
        iframeSrc: null,
        reason: 'Embed URL must use https://',
      };
    }
    const host = url.hostname.toLowerCase();
    const isAllowed = ALLOWED_EMBED_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`)
    );
    if (!isAllowed) {
      return {
        valid: false,
        iframeSrc: null,
        reason: 'Please enter a valid Taggbox widget embed code or HTTPS Taggbox URL.',
      };
    }
    return { valid: true, iframeSrc: url.toString() };
  } catch {
    return {
      valid: false,
      iframeSrc: null,
      reason: 'Could not recognize a Taggbox widget ID or HTTPS embed URL.',
    };
  }
}

export function normalizeTipUrl(provider: TipProvider, rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (!/^https?:\/\//i.test(trimmed)) {
    const cleaned = trimmed.replace(/^[$@\/]+/, '').trim();
    if (!/^[a-zA-Z0-9_.-]{1,50}$/.test(cleaned)) {
      return null;
    }
    if (provider === 'cashapp') return `https://cash.app/$${cleaned}`;
    if (provider === 'venmo') return `https://venmo.com/u/${cleaned}`;
    return `https://paypal.me/${cleaned}`;
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();

    if (provider === 'cashapp' && (host === 'cash.app' || host === 'www.cash.app')) {
      return url.toString();
    }
    if (
      provider === 'venmo' &&
      (host === 'venmo.com' || host === 'www.venmo.com' || host === 'account.venmo.com')
    ) {
      return url.toString();
    }
    if (
      provider === 'paypal' &&
      (host === 'paypal.me' ||
        host === 'www.paypal.me' ||
        host === 'paypal.com' ||
        host === 'www.paypal.com')
    ) {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export interface TipActivityItem {
  id: string;
  name: string;
  amount: number;
  credits: number;
  note: string;
  timestamp: number;
  provider: 'Credits' | 'Cash App' | 'Venmo' | 'PayPal' | 'Bonus';
}

export interface TipLedgerState {
  creatorBalance: number;
  playerCredits: number;
  activity: TipActivityItem[];
}

const TIP_LEDGER_KEY = 'modesty_match_tip_ledger_v1';

export const DEFAULT_TIP_LEDGER: TipLedgerState = {
  creatorBalance: 15989.2,
  playerCredits: 20000,
  activity: [
    {
      id: 'seed-1',
      name: 'Marcus T. (Chicago)',
      amount: 125,
      credits: 125000,
      note: 'Loved Level 3 match drop!',
      timestamp: Date.now() - 2 * 60 * 1000,
      provider: 'Credits',
    },
    {
      id: 'seed-2',
      name: 'Devin K. (Atlanta)',
      amount: 250,
      credits: 250000,
      note: 'Founding city tip sent.',
      timestamp: Date.now() - 14 * 60 * 1000,
      provider: 'Cash App',
    },
    {
      id: 'seed-3',
      name: 'Jasmine W. (Miami)',
      amount: 75,
      credits: 75000,
      note: 'Amazing rooftop drop.',
      timestamp: Date.now() - 28 * 60 * 1000,
      provider: 'PayPal',
    },
  ],
};

export function loadTipLedger(): TipLedgerState {
  try {
    const raw = localStorage.getItem(TIP_LEDGER_KEY);
    if (!raw) return { ...DEFAULT_TIP_LEDGER, activity: [...DEFAULT_TIP_LEDGER.activity] };
    const parsed = JSON.parse(raw) as Partial<TipLedgerState>;
    const creatorBalance =
      typeof parsed.creatorBalance === 'number' && Number.isFinite(parsed.creatorBalance)
        ? Math.max(0, parsed.creatorBalance)
        : DEFAULT_TIP_LEDGER.creatorBalance;
    const playerCredits =
      typeof parsed.playerCredits === 'number' && Number.isFinite(parsed.playerCredits)
        ? Math.max(0, Math.round(parsed.playerCredits))
        : DEFAULT_TIP_LEDGER.playerCredits;
    const activity = Array.isArray(parsed.activity)
      ? parsed.activity.filter(
          (item): item is TipActivityItem =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            typeof item.amount === 'number'
        )
      : [...DEFAULT_TIP_LEDGER.activity];
    return { creatorBalance, playerCredits, activity };
  } catch {
    return { ...DEFAULT_TIP_LEDGER, activity: [...DEFAULT_TIP_LEDGER.activity] };
  }
}

export function saveTipLedger(state: TipLedgerState): void {
  try {
    localStorage.setItem(TIP_LEDGER_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export interface SecretTipChapterDef {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  durationSec: number;
  summary: string;
  isCustom?: boolean;
}

export interface SecretTipAudioSlot {
  chapterId: string;
  source: 'default' | 'uploaded';
  fileName: string;
  durationSec: number;
  objectUrl: string | null;
}

interface PersistedSecretTipAudioRecord {
  chapterId: string;
  audioBlob?: Blob;
  fileName?: string;
  durationSec?: number;
}

export const DEFAULT_SECRET_TIP_CHAPTERS: SecretTipChapterDef[] = [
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

const secretTipMemoryFallback = new Map<string, PersistedSecretTipAudioRecord>();

export function loadSecretTipChapters(): SecretTipChapterDef[] {
  try {
    const raw = localStorage.getItem(SECRET_TIPS_META_KEY);
    if (!raw) return [...DEFAULT_SECRET_TIP_CHAPTERS];
    const parsed = JSON.parse(raw) as SecretTipChapterDef[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DEFAULT_SECRET_TIP_CHAPTERS];
    return parsed
      .filter((ch) => ch && typeof ch.id === 'string' && typeof ch.title === 'string')
      .map((ch, idx) => ({ ...ch, number: idx + 1 }));
  } catch {
    return [...DEFAULT_SECRET_TIP_CHAPTERS];
  }
}

export function saveSecretTipChapters(chapters: SecretTipChapterDef[]): void {
  try {
    localStorage.setItem(SECRET_TIPS_META_KEY, JSON.stringify(chapters));
  } catch {
    // Ignore storage quota errors
  }
}

function recordToSecretTipSlot(
  chapterId: string,
  rec?: PersistedSecretTipAudioRecord
): SecretTipAudioSlot {
  if (rec?.audioBlob) {
    return {
      chapterId,
      source: 'uploaded',
      fileName: rec.fileName || 'Founder training.mp3',
      durationSec: rec.durationSec ?? 180,
      objectUrl: URL.createObjectURL(rec.audioBlob),
    };
  }
  return {
    chapterId,
    source: 'default',
    fileName: 'Demo script preview',
    durationSec: 180,
    objectUrl: null,
  };
}

export async function loadAllSecretTipAudio(): Promise<Record<string, SecretTipAudioSlot>> {
  const map: Record<string, SecretTipAudioSlot> = {};
  const db = await openCreatorDb();

  if (!db) {
    for (const [id, rec] of secretTipMemoryFallback.entries()) {
      map[id] = recordToSecretTipSlot(id, rec);
    }
    return map;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_SECRET_TIPS, 'readonly');
      const req = tx.objectStore(STORE_SECRET_TIPS).getAll();
      req.onsuccess = () => {
        const records = (req.result as PersistedSecretTipAudioRecord[] | undefined) ?? [];
        for (const rec of records) {
          if (rec?.chapterId) {
            map[rec.chapterId] = recordToSecretTipSlot(rec.chapterId, rec);
          }
        }
        resolve();
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });

  db.close();
  return map;
}

export async function saveSecretTipAudio(
  chapterId: string,
  file: Blob,
  fileName: string,
  durationSec: number
): Promise<SecretTipAudioSlot> {
  const rec: PersistedSecretTipAudioRecord = {
    chapterId,
    audioBlob: file,
    fileName,
    durationSec,
  };
  secretTipMemoryFallback.set(chapterId, rec);
  const db = await openCreatorDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_SECRET_TIPS, 'readwrite');
        tx.objectStore(STORE_SECRET_TIPS).put(rec);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }
  return recordToSecretTipSlot(chapterId, rec);
}

export async function clearSecretTipAudio(chapterId: string): Promise<SecretTipAudioSlot> {
  secretTipMemoryFallback.delete(chapterId);
  const db = await openCreatorDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_SECRET_TIPS, 'readwrite');
        tx.objectStore(STORE_SECRET_TIPS).delete(chapterId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    db.close();
  }
  return recordToSecretTipSlot(chapterId);
}
