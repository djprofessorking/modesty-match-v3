import { GLOBAL_MUSIC_LEVEL_KEY, type LevelMusicSlot } from './creatorConfigStore';

const MUSIC_TRACKS = [
  '/egypt-match/media/BIG TIPZ.webm',
  '/egypt-match/media/QUEENS ON THE RISE (Cover).webm',
  '/egypt-match/media/Brave Hero.webm',
  '/egypt-match/media/Underground.webm',
];

export type SfxName =
  | 'tap'
  | 'match'
  | 'mismatch'
  | 'victory'
  | 'fireworks'
  | 'fail'
  | 'button';

const SFX_PATHS: Record<SfxName, string> = {
  tap: '/egypt-match/media/Movie_Piece_Fast_v4_variation_04_wav.webm',
  match: '/egypt-match/media/Move_Piece_Fast_v3_variation_03_wav.webm',
  button: '/egypt-match/media/Move_Piece_Fast_v3_variation_03_wav.webm',
  mismatch: '/egypt-match/media/Acoustic Gameplay Alert 1.webm',
  victory: '/egypt-match/media/08 - Victory.webm',
  fireworks: '/egypt-match/media/Sound Effects - Fireworks.webm',
  fail: '/egypt-match/media/Game Fail 2.webm',
};

export interface MusicPlayerSnapshot {
  musicEnabled: boolean;
  isPlaying: boolean;
  volume: number;
  activeTrackSlot: number | null;
  activeTrackTitle: string;
}

class EgyptAudioManager {
  private musicEl: HTMLAudioElement | null = null;
  private musicEnabled = false; // Always muted / OFF by default — NO auto-play
  private musicVolume = 0.5;
  private suppressReasons = new Set<string>();
  private soundEnabled = true;
  private unlocked = false;
  private activeLevel = 1;
  private levelMusicMap: Record<number, LevelMusicSlot> = {};
  private currentMusicSourceKey = '';
  private activeTrackSlot: number | null = null;
  private activeTrackTitle = 'No Track Selected';
  private activeTrackSrc: string | null = null;
  private listeners = new Set<(snap: MusicPlayerSnapshot) => void>();
  private previewEl: HTMLAudioElement | null = null;
  private sfxPool = new Map<string, HTMLAudioElement[]>();

  private get musicSuppressed(): boolean {
    return this.suppressReasons.size > 0;
  }

  getMusicSnapshot(): MusicPlayerSnapshot {
    const isPlaying = Boolean(this.musicEl && !this.musicEl.paused && this.musicEnabled);
    return {
      musicEnabled: this.musicEnabled,
      isPlaying,
      volume: this.musicVolume,
      activeTrackSlot: this.activeTrackSlot,
      activeTrackTitle: this.activeTrackTitle,
    };
  }

  subscribeMusicState(cb: (snap: MusicPlayerSnapshot) => void): () => void {
    this.listeners.add(cb);
    cb(this.getMusicSnapshot());
    return () => {
      this.listeners.delete(cb);
    };
  }

