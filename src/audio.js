/**
 * Procedural Web Audio synthesizer for Ludo Royal.
 * Generates zero-asset tactile sound effects with clean gain envelopes.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('ludo_muted') === 'true';
    this.musicEnabled = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    localStorage.setItem('ludo_muted', String(this.muted));
    if (this.muted) this.stopMusic();
  }

  toggleMusic() {
    if (this.musicEnabled) {
      this.stopMusic();
      return false;
    }
    if (this.muted) this.setMuted(false);
    this.startMusic();
    return true;
  }

  startMusic() {
    if (this.musicTimer) return;
    this.musicEnabled = true;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
    const bass = [130.81, 130.81, 146.83, 196.0];
    const tick = () => {
      if (!this.musicEnabled || this.muted) return;
      const note = scale[(this.musicStep * 2 + (this.musicStep % 3)) % scale.length];
      this.playTone({ freq: note, endFreq: note * 0.995, type: 'sine', duration: 0.34, gain: 0.025 });
      if (this.musicStep % 4 === 0) {
        const b = bass[Math.floor(this.musicStep / 4) % bass.length];
        this.playTone({ freq: b, type: 'triangle', duration: 0.9, gain: 0.03 });
      }
      this.musicStep += 1;
    };
    tick();
    this.musicTimer = setInterval(tick, 440);
  }

  stopMusic() {
    this.musicEnabled = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.1, gain = 0.14, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  diceTick() {
    const pitch = 240 + Math.random() * 140;
    this.playTone({ freq: pitch, endFreq: pitch * 0.65, type: 'triangle', duration: 0.045, gain: 0.07 });
  }

  diceLand(isSix) {
    this.playTone({ freq: 180, endFreq: 95, type: 'sine', duration: 0.11, gain: 0.16 });
    if (isSix) {
      this.playTone({ freq: 523.25, type: 'triangle', duration: 0.14, gain: 0.12, delay: 0.05 });
      this.playTone({ freq: 659.25, type: 'triangle', duration: 0.16, gain: 0.12, delay: 0.12 });
      this.playTone({ freq: 783.99, type: 'triangle', duration: 0.22, gain: 0.14, delay: 0.19 });
    }
  }

  hop(stepIndex = 0) {
    const base = 360 + Math.min(stepIndex, 6) * 28;
    this.playTone({ freq: base, endFreq: base * 1.25, type: 'sine', duration: 0.065, gain: 0.11 });
  }

  unlock() {
    this.playTone({ freq: 440, endFreq: 660, type: 'triangle', duration: 0.14, gain: 0.14 });
    this.playTone({ freq: 660, endFreq: 880, type: 'sine', duration: 0.16, gain: 0.12, delay: 0.08 });
  }

  safeLand() {
    this.playTone({ freq: 587.33, type: 'sine', duration: 0.14, gain: 0.1 });
    this.playTone({ freq: 880, type: 'sine', duration: 0.18, gain: 0.09, delay: 0.07 });
  }

  capture() {
    this.playTone({ freq: 320, endFreq: 75, type: 'sawtooth', duration: 0.22, gain: 0.15 });
    this.playTone({ freq: 523.25, endFreq: 783.99, type: 'triangle', duration: 0.18, gain: 0.12, delay: 0.12 });
  }

  homeGoal() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone({ freq, type: 'triangle', duration: 0.18, gain: 0.13, delay: i * 0.07 });
    });
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    const delays = [0, 0.09, 0.18, 0.27, 0.4, 0.5, 0.62];
    notes.forEach((freq, i) => {
      this.playTone({ freq, type: 'triangle', duration: 0.26, gain: 0.15, delay: delays[i] });
    });
  }

  noMoves() {
    this.playTone({ freq: 240, endFreq: 165, type: 'sine', duration: 0.16, gain: 0.09 });
  }
}
