import {
  DEFAULT_SECRET_TIP_CHAPTERS,
  type SecretTipAudioSlot,
  type SecretTipChapterDef,
} from './creatorConfigStore';

export interface SecretTipsSnapshot {
  chapters: SecretTipChapterDef[];
  audioMap: Record<string, SecretTipAudioSlot>;
  activeIndex: number;
  playing: boolean;
  elapsedSec: number;
  durationSec: number;
  speed: 1 | 1.25 | 1.5 | 2;
  hasRealAudio: boolean;
}

type Listener = (snapshot: SecretTipsSnapshot) => void;

class SecretTipsBackgroundPlayer {
  private audioEl: HTMLAudioElement | null = null;
  private chapters: SecretTipChapterDef[] = [...DEFAULT_SECRET_TIP_CHAPTERS];
  private audioMap: Record<string, SecretTipAudioSlot> = {};
  private activeIndex = 0;
  private playing = false;
  private elapsedSec = 0;
  private speed: 1 | 1.25 | 1.5 | 2 = 1;
  private simTimer: number | null = null;
  private listeners = new Set<Listener>();
  private currentAudioSrc: string | null = null;

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'metadata';
      el.addEventListener('timeupdate', () => {
        if (!this.audioEl) return;
        this.elapsedSec = this.audioEl.currentTime || 0;
        this.emit();
      });
      el.addEventListener('ended', () => {
        this.handleChapterEnded();
      });
      el.addEventListener('pause', () => {
        if (this.currentAudioSrc && this.playing && this.audioEl?.ended === false) {
          // Reflect OS / lock-screen pause cleanly
          this.playing = false;
          this.updateMediaSessionPlaybackState();
          this.emit();
        }
      });
      el.addEventListener('play', () => {
        if (this.currentAudioSrc) {
          this.playing = true;
          this.updateMediaSessionPlaybackState();
          this.emit();
        }
      });
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private getActiveChapter(): SecretTipChapterDef {
    return this.chapters[this.activeIndex] || this.chapters[0] || DEFAULT_SECRET_TIP_CHAPTERS[0];
  }

  private getActiveAudioSlot(): SecretTipAudioSlot | undefined {
    const ch = this.getActiveChapter();
    return this.audioMap[ch.id];
  }

  private getActiveDurationSec(): number {
    const slot = this.getActiveAudioSlot();
    if (slot?.objectUrl && slot.durationSec > 0) return slot.durationSec;
    return this.getActiveChapter().durationSec || 180;
  }

  private stopSimTimer() {
    if (this.simTimer !== null) {
      window.clearInterval(this.simTimer);
      this.simTimer = null;
    }
  }

  private startSimTimer() {
    this.stopSimTimer();
    this.simTimer = window.setInterval(() => {
      const dur = this.getActiveDurationSec();
      const next = this.elapsedSec + this.speed;
      if (next >= dur) {
        this.handleChapterEnded();
      } else {
        this.elapsedSec = next;
        this.emit();
      }
    }, 1000);
  }

  private handleChapterEnded() {
    if (this.activeIndex < this.chapters.length - 1) {
      this.selectChapter(this.activeIndex + 1, true);
    } else {
      this.pause();
      this.elapsedSec = 0;
      this.emit();
    }
  }

