// LocalStorage leaderboard provider (with an in-memory localStorage).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const { LocalProvider } = await import('../../src/leaderboard/local-provider.js');
const { LEADERBOARD_CONFIG } = await import('../../src/leaderboard/config.js');

test('records are sorted, ranked and capped', () => {
  const lb = new LocalProvider();
  lb.clear();
  assert.equal(lb.best(), null);
  assert.deepEqual(lb.submit({ name: 'A', score: 120 }), { rank: 1, isBest: true });
  assert.deepEqual(lb.submit({ name: 'B', score: 90 }), { rank: 2, isBest: false });
  assert.equal(lb.submit({ name: 'C', score: 300 }).isBest, true);
  assert.deepEqual(lb.top(10).map((r) => r.score), [300, 120, 90]);
  for (let i = 0; i < 30; i++) lb.submit({ name: 'x', score: i });
  assert.equal(lb.top(100).length, 20);
});

test('names are trimmed to 32 characters', () => {
  const lb = new LocalProvider();
  lb.clear();
  lb.submit({ name: 'M'.repeat(50), score: 1 });
  assert.equal(lb.top(1)[0].name.length, 32);
});

test('online leaderboard is disabled until configured (no fake data)', () => {
  assert.equal(LEADERBOARD_CONFIG.supabase.enabled, false);
});
