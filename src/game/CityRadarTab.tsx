import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Copy,
  MapPin,
  Radar,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { audioManager } from './audio';

export interface CityRadarPlayer {
  id: string;
  label: string;
  handle: string;
  city: string;
  zone: string;
  credits: number;
  activeLabel: string;
  x: number; // % across radar SVG (12..88)
  y: number; // % down radar SVG (16..82)
  tier: 'VIP' | 'High Roller' | 'New';
  note: string;
}

export interface CityRadarTabProps {
  creatorName?: string;
  onSendGameInvite: (player: CityRadarPlayer, inviteUrl: string) => void;
  onJumpToGame: (inviteMessage: string) => void;
}

export const RADAR_CITIES = [
  'Beverly Hills',
  'Miami',
  'Las Vegas',
  'Atlanta',
  'New York',
  'Houston',
  'Scottsdale',
] as const;

type RadarCity = (typeof RADAR_CITIES)[number];

interface CityMeta {
  code: string;
  tagline: string;
  roadPaths: string[];
  landmarks: Array<{ name: string; x: number; y: number }>;
  players: CityRadarPlayer[];
}

const CITY_DATA: Record<RadarCity, CityMeta> = {
  'Beverly Hills': {
    code: 'BHX · 90210',
    tagline: 'Westside Luxury District',
    roadPaths: [
      'M 0 58 Q 48 44 100 50',
      'M 0 32 L 100 28',
      'M 22 0 Q 34 50 28 100',
      'M 52 0 Q 50 50 64 100',
      'M 78 0 Q 72 45 84 100',
      'M 0 80 Q 45 72 100 76',
    ],
    landmarks: [
      { name: 'Rodeo Dist.', x: 46, y: 46 },
      { name: 'Sunset Strip', x: 30, y: 24 },
      { name: 'Century Zone', x: 70, y: 72 },
    ],
    players: [
      {
        id: 'bh-1',
        label: 'VIP Player',
        handle: 'Donald · 90210',
        city: 'Beverly Hills',
        zone: 'Golden Triangle Area',
        credits: 25000,
        activeLabel: 'Active Now',
        x: 42,
        y: 38,
        tier: 'High Roller',
        note: 'Browsing reels · Ready to play',
      },
      {
        id: 'bh-2',
        label: 'VIP Player',
        handle: 'Julian M.',
        city: 'Beverly Hills',
        zone: 'Sunset Hills Area',
        credits: 50000,
        activeLabel: 'Active Now',
        x: 68,
        y: 28,
        tier: 'High Roller',
        note: 'Unlocked 3 levels tonight',
      },
      {
        id: 'bh-3',
        label: 'VIP Player',
        handle: 'Caleb R.',
        city: 'Beverly Hills',
        zone: 'Wilshire Corridor',
        credits: 20000,
        activeLabel: 'Active 3m ago',
        x: 28,
        y: 64,
        tier: 'VIP',
        note: 'Returned to your lounge link',
      },
      {
        id: 'bh-4',
        label: 'VIP Player',
        handle: 'Andre V.',
        city: 'Beverly Hills',
        zone: 'Century District',
        credits: 100000,
        activeLabel: 'Active Now',
        x: 74,
        y: 62,
        tier: 'High Roller',
        note: 'Top tipper badge online',
      },
    ],
  },
  Miami: {
    code: 'MIA · 33131',
    tagline: 'Bayfront & Beach Zone',
    roadPaths: [
      'M 10 0 L 18 100',
      'M 36 0 L 42 100',
      'M 64 0 Q 60 50 70 100',
      'M 0 36 Q 50 28 100 38',
      'M 0 64 Q 45 58 100 72',
      'M 80 0 Q 86 50 76 100',
    ],
    landmarks: [
      { name: 'Brickell', x: 38, y: 58 },
      { name: 'South Beach', x: 78, y: 42 },
      { name: 'Design Dist.', x: 40, y: 22 },
    ],
    players: [
      {
        id: 'mia-1',
        label: 'VIP Player',
        handle: 'Marco S.',
        city: 'Miami',
        zone: 'Brickell Bay Area',
        credits: 40000,
        activeLabel: 'Active Now',
        x: 34,
        y: 52,
        tier: 'High Roller',
        note: 'Online near Biscayne Bay',
      },
      {
        id: 'mia-2',
        label: 'VIP Player',
        handle: 'Devon K.',
        city: 'Miami',
        zone: 'South Beach Zone',
        credits: 25000,
        activeLabel: 'Active Now',
        x: 76,
        y: 36,
        tier: 'VIP',
        note: 'Browsing new level previews',
      },
      {
        id: 'mia-3',
        label: 'VIP Player',
        handle: 'Rafael T.',
        city: 'Miami',
        zone: 'Design District',
        credits: 75000,
        activeLabel: 'Active 1m ago',
        x: 48,
        y: 26,
        tier: 'High Roller',
        note: 'Big Tipz Card active',
      },
      {
        id: 'mia-4',
        label: 'VIP Player',
        handle: 'Darius L.',
        city: 'Miami',
        zone: 'Coconut Grove Area',
        credits: 15000,
        activeLabel: 'Active 5m ago',
        x: 24,
        y: 74,
        tier: 'New',
        note: 'Joined from bio link',
      },
    ],
  },
  'Las Vegas': {
    code: 'LAS · 89109',
    tagline: 'Strip & Resort Corridor',
    roadPaths: [
      'M 48 0 L 52 100',
      'M 22 0 L 26 100',
      'M 76 0 L 72 100',
      'M 0 24 L 100 22',
      'M 0 50 L 100 48',
      'M 0 76 L 100 78',
    ],
    landmarks: [
      { name: 'The Strip', x: 50, y: 48 },
      { name: 'Summerlin', x: 20, y: 36 },
      { name: 'Downtown', x: 54, y: 18 },
    ],
    players: [
      {
        id: 'lv-1',
        label: 'VIP Player',
        handle: 'Grant H.',
        city: 'Las Vegas',
        zone: 'Center Strip Area',
        credits: 120000,
        activeLabel: 'Active Now',
        x: 50,
        y: 44,
        tier: 'High Roller',
        note: 'VIP lounge member online',
      },
      {
        id: 'lv-2',
        label: 'VIP Player',
        handle: 'Trey W.',
        city: 'Las Vegas',
        zone: 'Summerlin Zone',
        credits: 30000,
        activeLabel: 'Active Now',
        x: 26,
        y: 34,
        tier: 'VIP',
        note: 'Watching Level 1 teaser',
      },
      {
        id: 'lv-3',
        label: 'VIP Player',
        handle: 'Victor C.',
        city: 'Las Vegas',
        zone: 'North Strip Zone',
        credits: 55000,
        activeLabel: 'Active 2m ago',
        x: 72,
        y: 28,
        tier: 'High Roller',
        note: 'Sent a tip earlier tonight',
      },
      {
        id: 'lv-4',
        label: 'VIP Player',
        handle: 'Shawn B.',
        city: 'Las Vegas',
        zone: 'South Resort Area',
        credits: 20000,
        activeLabel: 'Active Now',
        x: 64,
        y: 70,
        tier: 'VIP',
        note: 'Big Tipz Card loaded',
      },
    ],
  },
  Atlanta: {
    code: 'ATL · 30305',
    tagline: 'Buckhead & Midtown Grid',
    roadPaths: [
      'M 34 0 Q 48 48 40 100',
      'M 64 0 Q 52 46 72 100',
      'M 0 30 Q 50 40 100 26',
      'M 0 60 Q 50 52 100 66',
      'M 14 0 L 18 100',
      'M 0 84 L 100 80',
    ],
    landmarks: [
      { name: 'Buckhead', x: 48, y: 26 },
      { name: 'Midtown', x: 44, y: 58 },
      { name: 'Old 4th Ward', x: 74, y: 66 },
    ],
    players: [
      {
        id: 'atl-1',
        label: 'VIP Player',
        handle: 'Devin K.',
        city: 'Atlanta',
        zone: 'Buckhead District',
        credits: 60000,
        activeLabel: 'Active Now',
        x: 46,
        y: 28,
        tier: 'High Roller',
        note: 'Founding city supporter',
      },
      {
        id: 'atl-2',
        label: 'VIP Player',
        handle: 'Keith J.',
        city: 'Atlanta',
        zone: 'Midtown Area',
        credits: 25000,
        activeLabel: 'Active Now',
        x: 38,
        y: 58,
        tier: 'VIP',
        note: 'Active on reels 2 min ago',
      },
      {
        id: 'atl-3',
        label: 'VIP Player',
        handle: 'Malik D.',
        city: 'Atlanta',
        zone: 'Eastside Zone',
        credits: 35000,
        activeLabel: 'Active 4m ago',
        x: 72,
        y: 62,
        tier: 'VIP',
        note: 'Online looking for new levels',
      },
    ],
  },
  'New York': {
    code: 'NYC · 10022',
    tagline: 'Manhattan Midtown & SoHo',
    roadPaths: [
      'M 20 0 L 28 100',
      'M 42 0 L 50 100',
      'M 64 0 L 72 100',
      'M 0 20 L 100 16',
      'M 0 42 L 100 38',
      'M 0 64 L 100 60',
      'M 0 84 L 100 80',
    ],
    landmarks: [
      { name: 'Midtown', x: 48, y: 34 },
      { name: 'SoHo', x: 34, y: 72 },
      { name: 'Upper East', x: 68, y: 20 },
    ],
    players: [
      {
        id: 'nyc-1',
        label: 'VIP Player',
        handle: 'Arthur P.',
        city: 'New York',
        zone: 'Upper East Area',
        credits: 150000,
        activeLabel: 'Active Now',
        x: 68,
        y: 26,
        tier: 'High Roller',
        note: 'Top spender badge active',
      },
      {
        id: 'nyc-2',
        label: 'VIP Player',
        handle: 'Daniel F.',
        city: 'New York',
        zone: 'Midtown West',
        credits: 45000,
        activeLabel: 'Active Now',
        x: 38,
        y: 44,
        tier: 'High Roller',
        note: 'Opened card dashboard',
      },
      {
        id: 'nyc-3',
        label: 'VIP Player',
        handle: 'Omar N.',
        city: 'New York',
        zone: 'SoHo District',
        credits: 25000,
        activeLabel: 'Active 2m ago',
        x: 30,
        y: 72,
        tier: 'VIP',
        note: 'Online right now',
      },
      {
        id: 'nyc-4',
        label: 'VIP Player',
        handle: 'Brandon G.',
        city: 'New York',
        zone: 'Tribeca Zone',
        credits: 80000,
        activeLabel: 'Active Now',
        x: 62,
        y: 66,
        tier: 'High Roller',
        note: 'Ready for a new level invite',
      },
    ],
  },
  Houston: {
    code: 'HOU · 77027',
    tagline: 'Galleria & River Oaks',
    roadPaths: [
      'M 0 50 Q 50 38 100 54',
      'M 18 0 Q 28 50 22 100',
      'M 52 0 Q 48 50 56 100',
      'M 80 0 L 76 100',
      'M 0 26 L 100 24',
      'M 0 76 Q 48 68 100 80',
    ],
    landmarks: [
      { name: 'Galleria', x: 32, y: 46 },
      { name: 'River Oaks', x: 56, y: 36 },
      { name: 'Downtown', x: 78, y: 58 },
    ],
    players: [
      {
        id: 'hou-1',
        label: 'VIP Player',
        handle: 'Xavier B.',
        city: 'Houston',
        zone: 'River Oaks Area',
        credits: 70000,
        activeLabel: 'Active Now',
        x: 56,
        y: 36,
        tier: 'High Roller',
        note: 'Checking new drops tonight',
      },
      {
        id: 'hou-2',
        label: 'VIP Player',
        handle: 'Curtis R.',
        city: 'Houston',
        zone: 'Galleria District',
        credits: 25000,
        activeLabel: 'Active Now',
        x: 28,
        y: 52,
        tier: 'VIP',
        note: 'Active on slot deck',
      },
      {
        id: 'hou-3',
        label: 'VIP Player',
        handle: 'Trevor A.',
        city: 'Houston',
        zone: 'Uptown Corridor',
        credits: 50000,
        activeLabel: 'Active 3m ago',
        x: 72,
        y: 66,
        tier: 'High Roller',
        note: 'Big Tipz Card active',
      },
    ],
  },
  Scottsdale: {
    code: 'PHX · 85251',
    tagline: 'Old Town & Kierland',
    roadPaths: [
      'M 0 30 L 100 30',
      'M 0 55 L 100 55',
      'M 0 78 L 100 78',
      'M 28 0 L 28 100',
      'M 54 0 L 54 100',
      'M 78 0 L 78 100',
    ],
    landmarks: [
      { name: 'Old Town', x: 52, y: 54 },
      { name: 'Kierland', x: 34, y: 26 },
      { name: 'Paradise V.', x: 74, y: 40 },
    ],
    players: [
      {
        id: 'sct-1',
        label: 'VIP Player',
        handle: 'Logan E.',
        city: 'Scottsdale',
        zone: 'Old Town District',
        credits: 35000,
        activeLabel: 'Active Now',
        x: 52,
        y: 54,
        tier: 'VIP',
        note: 'Active now · Loves music mode',
      },
      {
        id: 'sct-2',
        label: 'VIP Player',
        handle: 'Harrison V.',
        city: 'Scottsdale',
        zone: 'Paradise Valley Area',
        credits: 90000,
        activeLabel: 'Active Now',
        x: 74,
        y: 36,
        tier: 'High Roller',
        note: 'Big spender online',
      },
      {
        id: 'sct-3',
        label: 'VIP Player',
        handle: 'Miles T.',
        city: 'Scottsdale',
        zone: 'Kierland Zone',
        credits: 25000,
        activeLabel: 'Active 1m ago',
        x: 30,
        y: 28,
        tier: 'VIP',
        note: 'Ready for a game invite',
      },
    ],
  },
};

