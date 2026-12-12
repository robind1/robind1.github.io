export interface AudioState {
  playing: boolean;
  elapsedSeconds: number;
  trackTitle: string;
  trackSubtitle: string;
}

/**
 * Self-contained Web Audio API ambient Rhodes/pad synthesizer.
 * Zero external audio files required.
 */
export class StudioAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private chordTimer: number | null = null;
  private tickTimer: number | null = null;
  private playing = false;
  private elapsedSeconds = 0;
  private chordIndex = 0;
  private onStateChange?: (state: AudioState) => void;

  // Warm lo-fi seventh chord voicings (Hz)
  private readonly chords: number[][] = [
    [220.0, 261.63, 329.63, 392.0], // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [130.81, 196.0, 246.94, 329.63], // Cmaj7
    [164.81, 246.94, 293.66, 392.0], // Em7
  ];

  constructor(onStateChange?: (state: AudioState) => void) {
    this.onStateChange = onStateChange;
  }

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 950;
      this.filter.Q.value = 0.7;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    return true;
  }

  private startVinylWarmth(): void {
    if (!this.ctx || !this.filter || this.noiseNode) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft brown/pink warmth
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.12;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = 0.04;

    noise.connect(noiseGain);
    noiseGain.connect(this.filter);
    noise.start();
    this.noiseNode = noise;
  }

  private playChord(): void {
    if (!this.ctx || !this.filter || !this.playing) return;
    const now = this.ctx.currentTime;
    const notes = this.chords[this.chordIndex % this.chords.length];
    this.chordIndex++;

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.filter) return;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 1.5) * 3.5, now);

      const start = now + idx * 0.06;
      const peak = idx === 0 ? 0.14 : 0.085;
      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.exponentialRampToValueAtTime(peak, start + 0.45);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, start + 3.9);

      osc.connect(noteGain);
      noteGain.connect(this.filter);

      osc.start(start);
      osc.stop(start + 4.0);
    });
  }

  public async play(): Promise<boolean> {
    if (!this.ensureContext() || !this.ctx || !this.masterGain) {
      return false;
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.playing = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(this.masterGain.gain.value, 0.0001),
      now
    );
    this.masterGain.gain.exponentialRampToValueAtTime(0.32, now + 0.6);

    this.startVinylWarmth();
    this.playChord();

    if (this.chordTimer === null) {
      this.chordTimer = window.setInterval(() => this.playChord(), 3800);
    }
    if (this.tickTimer === null) {
      this.tickTimer = window.setInterval(() => {
        if (!this.playing) return;
        this.elapsedSeconds++;
        this.emit();
      }, 1000);
    }

    this.emit();
    return true;
  }

  public pause(): void {
    this.playing = false;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(this.masterGain.gain.value, 0.0001),
        now
      );
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    }
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    this.emit();
  }

  public async toggle(): Promise<boolean> {
    if (this.playing) {
      this.pause();
      return false;
    }
    return this.play();
  }

  public getState(): AudioState {
    return {
      playing: this.playing,
      elapsedSeconds: this.elapsedSeconds,
      trackTitle: 'Late Night Sequencer',
      trackSubtitle: 'Procedural Lo-Fi Ambient · Web Audio',
    };
  }

  private emit(): void {
    this.onStateChange?.(this.getState());
  }

  public dispose(): void {
    this.pause();
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
      } catch {
        // ignore if already stopped
      }
      this.noiseNode = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
