// Minimal i18n: translations live in ./locales/*.json, separate from game logic.
// Elements with data-i18n="key" get their textContent replaced;
// data-i18n-title / data-i18n-placeholder set attributes.
export const LANGUAGES = [
  { code: 'ru', name: 'Русский' },
  { code: 'en', name: 'English' },
  { code: 'kk', name: 'Қазақша' },
];

const STORAGE_KEY = 'miras-bioglow.lang';
let dict = {};
let fallback = {};
let current = 'ru';
const listeners = new Set();

async function fetchLocale(code) {
  const res = await fetch(new URL(`./locales/${code}.json`, import.meta.url));
  if (!res.ok) throw new Error('locale ' + code);
  return res.json();
}

export async function initI18n() {
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* ignore */ }
  const urlLang = new URLSearchParams(location.search).get('lang');
  const browser = (navigator.language || 'ru').slice(0, 2);
  const code = [urlLang, saved, browser, 'ru'].find((c) => LANGUAGES.some((l) => l.code === c));
  fallback = await fetchLocale('en');
  await setLanguage(code);
}

export async function setLanguage(code) {
  dict = code === 'en' ? fallback : await fetchLocale(code);
  current = code;
  document.documentElement.lang = code;
  try { localStorage.setItem(STORAGE_KEY, code); } catch { /* ignore */ }
  applyTranslations();
  listeners.forEach((fn) => fn(code));
}

export function getLanguage() { return current; }
export function onLanguageChange(fn) { listeners.add(fn); }

/** Translate a dotted key with optional {param} substitution. */
export function t(key, params) {
  let s = lookup(dict, key) ?? lookup(fallback, key) ?? key;
  if (params) s = s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? `{${k}}`));
  return s;
}

function lookup(obj, key) {
  return key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
}

export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}
