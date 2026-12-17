// Background theme audio player + subtle Web Audio transition cues.
// Starts muted by default and plays /audio/theme.mp3 only inside story reels.

const THEME_SRC = '/audio/theme.mp3';
const TARGET_VOLUME = 0.18;
const DUCK_VOLUME = 0.085;

class WrappedSoundEngine {
  private ctx: AudioContext | null = null;
  private audio: HTMLAudioElement | null = null;
  private musicGain: GainNode | null = null;
  private mediaBound = false;
  private enabled = false;
  private storyActive = false;
  private visibilityBound = false;
  private listeners = new Set<(enabled: boolean) => void>();

  public isEnabled(): boolean {
    return this.enabled;
  }

  public subscribe(fn: (enabled: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  private bindVisibility(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!this.audio) return;
      if (document.hidden) {
        if (!this.audio.paused) this.audio.pause();
        if (this.ctx && this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
      } else if (this.enabled && this.storyActive) {
        if (this.ctx && this.ctx.state === 'suspended') {
          void this.ctx.resume().catch(() => {});
        }
        void this.audio.play().catch(() => {});
      }
    });
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    this.bindVisibility();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    this.bindVisibility();
    if (!this.audio) {
      const el = new Audio(THEME_SRC);
      el.loop = true;
      el.preload = 'none';
      el.crossOrigin = 'anonymous';
      el.setAttribute('playsinline', '');
      el.volume = TARGET_VOLUME;
      this.audio = el;
    }
    const ctx = this.ensureContext();
    if (ctx && !this.mediaBound && this.audio) {
      try {
        const source = ctx.createMediaElementSource(this.audio);
        const gain = ctx.createGain();
        gain.gain.value = 0.001;
        source.connect(gain);
        gain.connect(ctx.destination);
        this.musicGain = gain;
        this.mediaBound = true;
        this.audio.volume = 1;
      } catch {
        this.audio.volume = TARGET_VOLUME;
      }
    }
    return this.audio;
  }

  private startPlayback(): void {
    if (!this.enabled || !this.storyActive) return;
    const ctx = this.ensureContext();
    const audio = this.ensureAudio();
    if (!audio) return;
    if (ctx && this.musicGain) {
      const now = ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(Math.max(0.001, this.musicGain.gain.value), now);
      this.musicGain.gain.linearRampToValueAtTime(TARGET_VOLUME, now + 0.45);
    } else {
      audio.volume = TARGET_VOLUME;
    }
    if (audio.paused) {
      void audio.play().catch(() => {});
    }
  }

  private stopPlayback(suspendCtx = false): void {
    const audio = this.audio;
    const ctx = this.ctx;
    if (ctx && this.musicGain) {
      const now = ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }
    if (audio) {
      window.setTimeout(() => {
        if ((!this.enabled || !this.storyActive) && !audio.paused) {
          audio.pause();
        }
      }, 180);
    }
    if (suspendCtx && ctx && ctx.state === 'running') {
      window.setTimeout(() => {
        if (!this.enabled && ctx.state === 'running') {
          void ctx.suspend().catch(() => {});
        }
      }, 200);
    }
  }

  public enterStory(): void {
    this.storyActive = true;
    if (this.enabled) {
      this.startPlayback();
    }
  }

  public leaveStory(): void {
    this.storyActive = false;
    this.stopPlayback(false);
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    if (val) {
      this.ensureContext();
      if (this.storyActive) {
        this.startPlayback();
      }
    } else {
      this.stopPlayback(true);
    }
    this.emit();
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    if (this.enabled) {
      this.playTap();
    }
    return this.enabled;
  }

  public unlock(): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (this.storyActive) {
      this.startPlayback();
    }
  }

  private duckMusic(durationSec: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || !this.enabled || !this.storyActive) return;
    const now = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(DUCK_VOLUME, now, 0.04);
    this.musicGain.gain.setTargetAtTime(TARGET_VOLUME, now + durationSec, 0.18);
  }

  public playTap(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.055);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playSlideAdvance(slideIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const roots = [523.25, 587.33, 659.25, 783.99, 880.0, 698.46];
    const base = roots[slideIndex % roots.length];
    [base, base * 1.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.03);
      gain.gain.setValueAtTime(0.0001, now + i * 0.03);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.13 : 0.09, now + i * 0.03 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.03);
      osc.stop(now + i * 0.03 + 0.3);
    });
  }

  public playReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.duckMusic(0.65);
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }
}

export const soundEngine = new WrappedSoundEngine();
