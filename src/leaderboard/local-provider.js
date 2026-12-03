// LocalStorage records (per browser). Stores the 20 best competition runs.
const KEY = 'miras-bioglow.records.v1';
const MAX = 20;

export class LocalProvider {
  _read() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
  }
  _write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage unavailable */ }
  }
  submit(entry) {
    const list = this._read();
    const prevBest = list.length ? list[0].score : -1;
    const rec = {
      name: String(entry.name || 'Miras Robotics').slice(0, 32),
      score: entry.score | 0,
      missions: entry.missions || {},
      tokens: entry.tokens,
      date: new Date().toISOString(),
      version: entry.version,
      difficulty: entry.difficulty || 'normal',
    };
    list.push(rec);
    list.sort((a, b) => b.score - a.score || a.date.localeCompare(b.date));
    const kept = list.slice(0, MAX);
    this._write(kept);
    const rank = kept.indexOf(rec) + 1;
    return { rank: rank || null, isBest: rec.score > prevBest };
  }
  top(limit) { return this._read().slice(0, limit); }
  best() { const l = this._read(); return l.length ? l[0] : null; }
  clear() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }
}