  private emitMusicState() {
    const snap = this.getMusicSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  setMusicSuppressed(suppressed: boolean, reason = 'default') {
    if (suppressed) {
      this.suppressReasons.add(reason);
      if (this.musicEl && !this.musicEl.paused) {
        this.musicEl.pause();
      }
      this.emitMusicState();
    } else {
      this.suppressReasons.delete(reason);
      // Do NOT auto-resume unless player explicitly turned music ON with a selected track
      if (!this.musicSuppressed && this.musicEnabled && this.activeTrackSrc && this.musicVolume > 0) {
        void this.playCurrentTrack();
      } else {
        this.emitMusicState();
      }
    }
  }

  setPreferences(musicEnabled: boolean, soundEnabled: boolean, musicVolume?: number) {
    this.soundEnabled = soundEnabled;
    if (typeof musicVolume === 'number' && Number.isFinite(musicVolume)) {
      this.musicVolume = Math.max(0, Math.min(1, musicVolume));
      if (this.musicEl) {
        this.musicEl.volume = this.musicVolume;
      }
    }
    // Never auto-start playback inside setPreferences on load!
    if (!musicEnabled) {
      this.musicEnabled = false;
      if (this.musicEl && !this.musicEl.paused) {
        this.musicEl.pause();
      }
    }
    this.emitMusicState();
  }

  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.musicEl) {
      this.musicEl.volume = this.musicVolume;
    }
    this.emitMusicState();
  }

  setLevelMusicMap(musicMap: Record<number, LevelMusicSlot>) {
    this.levelMusicMap = musicMap;
  }

  setGlobalCustomMusic(_url: string | null) {
    // No-op: tracks are chosen explicitly by the player from the 12-track dropdown
  }

  setActiveLevel(level: number) {
    // Do NOT switch or auto-play tracks when level changes
    this.activeLevel = level;
  }

  unlock() {
    // Unlock sound effects context only — NEVER auto-play background music
    this.unlocked = true;
  }

  private ensureAudioElement(src: string): HTMLAudioElement {
    if (!this.musicEl) {
      const audio = new Audio(src);
      audio.volume = this.musicVolume;
      audio.loop = true;
      audio.addEventListener('play', () => this.emitMusicState());
      audio.addEventListener('pause', () => this.emitMusicState());
      audio.addEventListener('ended', () => {
        if (this.musicEnabled && !this.musicSuppressed && this.musicEl) {
          this.musicEl.currentTime = 0;
          void this.musicEl.play().catch(() => {});
        }
      });
      this.musicEl = audio;
      this.currentMusicSourceKey = src;
    } else if (this.currentMusicSourceKey !== src) {
      this.currentMusicSourceKey = src;
      this.musicEl.src = src;
    }
    this.musicEl.loop = true;
    this.musicEl.volume = this.musicVolume;
    return this.musicEl;
  }

  private async playCurrentTrack() {
    if (!this.activeTrackSrc || !this.musicEnabled || this.musicSuppressed) return;
    this.unlocked = true;
    this.stopMusicPreview();
    const audio = this.ensureAudioElement(this.activeTrackSrc);
    try {
      await audio.play();
    } catch {
      // Autoplay or audio decode error ignored cleanly
    }
    this.emitMusicState();
  }

  selectAndPlayTrack(slot: number, title: string, src: string) {
    this.activeTrackSlot = slot;
    this.activeTrackTitle = title;
    this.activeTrackSrc = src;
    this.musicEnabled = true;
    this.unlocked = true;
    this.stopMusicPreview();
    const audio = this.ensureAudioElement(src);
    audio.currentTime = 0;
    void audio.play().catch(() => {});
    this.emitMusicState();
  }

  togglePlayPause(fallback?: { slot: number; title: string; src: string }) {
    if (this.musicEl && !this.musicEl.paused) {
      this.musicEl.pause();
      this.emitMusicState();
      return;
    }
    if (!this.activeTrackSrc && fallback) {
      this.selectAndPlayTrack(fallback.slot, fallback.title, fallback.src);
      return;
    }
    if (this.activeTrackSrc) {
      this.musicEnabled = true;
      void this.playCurrentTrack();
    }
  }

  setMusicOnOff(enabled: boolean, fallback?: { slot: number; title: string; src: string }) {
    this.musicEnabled = enabled;
    if (!enabled) {
      if (this.musicEl && !this.musicEl.paused) {
        this.musicEl.pause();
      }
      this.emitMusicState();
      return;
    }
    if (!this.activeTrackSrc && fallback) {
      this.selectAndPlayTrack(fallback.slot, fallback.title, fallback.src);
      return;
    }
    if (this.activeTrackSrc) {
      void this.playCurrentTrack();
    } else {
      this.emitMusicState();
    }
  }

  ensureMusicPlaying() {
    // Strictly opt-in: never auto-play music on load, screen switches, or spins
  }

  stopMusic() {
    if (this.musicEl && !this.musicEl.paused) {
      this.musicEl.pause();
    }
    this.emitMusicState();
  }

  stopMusicPreview() {
    if (this.previewEl) {
      this.previewEl.pause();
      this.previewEl.currentTime = 0;
      this.previewEl = null;
    }
  }

  previewLevelMusic(
    level: number,
    slot?: LevelMusicSlot | null,
    onEnded?: () => void
  ): boolean {
    this.stopMusicPreview();
    if (slot?.mode === 'removed') {
      return false;
    }
    const src =
      slot?.mode === 'custom' && slot.customObjectUrl
        ? slot.customObjectUrl
        : MUSIC_TRACKS[(Math.max(1, level) - 1) % MUSIC_TRACKS.length];

    if (this.musicEl && !this.musicEl.paused) {
      this.musicEl.pause();
    }
    const preview = new Audio(src);
    preview.volume = 0.5;
    preview.onended = () => {
      this.previewEl = null;
      onEnded?.();
    };
    preview.onerror = () => {
      this.previewEl = null;
      onEnded?.();
    };
    this.previewEl = preview;
    void preview.play().catch(() => {
      this.previewEl = null;
      onEnded?.();
    });
    return true;
  }

  previewAudioSrc(src: string | null, onEnded?: () => void): boolean {
    this.stopMusicPreview();
    const resolved = src || MUSIC_TRACKS[0];
    if (this.musicEl && !this.musicEl.paused) {
      this.musicEl.pause();
    }
    const preview = new Audio(resolved);
    preview.volume = 0.5;
    preview.onended = () => {
      this.previewEl = null;
      onEnded?.();
    };
    preview.onerror = () => {
      this.previewEl = null;
      onEnded?.();
    };
    this.previewEl = preview;
    void preview.play().catch(() => {
      this.previewEl = null;
      onEnded?.();
    });
    return true;
  }

  private getAudioCtx(): AudioContext | null {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      if (!this.audioCtx) {
        this.audioCtx = new Ctx();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private playNormalClick(volume = 0.5) {
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = Math.max(0.15, Math.min(1, volume));

    // Crisp dry mechanical push-button click (short filtered noise transient + muted body tap)
    const bufferSize = Math.floor(ctx.sampleRate * 0.016);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 2.8);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, now);
    bp.Q.setValueAtTime(1.4, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.24 * scale, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
    noise.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.018);

    // Subtle tactile plastic switch body knock
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(220, now);
    body.frequency.exponentialRampToValueAtTime(95, now + 0.014);
    bodyGain.gain.setValueAtTime(0.14 * scale, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    body.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.02);
  }

  playSfx(name: SfxName, volume = 0.65) {
    if (!this.soundEnabled) return;
    this.unlocked = true;
    if (name === 'button' || name === 'tap') {
      this.playNormalClick(volume);
      return;
    }
    if (name === 'mismatch' || name === 'fail') {
      this.playSoftKnock(volume);
      return;
    }
    if (name === 'match') {
      this.playCasinoCoinChime(volume);
      return;
    }
    if (name === 'victory') {
      this.playCasinoJackpot(volume);
      return;
    }
    if (name === 'fireworks') {
      this.playCoinCascade(volume);
      return;
    }
    const src = SFX_PATHS[name];
    let pool = this.sfxPool.get(src);
    if (!pool) {
      pool = [];
      this.sfxPool.set(src, pool);
    }
    let player = pool.find((el) => el.paused || el.ended);
    if (!player) {
      if (pool.length < 4) {
        player = new Audio(src);
        pool.push(player);
      } else {
        player = pool[0];
        player.currentTime = 0;
      }
    } else {
      player.currentTime = 0;
    }
    player.volume = volume;
    void player.play().catch(() => {});
  }

  private playSoftKnock(volume = 0.5) {
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = Math.max(0.2, Math.min(1, volume));

    // Polite double muted casino wood knock (no harsh buzzer)
    [0, 0.095].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const f = i === 0 ? 195 : 152;
      osc.frequency.setValueAtTime(f, now + offset);
      osc.frequency.exponentialRampToValueAtTime(f * 0.62, now + offset + 0.06);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.18 * scale, now + offset + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.07);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.08);
    });
  }

  private playCasinoCoinChime(volume = 0.6) {
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = Math.max(0.2, Math.min(1, volume));

    // Subtle classic 3-note warm brass chime
    const notes = [880, 1174.66, 1760];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      overtone.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      overtone.frequency.setValueAtTime(freq * 2.003, t);
      const otGain = ctx.createGain();
      otGain.gain.setValueAtTime(0.25, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.16 * scale, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain);
      overtone.connect(otGain);
      otGain.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.38);
      overtone.stop(t + 0.38);
    });
  }

  private playCoinCascade(volume = 0.55) {
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = Math.max(0.2, Math.min(1, volume));

    // Realistic silver coin tray clinks
    for (let i = 0; i < 8; i++) {
      const t = now + i * 0.065 + Math.random() * 0.025;
      const base = 3100 + Math.random() * 1900;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc2.frequency.setValueAtTime(base * 1.48, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.055 * scale * (1 - i * 0.06), t + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11 + Math.random() * 0.05);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + 0.18);
      osc2.stop(t + 0.18);
    }
  }

  private playCasinoJackpot(volume = 0.7) {
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = Math.max(0.2, Math.min(1, volume));

    // Classic Vegas 3-reel brass bell ding-ding-ding + coin tray cascade
    const rings = [0, 0.095, 0.19, 0.285, 0.42];
    const pitches = [1567.98, 1567.98, 1975.53, 1975.53, 2349.32]; // G6 G6 B6 B6 D7
    rings.forEach((delay, idx) => {
      const t = now + delay;
      const f = pitches[idx];
      const dur = idx === rings.length - 1 ? 0.85 : 0.34;
      const carrier = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const harmGain = ctx.createGain();
      const gain = ctx.createGain();

      carrier.type = 'sine';
      harmonic.type = 'sine';
      carrier.frequency.setValueAtTime(f, t);
      harmonic.frequency.setValueAtTime(f * 2.756, t); // Metallic bell partial
      harmGain.gain.setValueAtTime(0.28, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime((idx === rings.length - 1 ? 0.2 : 0.15) * scale, t + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      carrier.connect(gain);
      harmonic.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(ctx.destination);

      carrier.start(t);
      harmonic.start(t);
      carrier.stop(t + dur + 0.02);
      harmonic.stop(t + dur + 0.02);
    });

    // Layer subtle coin payouts right after the bells start
    window.setTimeout(() => this.playCoinCascade(scale * 0.85), 140);
  }

  private activeVoiceEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;

  stopPoseVoice() {
    if (this.activeVoiceEl) {
      this.activeVoiceEl.pause();
      this.activeVoiceEl.currentTime = 0;
      this.activeVoiceEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis errors
      }
    }
  }

  playPoseVoice(
    _slotIndex: number,
    customUrl?: string | null,
    _defaultPhrase?: string
  ) {
    if (!this.soundEnabled) return;
    this.unlocked = true;
    this.stopPoseVoice();

    // Only play a voice clip if a custom audio file or mic recording was explicitly uploaded in Backstage Studio
    if (!customUrl) {
      return;
    }

    const prevMusicVol = this.musicVolume;
    if (this.musicEl) {
      this.musicEl.volume = Math.min(prevMusicVol, 0.12);
    }
    const restoreMusic = () => {
      if (this.musicEl) {
        this.musicEl.volume = this.musicVolume;
      }
    };

    const voice = new Audio(customUrl);
    voice.volume = 0.95;
    voice.onended = restoreMusic;
    voice.onerror = restoreMusic;
    this.activeVoiceEl = voice;
    void voice.play().catch(() => {
      restoreMusic();
    });
  }

  playSlotSpinTick() {
    if (!this.soundEnabled) return;
    this.unlocked = true;
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Subtle mechanical reel ratchet tick (soft bandpass noise pawl)
    const bufferSize = Math.floor(ctx.sampleRate * 0.011);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 3.0);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1180 + Math.random() * 190, now);
    bp.Q.setValueAtTime(2.6, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
    noise.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.014);
  }

  playSlotReelStop(reelIndex: number) {
    if (!this.soundEnabled) return;
    this.unlocked = true;
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Weighted physical stepper-motor drum clunk + crisp latch snap
    const baseFreq = 112 + reelIndex * 18;
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(baseFreq * 1.45, now);
    thud.frequency.exponentialRampToValueAtTime(baseFreq * 0.44, now + 0.075);
    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.exponentialRampToValueAtTime(0.32, now + 0.004);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.1);

    // Crisp mechanical detent click layered on top
    const bufferSize = Math.floor(ctx.sampleRate * 0.022);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.5);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450 + reelIndex * 160, now);
    bp.Q.setValueAtTime(1.8, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.025);
  }

  playSlotBetClick() {
    if (!this.soundEnabled) return;
    this.unlocked = true;
    this.playNormalClick(0.5);
  }

  playCashRegisterChaChing() {
    if (!this.soundEnabled) return;
    this.unlocked = true;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx.state === 'suspended') void this.audioCtx.resume();
      const ctx = this.audioCtx;
      const now = ctx.currentTime;

      // 1) Crisp mechanical cash drawer latch ("cha-")
      const bufferSize = Math.floor(ctx.sampleRate * 0.075);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, now);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.22, now + 0.006);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      noise.connect(hp);
      hp.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.08);

      // 2) Dual shimmering brass bell chime ("-ching!")
      const bells: Array<{ freq: number; delay: number; peak: number; dur: number }> = [
        { freq: 1318.51, delay: 0.055, peak: 0.16, dur: 0.55 }, // E6
        { freq: 1975.53, delay: 0.075, peak: 0.14, dur: 0.65 }, // B6
        { freq: 2637.02, delay: 0.095, peak: 0.15, dur: 0.8 },  // E7
        { freq: 3951.07, delay: 0.115, peak: 0.07, dur: 0.55 }, // B7 sparkle
      ];
      for (const b of bells) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(b.freq, now + b.delay);
        gain.gain.setValueAtTime(0.0001, now + b.delay);
        gain.gain.exponentialRampToValueAtTime(b.peak, now + b.delay + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + b.delay + b.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + b.delay);
        osc.stop(now + b.delay + b.dur + 0.02);
      }
    } catch {
      // Ignore Web Audio errors
    }
  }
}

export const audioManager = new EgyptAudioManager();
