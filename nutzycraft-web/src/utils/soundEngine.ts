type SoundListener = (enabled: boolean) => void;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private unlocked = false;
  private listeners = new Set<SoundListener>();
  private lastBounceAt = 0;
  private lastHoverAt = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockOnce = () => {
        this.unlock();
        if (this.unlocked) {
          window.removeEventListener('pointerdown', unlockOnce, true);
          window.removeEventListener('keydown', unlockOnce, true);
          window.removeEventListener('touchstart', unlockOnce, true);
        }
      };
      window.addEventListener('pointerdown', unlockOnce, { capture: true, passive: true });
      window.addEventListener('keydown', unlockOnce, { capture: true, passive: true });
      window.addEventListener('touchstart', unlockOnce, { capture: true, passive: true });
    }
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Master bus with gentle limiter so overlapping sounds feel rich and never clip
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
      compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(4, this.ctx.currentTime);

      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.9, this.ctx.currentTime);

      master.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.masterGain = master;
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.getOrCreateContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        this.unlocked = true;
      }).catch(() => {});
    } else if (ctx.state === 'running') {
      this.unlocked = true;
    }
  }

  /**
   * Executes a synth callback safely only after AudioContext is running
   * (prevents macOS Chrome from dropping short sounds while waking from suspended state).
   */
  private withRunningContext(fn: (ctx: AudioContext, dest: AudioNode) => void): void {
    if (!this.enabled) return;
    const ctx = this.getOrCreateContext();
    const dest = this.masterGain;
    if (!ctx || !dest) return;

    if (ctx.state === 'running') {
      fn(ctx, dest);
      return;
    }

    ctx
      .resume()
      .then(() => {
        this.unlocked = true;
        if (this.enabled && ctx.state === 'running') {
          fn(ctx, dest);
        }
      })
      .catch(() => {});
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.playEnableChime();
    }
    this.listeners.forEach((cb) => cb(this.enabled));
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  public subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener);
    listener(this.enabled);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Warm 2-note droplet chime when turning sound ON */
  public playEnableChime(): void {
    this.withRunningContext((ctx, dest) => {
      const now = ctx.currentTime;
      const notes = [523.25, 783.99]; // C5 -> G5
      notes.forEach((freq, i) => {
        const start = now + i * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.03, start + 0.12);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.24, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(start);
        osc.stop(start + 0.2);
      });
    });
  }

  /** Crisp tactile droplet UI click: 680Hz -> 340Hz sine over 65ms */
  public playClick(): void {
    this.withRunningContext((ctx, dest) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.058);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.08);
    });
  }

  /** Ultra-soft hover droplet tick (throttled so sweeping across cards feels buttery) */
  public playHover(): void {
    const perfNow = performance.now();
    if (perfNow - this.lastHoverAt < 90) return;
    this.lastHoverAt = perfNow;

    this.withRunningContext((ctx, dest) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.045);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.06);
    });
  }

  /** Pitched tactile wooden slider detent: 280 + ratio * 460 Hz */
  public playTick(ratio: number): void {
    this.withRunningContext((ctx, dest) => {
      const clamped = Math.max(0, Math.min(1, ratio));
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280 + clamped * 460, now);
      osc.frequency.exponentialRampToValueAtTime(220 + clamped * 380, now + 0.036);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.05);
    });
  }

  /** Lush filtered air swoosh + soft sub-pop for Hero carousel & project card expansion */
  public playWhoosh(): void {
    this.withRunningContext((ctx, dest) => {
      const now = ctx.currentTime;
      const duration = 0.19;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.4, now);
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1650, now + duration);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.24, now + 0.045);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(dest);
      noise.start(now);
      noise.stop(now + duration + 0.01);

      // Pair with a soft upward droplet pitch for tactile weight
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);

      oscGain.gain.setValueAtTime(0.001, now);
      oscGain.gain.linearRampToValueAtTime(0.16, now + 0.015);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(oscGain);
      oscGain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    });
  }

  /** Juicy bubble pop for mascot pokes, absorbed pills, and FAQ hops */
  public playPop(): void {
    this.withRunningContext((ctx, dest) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.075);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.1);
    });
  }

  /** Warm rubbery Matter.js collision thump: 170Hz -> 58Hz over 95ms */
  public playBounce(speed: number): void {
    const perfNow = performance.now();
    if (perfNow - this.lastBounceAt < 55) return;
    this.lastBounceAt = perfNow;

    this.withRunningContext((ctx, dest) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const peakGain = Math.max(0.06, Math.min(0.34, speed * 0.038));

      osc.type = 'sine';
      osc.frequency.setValueAtTime(170, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.09);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    });
  }
}

export const soundEngine = new SoundEngine();
