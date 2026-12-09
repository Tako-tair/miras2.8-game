// DOM user interface: HUD, mission list, menus, settings, records, results.
import { t, LANGUAGES, setLanguage, getLanguage, onLanguageChange, applyTranslations } from '../i18n/i18n.js';
import { leaderboard } from '../leaderboard/index.js';
import { MATCH_TIME, VERSION } from '../game/game.js';
import { MISSION_POSES } from '../field/layout.js';
import { Minimap } from './minimap.js';
import { ACHIEVEMENTS } from '../game/achievements.js';

const $ = (id) => document.getElementById(id);
const ICONS = { m01: '🚁', m02: '🌰', m03: '🪨', m04: '🍃', m05: '🌱', m06: '🐜', m07: '🍄', m08: '🌿', m09: '🔭', m10: '🕷️', m11: '🪟', m12: '🌳', m13: '🦎', m14: '🌾', m15: '🏠' };

export class UI {
  constructor(game, settings, saveSettings) {
    this.game = game;
    this.settings = settings;
    this.save = saveSettings;
    this.selectedMode = 'training';
    this._bindMenu();
    this._bindHud();
    this._bindSettings();
    this._bindRecords();
    this._bindGameEvents();
    this.minimap = new Minimap($('minimap'), game);
    game.fx.robotRef = game.robot.position;
    this._bindDifficulty();
    game.onFrame = (dt) => { if (this.settings.minimap && !$('hud').classList.contains('hidden')) this.minimap.draw(dt); };
    game.sound.setEnabled(this.settings.sound !== false);
    game.fx.setQuality(this.settings.quality);
    this.updateBest();
    onLanguageChange(() => this.refreshAll());
  }

