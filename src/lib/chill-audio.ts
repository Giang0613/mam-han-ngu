export type ChillSoundscape = 'off' | 'rain' | 'breeze' | 'chimes';

export type ChillAudioState = {
  mode: ChillSoundscape;
  volume: number;
};

type Listener = () => void;

const PENTATONIC_FREQS = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

function clampVolume(value: number) {
  if (!Number.isFinite(value)) return 0.35;
  return Math.min(1, Math.max(0.05, value));
}

function createPinkNoiseBuffer(ctx: AudioContext, seconds = 4) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const output = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
      output[i] = sample;
    }

    // Crossfade start and end briefly so the noise buffer loops without clicks.
    const fadeSamples = Math.min(2048, Math.floor(length / 8));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const head = output[i];
      const tail = output[length - fadeSamples + i];
      output[i] = head * t + tail * (1 - t);
    }
  }

  return buffer;
}

class ChillAudioController {
  private state: ChillAudioState = { mode: 'off', volume: 0.35 };
  private listeners = new Set<Listener>();
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: Array<{ stop: () => void }> = [];
  private chimeTimer: number | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  getState(): ChillAudioState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        /* Ignore autoplay resume rejection when triggered off-gesture. */
      });
    }
    return this.ctx;
  }

  private teardownGraph() {
    if (this.chimeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    for (const source of this.activeSources) {
      try {
        source.stop();
      } catch {
        /* Already stopped. */
      }
    }
    this.activeSources = [];
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        /* Ignore already-disconnected nodes. */
      }
    }
    this.activeNodes = [];
  }

  private startRain(ctx: AudioContext, destination: GainNode) {
    if (!this.noiseBuffer) {
      this.noiseBuffer = createPinkNoiseBuffer(ctx, 4);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 1350;
    warmth.Q.value = 0.65;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.12;

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 220;

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.52;

    lfo.connect(lfoGain);
    lfoGain.connect(warmth.frequency);
    noise.connect(warmth);
    warmth.connect(bedGain);
    bedGain.connect(destination);

    noise.start();
    lfo.start();
    this.activeSources.push(noise, lfo);
    this.activeNodes.push(noise, warmth, lfo, lfoGain, bedGain);
  }

  private startBreeze(ctx: AudioContext, destination: GainNode) {
    if (!this.noiseBuffer) {
      this.noiseBuffer = createPinkNoiseBuffer(ctx, 4);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 390;
    band.Q.value = 2.6;

    const sweepLfo = ctx.createOscillator();
    sweepLfo.type = 'sine';
    sweepLfo.frequency.value = 0.07;

    const sweepGain = ctx.createGain();
    sweepGain.gain.value = 175;

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.72;

    sweepLfo.connect(sweepGain);
    sweepGain.connect(band.frequency);
    noise.connect(band);
    band.connect(bedGain);
    bedGain.connect(destination);

    noise.start();
    sweepLfo.start();
    this.activeSources.push(noise, sweepLfo);
    this.activeNodes.push(noise, band, sweepLfo, sweepGain, bedGain);
  }

  private startChimes(ctx: AudioContext, destination: GainNode) {
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = 2200;
    toneFilter.Q.value = 0.7;
    toneFilter.connect(destination);
    this.activeNodes.push(toneFilter);

    let lastIndex = -1;
    const pluck = () => {
      if (this.state.mode !== 'chimes' || !this.ctx) return;

      let nextIndex = Math.floor(Math.random() * PENTATONIC_FREQS.length);
      if (nextIndex === lastIndex) {
        nextIndex = (nextIndex + 2) % PENTATONIC_FREQS.length;
      }
      lastIndex = nextIndex;
      const freq = PENTATONIC_FREQS[nextIndex];
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now);

      const env1 = ctx.createGain();
      env1.gain.setValueAtTime(0.0001, now);
      env1.gain.linearRampToValueAtTime(0.22, now + 0.025);
      env1.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

      const env2 = ctx.createGain();
      env2.gain.setValueAtTime(0.0001, now);
      env2.gain.linearRampToValueAtTime(0.055, now + 0.018);
      env2.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

      osc1.connect(env1);
      osc2.connect(env2);
      env1.connect(toneFilter);
      env2.connect(toneFilter);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 3.3);
      osc2.stop(now + 1.6);

      if (typeof window !== 'undefined') {
        const delayMs = 2800 + Math.random() * 2400;
        this.chimeTimer = window.setTimeout(pluck, delayMs);
      }
    };

    pluck();
  }

  setMode(mode: ChillSoundscape) {
    if (this.state.mode === mode) return;
    this.state = { ...this.state, mode };

    if (mode === 'off') {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0, now, 0.12);
      }
      this.teardownGraph();
      this.emit();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      this.state = { ...this.state, mode: 'off' };
      this.emit();
      return;
    }

    this.teardownGraph();

    if (mode === 'rain') this.startRain(ctx, this.masterGain);
    else if (mode === 'breeze') this.startBreeze(ctx, this.masterGain);
    else this.startChimes(ctx, this.masterGain);

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.state.volume, now, 0.35);
    this.emit();
  }

  setVolume(volume: number) {
    const nextVolume = clampVolume(volume);
    if (nextVolume === this.state.volume) return;
    this.state = { ...this.state, volume: nextVolume };
    if (this.ctx && this.masterGain && this.state.mode !== 'off') {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(nextVolume, now, 0.08);
    }
    this.emit();
  }
}

export const chillAudio = new ChillAudioController();
