import { AudioSettings } from '../types/shorts';

// Playful C-major pentatonic kids melody notes (Hz)
const MELODY_NOTES = [
  523.25, // C5
  659.25, // E5
  783.99, // G5
  659.25, // E5
  587.33, // D5
  659.25, // E5
  523.25, // C5
  0,      // rest
  523.25, // C5
  659.25, // E5
  783.99, // G5
  880.00, // A5
  783.99, // G5
  659.25, // E5
  587.33, // D5
  0,      // rest
];

const BASS_NOTES = [
  261.63, // C4
  0,
  196.00, // G3
  0,
  220.00, // A3
  0,
  174.61, // F3
  0,
  261.63, // C4
  0,
  196.00, // G3
  0,
  174.61, // F3
  0,
  196.00, // G3
  0,
];

const LAND_CHIMES = [523.25, 587.33, 659.25, 783.99, 1046.5];

export class KidsAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private customGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;

  private musicTimer: number | null = null;
  private stepIdx = 0;
  private customBuffer: AudioBuffer | null = null;
  private customSource: AudioBufferSourceNode | null = null;
  private lastCustomUrl: string | null = null;

  private settings: AudioSettings = {
    musicEnabled: true,
    musicVolume: 0.45,
    musicTempo: 'normal',
    sfxEnabled: true,
    sfxVolume: 0.75,
    voicePreviewEnabled: false,
    customAudioName: null,
    customAudioUrl: null,
    customAudioVolume: 0.8,
  };

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.settings.musicEnabled
        ? this.settings.musicVolume
        : 0;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.settings.sfxEnabled
        ? this.settings.sfxVolume
        : 0;

      this.customGain = this.ctx.createGain();
      this.customGain.gain.value = this.settings.customAudioVolume;

      this.streamDest = this.ctx.createMediaStreamDestination();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.customGain.connect(this.masterGain);

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.streamDest);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getRecordingAudioTrack(): MediaStreamTrack | null {
    this.ensureContext();
    const tracks = this.streamDest?.stream.getAudioTracks() ?? [];
    return tracks[0] ?? null;
  }

  public async updateSettings(next: AudioSettings): Promise<void> {
    this.settings = next;
    if (this.ctx && this.musicGain && this.sfxGain && this.customGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.setTargetAtTime(
        next.musicEnabled ? next.musicVolume : 0,
        now,
        0.04
      );
      this.sfxGain.gain.setTargetAtTime(
        next.sfxEnabled ? next.sfxVolume : 0,
        now,
        0.04
      );
      this.customGain.gain.setTargetAtTime(next.customAudioVolume, now, 0.04);
    }

    if (next.customAudioUrl !== this.lastCustomUrl) {
      this.lastCustomUrl = next.customAudioUrl;
      this.customBuffer = null;
      if (next.customAudioUrl) {
        await this.loadCustomBuffer(next.customAudioUrl);
      }
    }
  }

  private async loadCustomBuffer(url: string): Promise<void> {
    try {
      const ctx = this.ensureContext();
      const res = await fetch(url);
      const arr = await res.arrayBuffer();
      this.customBuffer = await ctx.decodeAudioData(arr);
    } catch {
      this.customBuffer = null;
    }
  }

  public startMusic(muteSpeakers = false): void {
    const ctx = this.ensureContext();
    this.stopMusic();

    if (this.masterGain) {
      this.masterGain.disconnect();
      if (!muteSpeakers) {
        this.masterGain.connect(ctx.destination);
      }
      if (this.streamDest) {
        this.masterGain.connect(this.streamDest);
      }
    }

    if (this.customBuffer && this.customGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.customBuffer;
      src.loop = true;
      src.connect(this.customGain);
      src.start();
      this.customSource = src;
    }

    this.stepIdx = 0;
    const intervalMs = this.settings.musicTempo === 'upbeat' ? 190 : 250;

    const tick = () => {
      if (!this.ctx || !this.musicGain) return;
      if (!this.settings.musicEnabled) return;

      const idx = this.stepIdx % MELODY_NOTES.length;
      const mel = MELODY_NOTES[idx];
      const bass = BASS_NOTES[idx];
      const now = this.ctx.currentTime;

      if (mel > 0) {
        this.playMarimbaTone(mel, now, 0.19, 0.24);
      }
      if (bass > 0) {
        this.playWarmBass(bass, now, 0.26, 0.16);
      }
      this.stepIdx++;
    };

    tick();
    this.musicTimer = window.setInterval(tick, intervalMs);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.customSource) {
      try {
        this.customSource.stop();
        this.customSource.disconnect();
      } catch {
        // ignore already stopped
      }
      this.customSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  private playMarimbaTone(
    freq: number,
    startTime: number,
    duration: number,
    peak: number
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(peak * 0.25, startTime);
    overGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.5);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.02);
    overtone.stop(startTime + duration + 0.02);
  }

  private playWarmBass(
    freq: number,
    startTime: number,
    duration: number,
    peak: number
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public playPop(): void {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playLand(stepIndex: number): void {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;

    const now = ctx.currentTime;
    const freq = LAND_CHIMES[stepIndex % LAND_CHIMES.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.36, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playSuccess(): void {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.37);
    });
  }

  public speakPreview(text: string, allowSpeech: boolean): void {
    if (!allowSpeech || !this.settings.voicePreviewEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'pt-BR';
      utter.rate = 1.08;
      utter.pitch = 1.25;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis restrictions
    }
  }
}