  // ------------------------------------------------------------ helpers
  show(id) { $(id).classList.remove('hidden'); }
  hide(id) { $(id).classList.add('hidden'); }
  toast(text, warn = false, cls = '') {
    const el = $('toast');
    el.textContent = text;
    el.classList.toggle('warn', warn);
    el.classList.toggle('ach-toast', cls === 'ach-toast');
    el.classList.add('show');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => el.classList.remove('show'), 2200);
  }
  fillLangSelect(sel) {
    sel.innerHTML = LANGUAGES.map((l) => `<option value="${l.code}">${l.name}</option>`).join('');
    sel.value = getLanguage();
    sel.onchange = () => setLanguage(sel.value);
  }

  // --------------------------------------------------------------- menu
  _bindMenu() {
    this.fillLangSelect($('menu-lang'));
    $('mode-seg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-mode]'); if (!b) return;
      this.selectedMode = b.dataset.mode;
      [...$('mode-seg').children].forEach((x) => x.classList.toggle('active', x === b));
    });
    $('side-seg').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-side]'); if (!b) return;
      this.game.setSide(b.dataset.side);
      [...$('side-seg').children].forEach((x) => x.classList.toggle('active', x === b));
    });
    $('team-name').value = this.settings.team || 'Miras Robotics';
    $('team-name').addEventListener('change', () => { this.settings.team = $('team-name').value.trim() || 'Miras Robotics'; this.save(); });
    $('btn-start').onclick = () => this.startGame();
    $('btn-resume').onclick = () => this.closeMenu();
    $('btn-records').onclick = () => this.openRecords();
    $('btn-open-settings').onclick = () => this.openSettings();
    $('btn-help').onclick = () => { this.renderHelp(); this.show('help'); };
    $('help-close').onclick = () => this.hide('help');
    this.renderDocks();
  }

  renderDocks() {
    const docks = ['mine', 'city', 'farm'];
    const models = ['m13', 'm14', 'm15'];
    const grid = $('dock-grid');
    grid.innerHTML = '';
    for (const d of docks) {
      const lbl = document.createElement('span');
      lbl.textContent = t('dock.' + d);
      const sel = document.createElement('select');
      sel.innerHTML = models.map((m) => `<option value="${m}">${t('missions.' + m + '.name')}</option>`).join('');
      sel.value = this.game.config.docks[d];
      sel.onchange = () => {
        // keep the assignment a permutation: swap with the dock holding this model
        const cur = { ...this.game.config.docks };
        const other = docks.find((x) => x !== d && cur[x] === sel.value);
        if (other) cur[other] = cur[d];
        cur[d] = sel.value;
        this.game.setDocks(cur).then(() => { this.renderDocks(); this.minimap?.refresh(); });
      };
      grid.append(lbl, sel);
    }
  }

  startGame() {
    this.game.config.team = this.settings.team;
    this.hide('menu');
    this.hide('results');
    this.show('hud');
    this.game.sound.unlock();
    this.game.start(this.selectedMode, { intro: true });
    this.minimap.refresh();
    this._prevPoints = null;
    // training: mission list open for learning; competition: maximise the field
    $('mission-panel').classList.toggle('collapsed', this.selectedMode === 'competition');
    this.renderMissionList(this.game.lastScore);
  }

  openMenu() {
    if (this.game.phase !== 'menu') this.game.setPaused(true);
    $('btn-resume').classList.toggle('hidden', this.game.phase === 'menu' || this.game.phase === 'ended');
    this.show('menu');
  }

  closeMenu() {
    if (this.game.phase === 'menu') return;
    this.hide('menu');
    if (this.game.phase !== 'ended') this.game.setPaused(false);
  }

  // --------------------------------------------------------- difficulty
  _bindDifficulty() {
    const set = (d) => {
      this.settings.difficulty = d; this.save();
      this.game.setDifficulty(d);
      [...$('diff-seg').children].forEach((x) => x.classList.toggle('active', x.dataset.diff === d));
    };
    set(this.settings.difficulty === 'normal' ? 'normal' : 'easy');
    $('diff-seg').addEventListener('click', (e) => { const b = e.target.closest('button[data-diff]'); if (b) set(b.dataset.diff); });
  }

  /** Easy mode: nearest unfinished mission -> navigator arrow + hint text. */
  updateGoal() {
    const g = this.game, el = $('goal-hint');
    const on = g.easy && g.phase === 'running' && g.lastScore;
    if (!on) { el.classList.add('hidden'); g.fx.guideTarget = null; return; }
    const pts = Object.fromEntries(g.lastScore.missions.map((m) => [m.id, m]));
    let best = null, bd = Infinity;
    for (const def of g.missionDefs) {
      const m = pts[def.id];
      if (!m || m.points >= m.max || def.id === 'm10') continue;
      if (def.id === 'm14' && !(pts.m02?.points > 0)) continue;
      const p = g.missions.focusOf(def, g.config);
      const d = Math.hypot(p.x - g.robot.position.x, p.z - g.robot.position.z);
      if (d < bd) { bd = d; best = { def, p }; }
    }
    if (!best) { el.classList.add('hidden'); g.fx.guideTarget = null; return; }
    g.fx.guideTarget = best.p;
    g.fx.guideFollowOnly = g.cameraRig.mode === 'follow';
    const html = `🎯 <b>${String(best.def.number).padStart(2, '0')} ${t('missions.' + best.def.id + '.name')}</b> — ${t('missions.' + best.def.id + '.hint')}`;
    if (el.innerHTML !== html) el.innerHTML = html;
    el.classList.remove('hidden');
  }

  // ---------------------------------------------------------------- HUD
  _bindHud() {
    $('btn-menu').onclick = () => this.openMenu();
    $('btn-settings').onclick = () => this.openSettings();
    $('btn-restart').onclick = () => this.game.restart();
    $('btn-fullscreen').onclick = () => this.toggleFullscreen();
    $('btn-camera').onclick = () => this.setCameraLabel(this.game.cameraRig.toggle());
    $('btn-top').onclick = () => { this.game.cameraRig.topView(); this.setCameraLabel('free'); };
    $('btn-missions').onclick = () => $('mission-panel').classList.toggle('collapsed');
    $('mission-close').onclick = () => $('mission-panel').classList.add('collapsed');
    $('hint-toggle').onclick = () => {
      const c = $('controls-hint').classList.toggle('collapsed');
      $('hint-toggle').textContent = c ? '+' : '–';
    };
    document.querySelectorAll('#attach-panel .att').forEach((b) => {
      b.onclick = () => this.game.swapAttachment(b.dataset.att);
    });
    // blur HUD buttons after click so Space does not re-trigger them
    document.querySelectorAll('#hud button').forEach((b) => b.addEventListener('mouseup', () => b.blur()));
  }

  setCameraLabel(mode) {
    $('hud-cam').textContent = t('camera.' + mode);
    this.settings.camera = mode; this.save();
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }

  updateHud() {
    const g = this.game;
    $('hud-mode').textContent = t('mode.' + g.mode) + ' · ' + t(g.easy ? 'diff.easy' : 'diff.normal');
    this.updateGoal();
    const timer = $('hud-timer');
    if (g.mode === 'competition') {
      const s = Math.ceil(g.timeLeft);
      timer.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      timer.parentElement.classList.toggle('low', s <= 30 && s > 10);
      timer.parentElement.classList.toggle('crit', s <= 10);
    } else {
      const s = Math.floor(g.simTime);
      timer.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      timer.parentElement.classList.remove('low', 'crit');
    }
    $('hud-tokens').textContent = '●'.repeat(g.tokens) + '○'.repeat(6 - g.tokens);
    // attachment
    const r = g.robot;
    document.querySelectorAll('#attach-panel .att').forEach((b) => b.classList.toggle('active', b.dataset.att === r.attachmentType));
    const st = r.attachment?.status() || {};
    $('lift-fill').style.width = Math.round((st.lift || 0) * 100) + '%';
    $('attach-state').textContent = st.action ? t('attachState.' + st.action) : '—';
    const home = g.robotHome();
    const hm = $('attach-home');
    hm.textContent = g.easy ? t('attach.anywhere') : home ? t('attach.inHome') : t('attach.notHome');
    hm.classList.toggle('ok', !!home || g.easy);
    // fps
    if (this.settings.showFps) {
      const info = g.renderer.info.render;
      $('fps').textContent = `${g.stats.fps.toFixed(0)} FPS  ${g.stats.frameMs.toFixed(1)} ms\nphys ${g.stats.physicsMs.toFixed(2)} ms  scale ${g.renderer.renderScale.toFixed(2)}\ncalls ${info.calls}  tris ${(info.triangles / 1000).toFixed(0)}k`;
    }
  }

  /** Floating "+points" when a mission scores more during play. */
  _scorePopups(score) {
    const g = this.game;
    const now = Object.fromEntries(score.missions.map((m) => [m.id, m.points]));
    if (this._prevPoints && (g.phase === 'running' || g.phase === 'ended')) {
      for (const m of score.missions) {
        const d = m.points - (this._prevPoints[m.id] ?? m.points);
        if (d > 0) {
          const def = g.missionDefs.find((x) => x.id === m.id);
          const p = g.missions.focusOf(def, g.config);
          g.fx.popup(p.x, 0.14, p.z, `+${d}`);
          g.fx.burst(p.x, 0.08, p.z);
          g.sound.score();
          this.toast(`${String(m.number).padStart(2, '0')} ${t('missions.' + m.id + '.name')}  +${d}`);
        }
      }
    }
    this._prevPoints = now;
    // glowing ring around every fully completed mission
    for (const m of score.missions) {
      const def = g.missionDefs.find((x) => x.id === m.id);
      const p = g.missions.focusOf(def, g.config);
      g.fx.setComplete(m.id, p.x, p.z, m.points > 0 && m.points >= m.max);
    }
    if (g.phase === 'running') this.unlock(g.achievements.check(score, g, 'any'));
  }

  /** Toasts + fanfare for newly unlocked achievements. */
  unlock(list) {
    list.forEach((a, i) => setTimeout(() => {
      this.toast(t('toast.achievement', { name: a.icon + ' ' + t('achievements.' + a.id + '.name') }), false, 'ach-toast');
      this.game.sound.achievement();
    }, 900 + i * 1600));
  }

  /** Best competition score in the HUD and on the main menu. */
  updateBest() {
    const b = leaderboard.best();
    $('hud-best').textContent = b ? b.score : '—';
    $('menu-best').textContent = b ? t('menu.best', { score: b.score, name: b.name }) : '';
  }

  renderMissionList(score, force = false) {
    if (!score) return;
    this._scorePopups(score);
    // rebuild the DOM only when something visible changed (keeps clicks reliable)
    const sig = getLanguage() + this.game.mode + JSON.stringify(score.missions.map((m) => [m.points, m.blocked, m.note, m.items.map((i) => [i.done, i.count])])) + score.inspection + score.tokenPoints;
    const hs = $('hud-score');
    if (hs.textContent !== String(score.total)) {
      hs.textContent = score.total;
      hs.classList.remove('bump'); void hs.offsetWidth; hs.classList.add('bump');
    }
    if (!force && sig === this._listSig) return;
    this._listSig = sig;
    const list = $('mission-list');
    const open = new Set([...list.querySelectorAll('li.open')].map((li) => li.dataset.id));
    list.innerHTML = '';
    let sum = 0, max = 0;
    for (const m of score.missions) {
      sum += m.points; max += m.max;
      const li = document.createElement('li');
      li.dataset.id = m.id;
      if (m.points > 0 && m.points >= m.max) li.classList.add("full-mission");
      if (open.has(m.id)) li.classList.add('open');
      const def = this.game.missionDefs.find((d) => d.id === m.id);
      const nec = def?.noEquipmentConstraint ? `<span class="badge nec" title="${t('score.necHint')}">⊘</span>` : '';
      li.innerHTML = `<div class="m-head"><span class="m-num">${String(m.number).padStart(2, '0')}</span>
        <span class="m-name"><i class="m-ico">${ICONS[m.id] || ''}</i>${t('missions.' + m.id + '.name')}${nec}</span>
        <span class="m-pts ${m.points >= m.max ? 'full' : ''}">${m.points}/${m.max}</span>
        ${this.game.mode === 'training' ? `<button class="try-btn" data-try="${m.id}" title="${t('hud.tryHint')}">▶</button>` : ''}</div>
        <div class="m-items">${m.items.map((it) => `<div class="${it.done ? 'done' : ''}">${t('missions.' + m.id + '.items.' + it.id)}${it.count ? ` ×${it.count}` : ''} — ${it.points}${it.bonus ? '+' : ''}</div>`).join('')}</div>
        ${m.blocked ? `<div class="m-note">${t('score.blocked')}</div>` : ''}
        ${m.note ? `<div class="m-note">${t(m.note)}</div>` : ''}`;
      li.title = t('missions.' + m.id + '.hint');
      li.onclick = (e) => {
        if (e.target.closest('[data-try]')) { if (this.game.practice(m.id)) this.toast(t('hud.tryToast', { name: t('missions.' + m.id + '.name') })); return; }
        const pose = def ? this.game.missions.focusOf(def, this.game.config) : MISSION_POSES[m.id];
        if (pose) { this.game.cameraRig.focus(pose.x, pose.z); this.game.fx.mark(pose.x, pose.z); this.setCameraLabel('free'); }
      };
      list.append(li);
    }
    $('mission-sum').textContent = `${sum} / ${max}`;
    $('sum-inspection').textContent = score.inspection;
    $('sum-tokens').textContent = score.tokenPoints;
    $('hud-score').textContent = score.total;
  }

  // ----------------------------------------------------------- settings
  _bindSettings() {
    const s = this.settings;
    this.fillLangSelect($('set-lang'));
    $('set-quality').value = s.quality;
    $('set-quality').onchange = async (e) => { s.quality = e.target.value; this.save(); await this.game.setQuality(s.quality); this.game.fx.setQuality(s.quality); this.minimap.refresh(); };
    $('set-autores').checked = s.autoRes;
    $('set-autores').onchange = (e) => {
      s.autoRes = e.target.checked; this.save();
      this.game.renderer.autoScale = s.autoRes;
      if (!s.autoRes) { this.game.renderer.renderScale = 1; this.game.renderer.resize(); }
    };
    $('set-sound').checked = s.sound !== false;
    $('set-sound').onchange = (e) => { s.sound = e.target.checked; this.save(); this.game.sound.unlock(); this.game.sound.setEnabled(s.sound); };
    $('set-minimap').checked = s.minimap !== false;
    $('minimap').classList.toggle('hidden', s.minimap === false);
    $('set-minimap').onchange = (e) => { s.minimap = e.target.checked; this.save(); $('minimap').classList.toggle('hidden', !s.minimap); };
    $('set-fps').checked = s.showFps;
    $('fps').classList.toggle('hidden', !s.showFps);
    $('set-fps').onchange = (e) => { s.showFps = e.target.checked; this.save(); $('fps').classList.toggle('hidden', !s.showFps); };
    $('set-camera').value = s.camera;
    $('set-camera').onchange = (e) => { this.game.cameraRig.setMode(e.target.value); this.setCameraLabel(e.target.value); };
    const range = (id, out, key, apply, fmt = (v) => v) => {
      $(id).value = s[key]; $(out).textContent = fmt(s[key]);
      $(id).oninput = (e) => { s[key] = +e.target.value; $(out).textContent = fmt(s[key]); apply(s[key]); this.save(); };
    };
    range('set-fov', 'out-fov', 'fov', (v) => this.game.cameraRig.setFov(v), (v) => v + '°');
    range('set-dist', 'out-dist', 'followDistance', (v) => { this.game.cameraRig.settings.followDistance = v; }, (v) => (+v).toFixed(2));
    range('set-smooth', 'out-smooth', 'smoothing', (v) => { this.game.cameraRig.settings.smoothing = v; });
    $('settings-close').onclick = () => this.hide('settings');
  }

  openSettings() {
    $('set-camera').value = this.game.cameraRig.mode;
    this.show('settings');
  }

  // ------------------------------------------------------------ records
  _bindRecords() {
    this.recordsTab = 'local';
    $('records-tabs').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-tab]'); if (!b) return;
      this.recordsTab = b.dataset.tab;
      [...$('records-tabs').children].forEach((x) => x.classList.toggle('active', x === b));
      this.renderRecords();
    });
    $('records-close').onclick = () => this.hide('records');
    $('records-clear').onclick = () => {
      if (confirm(t('records.confirmClear'))) { leaderboard.clear(); this.renderRecords(); }
    };
  }

  openRecords() { this.renderRecords(); this.show('records'); }

  async renderRecords() {
    const body = $('records-body');
    $('records-clear').classList.toggle('hidden', this.recordsTab !== 'local');
    if (this.recordsTab === 'achievements') {
      const got = this.game.achievements.got;
      body.innerHTML = `<p class="muted">${t('records.achCount', { n: Object.keys(got).length, total: ACHIEVEMENTS.length })}</p><div class="ach-grid">${
        ACHIEVEMENTS.map((a) => `<div class="ach ${got[a.id] ? 'got' : ''}"><span class="ico">${a.icon}</span><div><b>${t('achievements.' + a.id + '.name')}</b><small>${t('achievements.' + a.id + '.desc')}</small></div></div>`).join('')
      }</div>`;
      return;
    }
    if (this.recordsTab === 'online') {
      if (!leaderboard.onlineAvailable) { body.innerHTML = `<p class="muted">${t('records.onlineSoon')}</p>`; return; }
      body.innerHTML = `<p class="muted">${t('common.loading')}</p>`;
      try { body.innerHTML = this._recordsTable(await leaderboard.topOnline(20)); }
      catch { body.innerHTML = `<p class="muted">${t('records.onlineError')}</p>`; }
      return;
    }
    const list = leaderboard.top(20);
    body.innerHTML = list.length ? this._recordsTable(list) : `<p class="muted">${t('records.empty')}</p>`;
  }

  _recordsTable(list) {
    const lang = getLanguage();
    return `<table><thead><tr><th>#</th><th>${t('records.team')}</th><th class="num">${t('hud.score')}</th><th>${t('records.date')}</th></tr></thead><tbody>${
      list.map((r, i) => `<tr><td>${i + 1}</td><td>${escapeHtml(r.name)}${r.difficulty ? `<span class="rec-tag ${r.difficulty}">${t(r.difficulty === 'easy' ? 'diff.easy' : 'diff.normal')}</span>` : ''}</td><td class="num"><b>${r.score}</b></td><td class="muted">${new Date(r.date || r.created_at).toLocaleString(lang)}</td></tr>`).join('')
    }</tbody></table>`;
  }

  // ------------------------------------------------------------ results
  async showResults(score) {
    // animated count-up and stars
    const el = $('res-score'), t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / 1200); el.textContent = Math.round(score.total * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    const stars = score.total >= 300 ? 3 : score.total >= 200 ? 2 : score.total >= 100 ? 1 : 0;
    $('res-stars').innerHTML = [0, 1, 2].map((i) => `<span class="star ${i < stars ? 'on' : ''}" style="animation-delay:${0.9 + i * 0.25}s">★</span>`).join('');
    const cells = score.missions.map((m) => `<div class="res-cell${m.points ? ' got' : ''}"><span>${ICONS[m.id] || ''} ${String(m.number).padStart(2, '0')} ${t('missions.' + m.id + '.name')}${m.blocked ? ' ⊘' : ''}</span><b>${m.points}</b></div>`).join('');
    $('res-table').innerHTML = `<div class="res-grid">${cells}</div><table><tbody>
      <tr><td>${t('score.inspection')}</td><td class="num">${score.inspection}</td></tr>
      <tr><td>${t('score.tokens')} (${score.tokens})</td><td class="num">${score.tokenPoints}</td></tr>
      <tr><td><b>${t('score.total')}</b></td><td class="num"><b>${score.total}</b></td></tr></tbody></table>`;
    $('res-record').textContent = '';
    if (this.game.mode === 'competition') {
      const missions = Object.fromEntries(score.missions.map((m) => [m.id, m.points]));
      const res = await leaderboard.submit({ name: this.settings.team, score: score.total, missions, tokens: score.tokens, version: VERSION, difficulty: this.game.config.difficulty });
      $('res-record').textContent = res.isBest ? t('results.newRecord') : res.rank ? t('results.rank', { rank: res.rank }) : '';
      if (res.isBest) { this.game.sound.record(); for (let i = 0; i < 4; i++) setTimeout(() => this.game.fx.burst((Math.random() - 0.5) * 1.4, 0.1, (Math.random() - 0.5) * 0.8, 70), i * 350); }
      this.updateBest();
      this.unlock(this.game.achievements.check(score, this.game, 'end'));
    }
    $('res-again').onclick = () => { this.hide('results'); this.game.start(this.game.mode); };
    $('res-menu').onclick = () => { this.hide('results'); this.game.phase = 'menu'; this.openMenu(); };
    this.show('results');
  }

  // -------------------------------------------------------------- help
  renderHelp() {
    const sections = ['goal', 'robot', 'attachments', 'home', 'scoring', 'modes'];
    $('help-body').innerHTML = sections.map((s) => `<h5>${t('help.' + s + 'Title')}</h5><p>${t('help.' + s)}</p>`).join('');
  }

  // ------------------------------------------------------------- events
  _bindGameEvents() {
    const g = this.game;
    g.on('tick', () => this.updateHud());
    g.on('score', (s) => { if (!$('hud').classList.contains('hidden')) this._pendingScore = s; });
    setInterval(() => { if (this._pendingScore) { this.renderMissionList(this._pendingScore); this._pendingScore = null; } }, 400);
    g.on('menu', () => {
      const anyOpen = ['settings', 'records', 'help'].find((id) => !$(id).classList.contains('hidden'));
      if (anyOpen) { this.hide(anyOpen); return; }
      if (!$('menu').classList.contains('hidden')) this.closeMenu(); else this.openMenu();
    });
    g.on('fullscreen', () => this.toggleFullscreen());
    g.on('missionsPanel', () => $('mission-panel').classList.toggle('collapsed'));
    g.on('camera', (m) => this.setCameraLabel(m));
    g.on('toast', ({ key, warn }) => this.toast(t(key), warn));
    g.on('countdown', (n) => { $('center-msg').textContent = n > 0 ? n : ''; if (n > 0) g.sound.beep(); });
    g.on('go', () => { g.sound.go(); $('center-msg').textContent = t('hud.go'); setTimeout(() => { $('center-msg').textContent = ''; }, 700); });
    g.on('timeUp', () => { g.sound.end(); $('center-msg').textContent = t('hud.timeUp'); setTimeout(() => { $('center-msg').textContent = ''; }, 1200); });
    g.on('results', (s) => this.showResults(s));
    g.on('start', () => { this._prevPoints = null; this._listSig = null; this.updateHud(); this.renderMissionList(g.lastScore); });
    g.on('reset', () => { this._prevPoints = null; });
  }

  refreshAll() {
    applyTranslations();
    this._listSig = null;
    this.renderDocks();
    this.setCameraLabel(this.game.cameraRig.mode);
    this.updateHud();
    this.renderMissionList(this.game.lastScore);
    $('menu-lang').value = getLanguage();
    this.updateBest();
    $('set-lang').value = getLanguage();
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export { MATCH_TIME };
