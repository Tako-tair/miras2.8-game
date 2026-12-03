// Procedural sound effects with the Web Audio API (no audio files to download).
// The context starts on the first user gesture (Start button), as browsers require.
export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.motorGain = null;
  }

  unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.55 : 0;
      this.master.connect(this.ctx.destination);
      // motor hum: two detuned oscillators through a low-pass filter
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 520;
      this.motorGain = this.ctx.createGain();
      this.motorGain.gain.value = 0;
      this.motorOsc = [this.ctx.createOscillator(), this.ctx.createOscillator()];
      this.motorOsc[0].type = 'sawtooth'; this.motorOsc[1].type = 'square';
      for (const o of this.motorOsc) { o.frequency.value = 60; o.connect(lp); o.start(); }
      lp.connect(this.motorGain); this.motorGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.05);
  }

  /** speed in m/s, turn in rad/s, lift -1..1 */
  motor(speed, turn, lift) {
    if (!this.ctx || !this.motorGain) return;
    const v = Math.min(1, Math.abs(speed) / 0.42 + Math.abs(turn) * 0.12 + Math.abs(lift) * 0.35);
    const t = this.ctx.currentTime;
    this.motorGain.gain.setTargetAtTime(v > 0.02 ? 0.025 + v * 0.05 : 0, t, 0.08);
    this.motorOsc[0].frequency.setTargetAtTime(48 + v * 85, t, 0.1);
    this.motorOsc[1].frequency.setTargetAtTime(97 + v * 171, t, 0.1);
  }

  tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, slideTo = null) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  click() { this.tone(1400, 0.05, 'square', 0.05); }
  beep() { this.tone(660, 0.18, 'square', 0.12); }
  go() { this.tone(988, 0.5, 'square', 0.14); this.tone(1318, 0.5, 'triangle', 0.08, 0.05); }
  end() { this.tone(196, 1.1, 'sawtooth', 0.16); this.tone(147, 1.1, 'square', 0.08); }
  score() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.13, i * 0.07)); }
  warn() { this.tone(330, 0.25, 'sawtooth', 0.08, 0, 220); }
  achievement() { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.14, i * 0.09)); this.tone(2093, 0.5, 'triangle', 0.06, 0.38); }
  record() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.14, i * 0.11)); }
}