  private syncMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ch = this.getActiveChapter();
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `Ch. ${ch.number}: ${ch.title}`,
        artist: 'MODESTY MATCH 3 · Secret Tips',
        album: 'Founder Training (Drive Mode)',
      });
      navigator.mediaSession.setActionHandler('play', () => this.play());
      navigator.mediaSession.setActionHandler('pause', () => this.pause());
      navigator.mediaSession.setActionHandler('seekbackward', () => this.seekBy(-15));
      navigator.mediaSession.setActionHandler('seekforward', () => this.seekBy(15));
      navigator.mediaSession.setActionHandler('previoustrack', () => this.prevChapter());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.nextChapter());
    } catch {
      // Ignore unsupported MediaSession handlers
    }
    this.updateMediaSessionPlaybackState();
  }

  private updateMediaSessionPlaybackState() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = this.playing ? 'playing' : 'paused';
    } catch {
      // Ignore
    }
  }

  setLibrary(chapters: SecretTipChapterDef[], audioMap: Record<string, SecretTipAudioSlot>) {
    this.chapters = chapters.length > 0 ? chapters : [...DEFAULT_SECRET_TIP_CHAPTERS];
    this.audioMap = audioMap;
    if (this.activeIndex >= this.chapters.length) {
      this.activeIndex = Math.max(0, this.chapters.length - 1);
    }
    // If active chapter now has a newly uploaded MP3, keep it ready
    const slot = this.getActiveAudioSlot();
    const el = this.audioEl;
    if (el && slot?.objectUrl && this.currentAudioSrc !== slot.objectUrl) {
      const wasPlaying = this.playing;
      this.stopSimTimer();
      el.src = slot.objectUrl;
      el.playbackRate = this.speed;
      this.currentAudioSrc = slot.objectUrl;
      this.elapsedSec = 0;
      if (wasPlaying) {
        void el.play().catch(() => {});
      }
    } else if (el && !slot?.objectUrl && this.currentAudioSrc) {
      el.pause();
      el.removeAttribute('src');
      this.currentAudioSrc = null;
      if (this.playing) this.startSimTimer();
    }
    this.syncMediaSession();
    this.emit();
  }

  selectChapter(index: number, autoPlay = true) {
    const clamped = Math.max(0, Math.min(this.chapters.length - 1, index));
    this.activeIndex = clamped;
    this.elapsedSec = 0;
    this.stopSimTimer();

    const slot = this.getActiveAudioSlot();
    const el = this.ensureAudioElement();
    if (el && slot?.objectUrl) {
      if (this.currentAudioSrc !== slot.objectUrl) {
        el.src = slot.objectUrl;
        this.currentAudioSrc = slot.objectUrl;
      }
      el.currentTime = 0;
      el.playbackRate = this.speed;
    } else if (el) {
      el.pause();
      el.removeAttribute('src');
      this.currentAudioSrc = null;
    }

    if (autoPlay) {
      this.play();
    } else {
      this.playing = false;
      this.syncMediaSession();
      this.emit();
    }
  }

  play() {
    this.playing = true;
    const slot = this.getActiveAudioSlot();
    if (slot?.objectUrl) {
      this.stopSimTimer();
      const el = this.ensureAudioElement();
      if (el) {
        if (this.currentAudioSrc !== slot.objectUrl) {
          el.src = slot.objectUrl;
          el.currentTime = this.elapsedSec;
          this.currentAudioSrc = slot.objectUrl;
        }
        el.playbackRate = this.speed;
        void el.play().catch(() => {
          // Graceful fallback if autoplay restricted
          this.startSimTimer();
        });
      }
    } else {
      if (this.audioEl) {
        this.audioEl.pause();
        this.audioEl.removeAttribute('src');
        this.currentAudioSrc = null;
      }
      this.startSimTimer();
    }
    this.syncMediaSession();
    this.emit();
  }

  pause() {
    this.playing = false;
    this.stopSimTimer();
    if (this.audioEl && this.currentAudioSrc) {
      this.audioEl.pause();
    }
    this.updateMediaSessionPlaybackState();
    this.emit();
  }

  togglePlay() {
    if (this.playing) this.pause();
    else this.play();
  }

  seekBy(deltaSec: number) {
    const dur = this.getActiveDurationSec();
    const next = Math.max(0, Math.min(dur, this.elapsedSec + deltaSec));
    this.seekTo(next);
  }

  seekTo(targetSec: number) {
    const dur = this.getActiveDurationSec();
    const clamped = Math.max(0, Math.min(dur, targetSec));
    this.elapsedSec = clamped;
    if (this.audioEl && this.currentAudioSrc) {
      try {
        this.audioEl.currentTime = clamped;
      } catch {
        // Ignore seek before metadata loaded
      }
    }
    this.emit();
  }

  cycleSpeed() {
    this.speed =
      this.speed === 1 ? 1.25 : this.speed === 1.25 ? 1.5 : this.speed === 1.5 ? 2 : 1;
    if (this.audioEl) {
      this.audioEl.playbackRate = this.speed;
    }
    this.emit();
  }

  prevChapter() {
    if (this.elapsedSec > 5) {
      this.seekTo(0);
    } else {
      this.selectChapter(Math.max(0, this.activeIndex - 1), this.playing);
    }
  }

  nextChapter() {
    if (this.activeIndex < this.chapters.length - 1) {
      this.selectChapter(this.activeIndex + 1, this.playing);
    }
  }

  getSnapshot(): SecretTipsSnapshot {
    const slot = this.getActiveAudioSlot();
    return {
      chapters: this.chapters,
      audioMap: this.audioMap,
      activeIndex: this.activeIndex,
      playing: this.playing,
      elapsedSec: this.elapsedSec,
      durationSec: this.getActiveDurationSec(),
      speed: this.speed,
      hasRealAudio: Boolean(slot?.objectUrl),
    };
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }
}

export const secretTipsPlayer = new SecretTipsBackgroundPlayer();