export const CityRadarTab: React.FC<CityRadarTabProps> = ({
  creatorName = 'Maya',
  onSendGameInvite,
  onJumpToGame,
}) => {
  const [selectedCity, setSelectedCity] = useState<RadarCity>('Beverly Hills');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [invitedIds, setInvitedIds] = useState<Record<string, number>>({});
  const [inviteToast, setInviteToast] = useState<{
    player: CityRadarPlayer;
    url: string;
    copied?: boolean;
  } | null>(null);

  const cityMeta = CITY_DATA[selectedCity];

  const matchingCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [...RADAR_CITIES];
    return RADAR_CITIES.filter((city) => {
      if (city.toLowerCase().includes(q)) return true;
      const meta = CITY_DATA[city];
      return meta.players.some(
        (p) =>
          p.zone.toLowerCase().includes(q) ||
          p.handle.toLowerCase().includes(q) ||
          p.label.toLowerCase().includes(q)
      );
    });
  }, [searchQuery]);

  const visiblePlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || selectedCity.toLowerCase().includes(q)) return cityMeta.players;
    const filtered = cityMeta.players.filter(
      (p) =>
        p.zone.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q)
    );
    return filtered.length > 0 ? filtered : cityMeta.players;
  }, [cityMeta, searchQuery, selectedCity]);

  const selectedPlayer = useMemo(
    () => cityMeta.players.find((p) => p.id === selectedPinId) || null,
    [cityMeta, selectedPinId]
  );

  const handleSelectCity = (city: RadarCity) => {
    audioManager.playSlotBetClick();
    setSelectedCity(city);
    setSelectedPinId(null);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    const q = value.trim().toLowerCase();
    if (!q) return;
    const firstMatch = RADAR_CITIES.find((c) => c.toLowerCase().includes(q));
    if (firstMatch && firstMatch !== selectedCity) {
      setSelectedCity(firstMatch);
      setSelectedPinId(null);
    }
  };

  const buildInviteUrl = (player: CityRadarPlayer) => {
    const slug = encodeURIComponent(creatorName.toLowerCase().replace(/\s+/g, ''));
    const citySlug = encodeURIComponent(player.city.toLowerCase().replace(/\s+/g, '-'));
    if (typeof window === 'undefined') {
      return `/?creator=${slug}&invite=1&city=${citySlug}`;
    }
    try {
      const u = new URL(window.location.href);
      u.search = '';
      u.searchParams.set('creator', slug);
      u.searchParams.set('invite', '1');
      u.searchParams.set('city', citySlug);
      return u.toString();
    } catch {
      return `/?creator=${slug}&invite=1&city=${citySlug}`;
    }
  };

  const handleInvitePlayer = (player: CityRadarPlayer) => {
    audioManager.playCashRegisterChaChing();
    const url = buildInviteUrl(player);
    setInvitedIds((prev) => ({ ...prev, [player.id]: Date.now() }));
    setInviteToast({ player, url, copied: false });
    onSendGameInvite(player, url);
  };

  const handleCopyInviteLink = () => {
    if (!inviteToast) return;
    try {
      void navigator.clipboard?.writeText(inviteToast.url);
    } catch {
      // Clipboard may be unavailable inside some embedded sandboxes
    }
    setInviteToast((prev) => (prev ? { ...prev, copied: true } : null));
  };

  const totalInvitedCount = Object.keys(invitedIds).length;

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[radial-gradient(circle_at_50%_0%,#0C3B28_0%,#061811_58%,#030A07_100%)] px-2.5 py-2 gap-2">
      {/* Header Badge & Live Count */}
      <div className="shrink-0 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#064E3B] border border-[#F5C56B]/80 text-[9px] font-black uppercase tracking-[0.14em] text-[#FFF1B8]">
          <Radar className="w-3 h-3 text-[#4ADE80]" />
          <span>City Radar</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[9.5px] font-bold text-[#86EFAC]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] animate-ping" />
          <span>
            {visiblePlayers.length} Active • {selectedCity}
          </span>
        </span>
      </div>

      {/* City Search Bar */}
      <div className="shrink-0 relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#F5D37F]/75" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search city or district (e.g. Miami, Buckhead)..."
          className="w-full h-8 pl-8 pr-7 rounded-xl bg-black/55 border border-[#E7BA5A]/45 text-[11px] text-white placeholder:text-white/45 focus:outline-none focus:border-[#4ADE80]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Quick-Tap City Pills */}
      <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {matchingCities.map((city) => {
          const active = city === selectedCity;
          return (
            <button
              key={city}
              type="button"
              onClick={() => handleSelectCity(city)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[9.5px] font-black uppercase tracking-wider border transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-b from-[#FFE68F] to-[#C88A16] border-[#FFF3B0] text-[#1D0F02] shadow-[0_0_12px_rgba(245,197,107,0.55)]'
                  : 'bg-black/45 border-[#E7BA5A]/35 text-[#F5D37F]/90 hover:border-[#4ADE80] hover:text-white'
              }`}
            >
              {city}
            </button>
          );
        })}
      </div>

      {/* Dark-Mode Stylized City Radar Map */}
      <div className="relative flex-1 min-h-[210px] rounded-2xl border-2 border-[#E7BA5A]/65 bg-[#04120D] overflow-hidden shadow-[inset_0_0_40px_rgba(0,0,0,0.92)]">
        {/* Stylized City Grid & Radar Rings SVG */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <radialGradient id="cityRadarBg" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#0D4B33" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#051B13" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#020A07" stopOpacity="1" />
            </radialGradient>
            <linearGradient id="radarSweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#4ADE80" stopOpacity="0" />
              <stop offset="100%" stopColor="#4ADE80" stopOpacity="0.28" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="100" height="100" fill="url(#cityRadarBg)" />

          {/* Subtle Major Boulevard / Avenue Vectors */}
          {cityMeta.roadPaths.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="#1E6B4B"
              strokeWidth="0.65"
              strokeOpacity="0.55"
            />
          ))}

          {/* Fine Tactical Coordinate Grid */}
          {[20, 40, 60, 80].map((v) => (
            <React.Fragment key={v}>
              <line x1={v} y1="0" x2={v} y2="100" stroke="#14532D" strokeWidth="0.22" strokeOpacity="0.5" />
              <line x1="0" y1={v} x2="100" y2={v} stroke="#14532D" strokeWidth="0.22" strokeOpacity="0.5" />
            </React.Fragment>
          ))}

          {/* Concentric Radar Range Rings */}
          <circle cx="50" cy="50" r="16" fill="none" stroke="#4ADE80" strokeWidth="0.3" strokeOpacity="0.42" strokeDasharray="1.8 1.8" />
          <circle cx="50" cy="50" r="31" fill="none" stroke="#4ADE80" strokeWidth="0.3" strokeOpacity="0.32" strokeDasharray="2 2" />
          <circle cx="50" cy="50" r="46" fill="none" stroke="#F5C56B" strokeWidth="0.3" strokeOpacity="0.28" strokeDasharray="2.5 2.5" />

          {/* Crosshair Center */}
          <line x1="47" y1="50" x2="53" y2="50" stroke="#F5C56B" strokeWidth="0.35" strokeOpacity="0.55" />
          <line x1="50" y1="47" x2="50" y2="53" stroke="#F5C56B" strokeWidth="0.35" strokeOpacity="0.55" />
        </svg>

        {/* Rotating Radar Sweep Wedge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 w-[140%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, transparent 285deg, rgba(74,222,128,0.18) 335deg, rgba(74,222,128,0.42) 358deg, transparent 360deg)',
            animation: 'radarSweep 6s linear infinite',
          }}
        />

        {/* Broad Neighborhood Labels (never exact street addresses) */}
        {cityMeta.landmarks.map((lm) => (
          <div
            key={lm.name}
            style={{ left: `${lm.x}%`, top: `${lm.y}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[8.5px] font-bold uppercase tracking-widest text-[#86EFAC]/55 whitespace-nowrap"
          >
            {lm.name}
          </div>
        ))}

        {/* Top-Left Sector Stamp */}
        <div className="pointer-events-none absolute left-2 top-2 px-2 py-0.5 rounded-md bg-black/65 border border-[#4ADE80]/35 flex items-center gap-1.5">
          <span className="text-[8px] font-mono font-bold text-[#4ADE80]">{cityMeta.code}</span>
          <span className="text-[8px] text-white/60">· {cityMeta.tagline}</span>
        </div>

        {/* Privacy Pill */}
        <div className="pointer-events-none absolute right-2 top-2 px-1.5 py-0.5 rounded-md bg-black/65 border border-white/15 flex items-center gap-1 text-[7.5px] font-semibold text-white/70">
          <ShieldCheck className="w-2.5 h-2.5 text-[#4ADE80]" />
          <span>District Only</span>
        </div>

        {/* Glowing Active Player Radar Pins */}
        {visiblePlayers.map((player) => {
          const isSelected = player.id === selectedPinId;
          const isInvited = Boolean(invitedIds[player.id]);
          const isHighRoller = player.tier === 'High Roller';
          return (
            <button
              key={player.id}
              type="button"
              onClick={() => {
                setSelectedPinId(player.id);
              }}
              style={{ left: `${player.x}%`, top: `${player.y}%` }}
              aria-label={`${player.label} ${player.credits.toLocaleString()} Credits ${player.activeLabel}`}
              className={`group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer focus:outline-none ${
                isSelected ? 'z-30' : 'z-20'
              }`}
            >
              {/* Expanding Pulse Ring */}
              <span
                className={`relative flex items-center justify-center rounded-full transition-transform ${
                  isSelected ? 'scale-125' : 'group-hover:scale-115'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute w-7 h-7 rounded-full animate-ping opacity-55 ${
                    isInvited
                      ? 'bg-[#38BDF8]'
                      : isHighRoller
                        ? 'bg-[#F5C56B]'
                        : 'bg-[#4ADE80]'
                  }`}
                />
                <span
                  className={`relative w-5 h-5 rounded-full border-2 flex items-center justify-center shadow-[0_0_16px_rgba(74,222,128,0.85)] ${
                    isInvited
                      ? 'bg-[#0284C7] border-[#BAE6FD] text-white'
                      : isHighRoller
                        ? 'bg-gradient-to-b from-[#FFE68F] to-[#B47A10] border-white text-[#231202]'
                        : 'bg-gradient-to-b from-[#4ADE80] to-[#047857] border-white text-[#052E16]'
                  }`}
                >
                  {isInvited ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <MapPin className="w-3 h-3" />
                  )}
                </span>
              </span>

              {/* Compact Pin Callout Pill */}
              <span
                className={`mt-1 px-1.5 py-0.5 rounded-full text-[7.5px] font-black whitespace-nowrap border shadow-md tabular-nums ${
                  isSelected
                    ? 'bg-[#F5C56B] text-[#1A0D02] border-white'
                    : isInvited
                      ? 'bg-[#082F49]/95 text-[#7DD3FC] border-[#38BDF8]/70'
                      : 'bg-black/85 text-[#FFF1B8] border-[#E7BA5A]/55'
                }`}
              >
                {(player.credits / 1000).toFixed(0)}K • {player.activeLabel === 'Active Now' ? 'LIVE' : 'ON'}
              </span>
            </button>
          );
        })}

        {/* Selected Player Quick Action Card */}
        {selectedPlayer && (
          <div className="absolute inset-x-2 bottom-2 z-40 rounded-xl border-2 border-[#F5C56B] bg-gradient-to-b from-[#0E3F2B]/98 to-[#062116]/98 backdrop-blur-md p-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.92)] space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-black text-white truncate">
                    {selectedPlayer.label}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#059669]/40 border border-[#4ADE80]/70 text-[8px] font-black uppercase text-[#86EFAC]">
                    {selectedPlayer.activeLabel}
                  </span>
                </div>
                <p className="text-[10px] text-[#F5D37F] font-semibold truncate">
                  {selectedPlayer.zone} · {selectedPlayer.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPinId(null)}
                aria-label="Close player card"
                className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg bg-black/45 border border-[#E7BA5A]/30 px-2.5 py-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white/80">
                <Coins className="w-3.5 h-3.5 text-[#FFD60A]" />
                <span>Credit Balance</span>
              </span>
              <span className="text-[11px] font-black text-[#4ADE80] tabular-nums">
                {selectedPlayer.credits.toLocaleString()} Credits (${(selectedPlayer.credits / 1000).toFixed(2)})
              </span>
            </div>

            <p className="text-[9.5px] text-white/75 leading-tight">
              {selectedPlayer.label} • {selectedPlayer.credits.toLocaleString()} Credits • {selectedPlayer.activeLabel} — {selectedPlayer.note}
            </p>

            <button
              type="button"
              onClick={() => handleInvitePlayer(selectedPlayer)}
              className="w-full h-9 rounded-xl bg-gradient-to-r from-[#F5C56B] via-[#00D632] to-[#F5C56B] border border-[#FFF3B0] text-[#052E16] text-[10.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[0_0_18px_rgba(0,214,50,0.6)] cursor-pointer active:scale-[0.98]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {invitedIds[selectedPlayer.id] ? 'Resend Game Invite' : 'Send Game Invite'}
              </span>
            </button>
          </div>
        )}

        {/* Tap Hint when no pin is selected */}
        {!selectedPlayer && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
            <span className="px-2.5 py-0.5 rounded-full bg-black/75 border border-[#E7BA5A]/45 text-[9px] font-bold text-[#F5D37F]">
              Tap any glowing pin to inspect Credits &amp; send a Game Invite
            </span>
          </div>
        )}
      </div>

      {/* Live Push / In-App Invite Sent Confirmation Strip */}
      {inviteToast ? (
        <div className="shrink-0 rounded-xl border border-[#4ADE80]/80 bg-gradient-to-r from-[#064E3B] via-[#0A5C3D] to-[#064E3B] p-2 space-y-1.5 shadow-[0_0_16px_rgba(74,222,128,0.3)]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#FFD60A] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] font-black text-white leading-tight">
                  Invite sent to {inviteToast.player.zone} ({inviteToast.player.city})!
                </p>
                <p className="text-[9.5px] text-[#86EFAC] leading-tight">
                  &ldquo;She just invited you to play her new level!&rdquo;
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInviteToast(null)}
              aria-label="Dismiss invite notification"
              className="text-white/60 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="flex-1 h-7 rounded-lg bg-black/45 border border-white/20 text-[9.5px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer hover:bg-black/60"
            >
              <Copy className="w-3 h-3 text-[#F5D37F]" />
              <span>{inviteToast.copied ? 'Game Link Copied!' : 'Copy Game Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToGame('She just invited you to play her new level!')}
              className="flex-1 h-7 rounded-lg bg-gradient-to-b from-[#FFE68F] to-[#C88A16] text-[#1A0D02] text-[9.5px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer active:scale-95"
            >
              <span>Open Game Link</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="shrink-0 flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-black/40 border border-[#E7BA5A]/25 text-[9.5px]">
          <span className="text-white/70 truncate">
            {totalInvitedCount > 0
              ? `${totalInvitedCount} invite${totalInvitedCount === 1 ? '' : 's'} pinged tonight`
              : 'Tap any pin to ping active players to your new level'}
          </span>
          <span className="font-mono font-bold text-[#4ADE80] shrink-0 ml-2">$1 = 1,000 Cr</span>
        </div>
      )}
    </div>
  );
};
