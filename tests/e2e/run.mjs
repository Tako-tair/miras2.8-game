// End-to-end checks in headless Chromium (Playwright). Starts the static server,
// loads the game and drives it through the deterministic test API
// (window.__game.simulate). Usage: npm run test:e2e [-- --only=name]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES } from './cases.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = 8123;
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);

const server = spawn(process.execPath, [path.join(root, 'tools/serve.mjs'), String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = 0, passed = 0;
try {
  const groups = {};
  for (const c of CASES) if (!only || c.name.includes(only)) (groups[c.query || ''] ||= []).push(c);
  for (const [query, cases] of Object.entries(groups)) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text()); });
    await page.goto(`http://localhost:${PORT}/?lang=en&quality=low&${query}`);
    await page.waitForFunction(() => window.__ui || /error/i.test(document.getElementById('load-text')?.textContent || ''), null, { timeout: 90000 });
    await page.evaluate(() => window.__game?.setDifficulty('normal'));   // cases assume FLL rules unless they switch
    for (const c of cases) {
      const t0 = Date.now();
      try {
        const res = await page.evaluate(c.run);
        const msg = c.check(res);
        if (msg === true) { passed++; console.log(`  ✓ ${c.name} (${Date.now() - t0} ms)`); }
        else { failed++; console.log(`  ✗ ${c.name}: ${msg}\n      ${JSON.stringify(res)}`); }
      } catch (e) {
        failed++; console.log(`  ✗ ${c.name}: ${e.message}`);
      }
    }
    if (errors.length) { failed++; console.log('  ✗ page errors:\n    ' + errors.join('\n    ')); }
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
