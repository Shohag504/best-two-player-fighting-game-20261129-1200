// Ember Clash — tiny synthesized sound effects (WebAudio, no audio files).
// One clear job: turn game events into short bleeps and thuds.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone(freq, dur, type, volume, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  punch() { this.tone(160, 0.09, 'square', 0.16, 70); }
  kick() { this.tone(110, 0.13, 'square', 0.2, 50); }
  special() { this.tone(320, 0.22, 'sawtooth', 0.18, 900); }
  block() { this.tone(880, 0.06, 'triangle', 0.12, 660); }
  jump() { this.tone(300, 0.1, 'sine', 0.08, 520); }
  ko() { this.tone(90, 0.5, 'sawtooth', 0.22, 40); }
  bell() { this.tone(1240, 0.4, 'sine', 0.14); this.tone(1860, 0.3, 'sine', 0.06); }
}
