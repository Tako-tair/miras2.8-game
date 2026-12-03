// Leaderboard facade. Stage 1 uses LocalStorage only. A Supabase provider can be
// plugged in later (see supabase-provider.js and README) without touching the game.
import { LocalProvider } from './local-provider.js';
import { SupabaseProvider } from './supabase-provider.js';
import { LEADERBOARD_CONFIG } from './config.js';

class Leaderboard {
  constructor() {
    this.local = new LocalProvider();
    this.online = LEADERBOARD_CONFIG.supabase.enabled ? new SupabaseProvider(LEADERBOARD_CONFIG.supabase) : null;
  }

  get onlineAvailable() { return !!this.online; }

  /** Saves a finished competition run. Returns { rank, isBest }. */
  async submit(entry) {
    const res = this.local.submit(entry);
    if (this.online) {
      try { await this.online.submit(entry); } catch (e) { console.warn('Online leaderboard submit failed', e); }
    }
    return res;
  }

  top(limit = 10) { return this.local.top(limit); }
  best() { return this.local.best(); }
  clear() { this.local.clear(); }

  async topOnline(limit = 10) {
    if (!this.online) throw new Error('online-disabled');
    return this.online.top(limit);
  }
}

export const leaderboard = new Leaderboard();
