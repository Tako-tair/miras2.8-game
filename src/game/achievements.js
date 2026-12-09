// Achievements (medals), stored in LocalStorage. Checked on every score update.
const KEY = 'miras-bioglow.achievements.v1';

const pts = (s, id) => s.missions.find((m) => m.id === id)?.points || 0;
const full = (s) => s.missions.filter((m) => m.points > 0 && m.points >= m.max).length;

export const ACHIEVEMENTS = [
  { id: 'first', icon: '🌱', when: 'any', check: (s) => s.missions.some((m) => m.points > 0 && m.id !== 'm10') },
  { id: 'drone', icon: '🚁', when: 'any', check: (s) => pts(s, 'm01') >= 20 },
  { id: 'seeds', icon: '💥', when: 'any', check: (s) => pts(s, 'm02') >= 30 },
  { id: 'rock', icon: '🪨', when: 'any', check: (s) => pts(s, 'm03') >= 30 },
  { id: 'vine', icon: '🌿', when: 'any', check: (s) => pts(s, 'm08') >= 30 },
  { id: 'architect', icon: '🏠', when: 'any', check: (s) => pts(s, 'm15') >= 40 },
  { id: 'three', icon: '⭐', when: 'any', check: (s) => full(s) >= 3 },
  { id: 'tools', icon: '🔧', when: 'any', check: (s, g) => g.usedAttachments.size >= 3 },
  { id: 's150', icon: '🥉', when: 'end', check: (s) => s.total >= 150 },
  { id: 's250', icon: '🥈', when: 'end', check: (s) => s.total >= 250 },
  { id: 's350', icon: '🥇', when: 'end', check: (s) => s.total >= 350 },
  { id: 'clean', icon: '🎯', when: 'end', check: (s) => s.tokens === 6 && s.total >= 120 },
  { id: 'fast', icon: '⚡', when: 'any', check: (s, g) => g.mode === 'competition' && g.timeLeft > 90 && s.total - s.tokenPoints - s.inspection - pts(s, 'm10') >= 60 },
];

export class Achievements {
  constructor() { this.got = this._read(); }
  _read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
  _write() { try { localStorage.setItem(KEY, JSON.stringify(this.got)); } catch { /* ignore */ } }

  /** Returns newly unlocked achievements for this score. phase: 'any' | 'end' */
  check(score, game, phase = 'any') {
    if (game.mode !== 'competition' && game.mode !== 'training') return [];
    const out = [];
    for (const a of ACHIEVEMENTS) {
      if (this.got[a.id]) continue;
      if (a.when === 'end' && (phase !== 'end' || game.mode !== 'competition')) continue;
      let ok = false;
      try { ok = a.check(score, game); } catch { ok = false; }
      if (ok) { this.got[a.id] = new Date().toISOString(); out.push(a); }
    }
    if (out.length) this._write();
    return out;
  }

  count() { return Object.keys(this.got).length; }
  clear() { this.got = {}; this._write(); }
}
