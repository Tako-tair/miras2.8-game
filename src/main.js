// Entry point: settings, i18n, game bootstrap.
import { initI18n, t } from './i18n/i18n.js';
import { Game } from './game/game.js';
import { UI } from './ui/ui.js';

const SETTINGS_KEY = 'miras-bioglow.settings.v1';
const DEFAULTS = {
  quality: 'medium', autoRes: true, showFps: false, camera: 'follow',
  fov: 50, followDistance: 0.55, smoothing: 6, team: 'Miras Robotics', sound: true, minimap: true, difficulty: 'easy',
};

function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}

async function main() {
  const settings = loadSettings();
  const params = new URLSearchParams(location.search);
  if (params.get('quality')) settings.quality = params.get('quality');
  const save = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ } };

  await initI18n();
  const fill = document.getElementById('load-fill');
  const text = document.getElementById('load-text');
  const progress = (p, stage) => { fill.style.width = Math.round(p * 100) + '%'; text.textContent = t('loading.' + stage); };

  // rotating gameplay tips on the loading screen
  const tipEl = document.getElementById('load-tip');
  let tipN = Math.floor(Math.random() * 8);
  const showTip = () => { tipEl.style.opacity = 0; setTimeout(() => { tipEl.textContent = '💡 ' + t('tips.t' + ((tipN++ % 8) + 1)); tipEl.style.opacity = 1; }, 300); };
  showTip();
  const tipTimer = setInterval(showTip, 3500);

  const game = new Game(document.getElementById('viewport'), settings);
  window.__game = game; // handy for debugging and automated tests
  try {
    await game.init(progress);
  } catch (e) {
    console.error(e);
    text.textContent = t('loading.error') + ' ' + (e?.message || e);
    if (!document.createElement('canvas').getContext('webgl2')) text.textContent = t('loading.noWebgl');
    return;
  }
  const ui = new UI(game, settings, save);
  window.__ui = ui;
  ui.setCameraLabel(game.cameraRig.mode);
  clearInterval(tipTimer);
  const loading = document.getElementById('loading');
  loading.style.transition = 'opacity .6s';
  loading.style.opacity = '0';
  setTimeout(() => loading.classList.add('hidden'), 650);
  if (params.has('autostart')) {
    ui.selectedMode = params.get('autostart') === 'competition' ? 'competition' : 'training';
    ui.startGame();
  }
}

main();
