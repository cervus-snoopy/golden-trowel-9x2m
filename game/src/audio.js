// Golden Trowel — audio.js: one clear job, every sound the game makes, all
// synthesized with WebAudio. No audio files, no network, nothing to load.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.1, filterFreq = 1200, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  plant() { this.tone(320, 0.12, 'triangle', 0.14, 0, 180); this.noise(0.08, 0.05, 900); }
  water() { this.noise(0.45, 0.12, 1600); this.tone(520, 0.3, 'sine', 0.05, 0.05, 760); }
  harvest() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.12, i * 0.07)); }
  coin() { this.tone(988, 0.1, 'sine', 0.12); this.tone(1319, 0.22, 'sine', 0.12, 0.08); }
  error() { this.tone(160, 0.18, 'square', 0.06, 0, 110); }
  shoo() { this.tone(700, 0.08, 'square', 0.07, 0, 1100); }
  day() { [392, 523, 659].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.09, i * 0.09)); }
  rain() { this.noise(0.7, 0.05, 2400); }
  festival() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.12, i * 0.11)); }
  click() { this.tone(660, 0.06, 'triangle', 0.07); }
}
