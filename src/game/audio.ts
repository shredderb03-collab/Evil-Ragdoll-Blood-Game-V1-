import type { ElementType } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  public init(): void {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Audio unavailable
    }
  }

  private tone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType = 'sawtooth',
    vol = 0.06,
  ): void {
    if (!this.enabled || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
    } catch {
      // Ignore audio errors
    }
  }

  public noise(dur: number, freq: number, vol = 0.05): void {
    if (!this.enabled || !this.ctx) return;
    try {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = 1.4;
      const gain = this.ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
    } catch {
      // Ignore audio errors
    }
  }

  public splat(): void {
    this.tone(170 + Math.random() * 140, 44, 0.09, 'triangle', 0.055);
    this.noise(0.06, 950 + Math.random() * 450, 0.035);
  }

  public sever(): void {
    this.tone(420, 46, 0.25, 'sawtooth', 0.12);
    this.noise(0.18, 600, 0.08);
  }

  public clang(): void {
    this.tone(980 + Math.random() * 280, 460, 0.11, 'square', 0.038);
  }

  public whoosh(): void {
    this.noise(0.09, 520 + Math.random() * 180, 0.03);
  }

  public twang(): void {
    this.tone(620, 240, 0.13, 'triangle', 0.055);
  }

  public thud(intensity = 0.6): void {
    this.tone(112, 30, 0.11, 'sine', Math.min(0.16, 0.095 * intensity));
  }

  public boom(): void {
    this.tone(145, 22, 0.48, 'sawtooth', 0.16);
    this.noise(0.38, 220, 0.14);
  }

  public pop(): void {
    this.tone(520, 200, 0.08, 'sine', 0.05);
  }

  public heal(): void {
    this.tone(420, 860, 0.3, 'sine', 0.06);
  }

  public elementCast(el: ElementType): void {
    switch (el) {
      case 'fire':
        this.noise(0.24, 420, 0.07);
        this.tone(240, 90, 0.22, 'sawtooth', 0.05);
        break;
      case 'ice':
        this.tone(1280, 2100, 0.18, 'triangle', 0.045);
        this.noise(0.12, 2400, 0.03);
        break;
      case 'water':
        this.noise(0.26, 680, 0.065);
        this.tone(300, 140, 0.22, 'sine', 0.045);
        break;
      case 'sand':
        this.noise(0.3, 1400, 0.07);
        break;
      case 'necromancy':
        this.tone(140, 62, 0.34, 'sawtooth', 0.065);
        break;
      case 'telekinesis':
        this.tone(340, 840, 0.28, 'sine', 0.06);
        this.tone(180, 420, 0.28, 'triangle', 0.035);
        break;
      default:
        break;
    }
  }

  public crateShake(): void {
    this.init();
    this.tone(95, 135, 0.25, 'triangle', 0.06);
    setTimeout(() => this.tone(110, 165, 0.25, 'triangle', 0.07), 260);
    setTimeout(() => this.tone(130, 210, 0.28, 'triangle', 0.085), 540);
    setTimeout(() => this.tone(170, 320, 0.28, 'sawtooth', 0.07), 820);
  }

  public crateOpen(isHighTier: boolean): void {
    this.init();
    this.boom();
    this.tone(330, 495, 0.18, 'triangle', 0.08);
    setTimeout(() => this.tone(495, 660, 0.2, 'triangle', 0.08), 110);
    if (isHighTier) {
      setTimeout(() => this.tone(660, 990, 0.34, 'sine', 0.095), 220);
    }
  }

  public fanfare(): void {
    this.init();
    this.tone(440, 554, 0.14, 'triangle', 0.075);
    setTimeout(() => this.tone(554, 659, 0.16, 'triangle', 0.075), 110);
    setTimeout(() => this.tone(659, 880, 0.28, 'triangle', 0.085), 220);
  }
}

export const AudioEngine = new SoundEngine();
