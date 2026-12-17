import { SoundSettings } from '../types/pottery';

class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private lastSculptAt = 0;
  private lastBrushAt = 0;
  private noteIndex = 0;
  private settings: SoundSettings = {
    masterVolume: 0.8,
    musicEnabled: true,
    musicVolume: 0.45,
    sfxEnabled: true,
    wheelSoundEnabled: true,
    hapticsEnabled: true,
    graphicsQuality: 'high',
    optionalInterstitials: true,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public applySettings(next: SoundSettings) {
    this.settings = next;
    if (!next.musicEnabled || next.masterVolume === 0) {
      this.stopMusic();
    }
  }

  public unlockAndStartMusic() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.settings.musicEnabled && this.musicTimer === null) {
      this.startAmbientLoop();
    }
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startAmbientLoop() {
    if (this.musicTimer !== null) return;
    // Relaxing pentatonic harp & pad progression (C major / A minor warm pentatonic)
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0];
    const playStep = () => {
      if (!this.settings.musicEnabled || this.settings.masterVolume <= 0.01) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const vol = this.settings.masterVolume * this.settings.musicVolume * 0.06;
      const freq = scale[this.noteIndex % scale.length];
      this.noteIndex += 1;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 2.25);

      // Subtle warm bass pad every 4th note
      if (this.noteIndex % 4 === 1) {
        const pad = ctx.createOscillator();
        const padGain = ctx.createGain();
        pad.type = 'triangle';
        pad.frequency.setValueAtTime(freq * 0.5, ctx.currentTime);
        padGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        padGain.gain.linearRampToValueAtTime(vol * 0.5, ctx.currentTime + 0.6);
        padGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3.8);
        pad.connect(padGain);
        padGain.connect(ctx.destination);
        pad.start();
        pad.stop(ctx.currentTime + 3.9);
      }
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 1450);
  }

  public triggerHaptic(ms = 8) {
    if (!this.settings.hapticsEnabled) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore unsupported browsers
      }
    }
  }

  public playClaySculpt(intensity = 0.5, isWet = false) {
    const now = performance.now();
    if (now - this.lastSculptAt < 90) return;
    this.lastSculptAt = now;

    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const vol = this.settings.masterVolume * (isWet ? 0.045 : 0.032);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isWet ? 'triangle' : 'sine';
    const base = isWet ? 180 + intensity * 120 : 105 + intensity * 65;
    osc.frequency.setValueAtTime(base, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(base * 0.78, ctx.currentTime + 0.075);

    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);

    if (this.settings.wheelSoundEnabled) {
      const hum = ctx.createOscillator();
      const hGain = ctx.createGain();
      hum.type = 'sine';
      hum.frequency.setValueAtTime(64, ctx.currentTime);
      hGain.gain.setValueAtTime(this.settings.masterVolume * 0.018, ctx.currentTime);
      hGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);
      hum.connect(hGain);
      hGain.connect(ctx.destination);
      hum.start();
      hum.stop(ctx.currentTime + 0.12);
    }
  }

  public playWaterSplash() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.Q.setValueAtTime(1.8, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.settings.masterVolume * 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playPaintStroke() {
    const now = performance.now();
    if (now - this.lastBrushAt < 105) return;
    this.lastBrushAt = now;
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(680, ctx.currentTime + 0.055);
    gain.gain.setValueAtTime(this.settings.masterVolume * 0.025, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
  }

  public playStampChime() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.triggerHaptic(10);
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = ctx.currentTime + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(this.settings.masterVolume * 0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playKilnIgnition() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(72, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(124, ctx.currentTime + 0.9);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, ctx.currentTime);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(this.settings.masterVolume * 0.06, ctx.currentTime + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.25);
  }

  public playGavelHammer(knocks = 2) {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    for (let k = 0; k < knocks; k++) {
      const start = ctx.currentTime + k * 0.16;
      this.triggerHaptic(18);

      // Hardwood thud body
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(240, start);
      bodyOsc.frequency.exponentialRampToValueAtTime(86, start + 0.085);
      bodyGain.gain.setValueAtTime(0.0001, start);
      bodyGain.gain.linearRampToValueAtTime(this.settings.masterVolume * 0.18, start + 0.006);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(ctx.destination);
      bodyOsc.start(start);
      bodyOsc.stop(start + 0.12);

      // Crisp wooden mallet click transient
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'sine';
      clickOsc.frequency.setValueAtTime(1180, start);
      clickOsc.frequency.exponentialRampToValueAtTime(320, start + 0.032);
      clickGain.gain.setValueAtTime(this.settings.masterVolume * 0.12, start);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.038);
      clickOsc.connect(clickGain);
      clickGain.connect(ctx.destination);
      clickOsc.start(start);
      clickOsc.stop(start + 0.045);

      // Acoustic wooden strike burst
      const bufSize = Math.floor(ctx.sampleRate * 0.045);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.25));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1550, start);
      bp.Q.setValueAtTime(2.2, start);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(this.settings.masterVolume * 0.14, start);
      nGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(start);
    }
  }

  public playCrowdMurmur() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const dur = 0.85;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      // Modulate noise slightly like overlapping crowd chatter
      const t = i / ctx.sampleRate;
      const chatterEnv = 0.65 + 0.35 * Math.sin(t * 28) * Math.cos(t * 17);
      data[i] = (Math.random() * 2 - 1) * chatterEnv;
    }

    // Layered human vocal formants (380Hz, 780Hz, 1380Hz) for realistic room chatter
    [
      { freq: 380, q: 3.2, vol: 0.042 },
      { freq: 780, q: 2.8, vol: 0.036 },
      { freq: 1380, q: 3.5, vol: 0.022 },
    ].forEach((band, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(band.freq, ctx.currentTime);
      filter.frequency.linearRampToValueAtTime(band.freq * (idx % 2 === 0 ? 1.12 : 0.9), ctx.currentTime + dur);
      filter.Q.setValueAtTime(band.q, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(this.settings.masterVolume * band.vol, ctx.currentTime + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    });
  }

  public playCrowdApplause() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const dur = 1.25;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.pow(Math.random(), 0.7);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1250, ctx.currentTime);
    filter.Q.setValueAtTime(1.1, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(this.settings.masterVolume * 0.085, ctx.currentTime + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  public playAuctionTick() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.triggerHaptic(6);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.045);

    gain.gain.setValueAtTime(this.settings.masterVolume * 0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  }

  public playSuccessChord() {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.triggerHaptic(16);
    [329.63, 415.3, 493.88, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = ctx.currentTime + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(this.settings.masterVolume * 0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }
}

export const soundEngine = new StudioAudioEngine();
