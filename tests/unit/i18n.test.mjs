// All locales must define exactly the same keys, and every mission must have texts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../../src/i18n/locales/', import.meta.url);
const load = (c) => JSON.parse(readFileSync(new URL(c + '.json', dir), 'utf8'));
const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, p + k + '.') : [p + k]));

test('ru, en and kk have identical key sets', () => {
  const en = new Set(keys(load('en')));
  for (const code of ['ru', 'kk']) {
    const other = new Set(keys(load(code)));
    const missing = [...en].filter((k) => !other.has(k));
    const extra = [...other].filter((k) => !en.has(k));
    assert.deepEqual({ missing, extra }, { missing: [], extra: [] }, code);
  }
});

test('every mission folder has name, hint and item texts', () => {
  const en = load('en');
  const folders = readdirSync(new URL('../../src/missions/', import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name.slice(0, 3));
  assert.equal(folders.length, 15);
  for (const id of folders) {
    assert.ok(en.missions[id]?.name, id + ' name');
    assert.ok(en.missions[id]?.hint, id + ' hint');
    assert.ok(Object.keys(en.missions[id]?.items || {}).length > 0, id + ' items');
  }
});

test('no empty strings', () => {
  for (const code of ['ru', 'en', 'kk']) {
    const flat = (o) => Object.values(o).flatMap((v) => (typeof v === 'object' ? flat(v) : [v]));
    assert.ok(flat(load(code)).every((s) => typeof s === 'string' && s.trim().length > 0), code);
  }
});
