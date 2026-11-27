// Keyboard input. Continuous axes (drive, lift) + one-shot actions.
export const ACTIONS = {
  KeyC: 'camera', KeyR: 'restart', Escape: 'menu', Space: 'action',
  Digit1: 'attach1', Digit2: 'attach2', Digit3: 'attach3', Digit0: 'attach0',
  KeyH: 'interrupt', KeyT: 'topView', KeyF: 'fullscreen', KeyM: 'missions',
};

export class Input {
  constructor() {
    this.down = new Set();
    this.queue = [];
    this.enabled = true;
    window.addEventListener('keydown', (e) => this._onKey(e, true));
    window.addEventListener('keyup', (e) => this._onKey(e, false));
    window.addEventListener('blur', () => this.down.clear());
  }

  _onKey(e, pressed) {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
    if (pressed) {
      if (!this.down.has(code) && ACTIONS[code]) this.queue.push(ACTIONS[code]);
      this.down.add(code);
    } else {
      this.down.delete(code);
    }
  }

  /** Returns and clears queued one-shot actions. */
  consume() { const q = this.queue; this.queue = []; return q; }

  has(...codes) { return codes.some((c) => this.down.has(c)); }

  get throttle() {
    if (!this.enabled) return 0;
    return (this.has('KeyW', 'ArrowUp') ? 1 : 0) - (this.has('KeyS', 'ArrowDown') ? 1 : 0);
  }
  get steer() {
    if (!this.enabled) return 0;
    return (this.has('KeyA', 'ArrowLeft') ? 1 : 0) - (this.has('KeyD', 'ArrowRight') ? 1 : 0);
  }
  get lift() {
    if (!this.enabled) return 0;
    return (this.has('KeyE') ? 1 : 0) - (this.has('KeyQ') ? 1 : 0);
  }
  get precise() { return this.has('ShiftLeft', 'ShiftRight'); }
}
