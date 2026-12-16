/**
 * End-to-end smoke test of the production build with a real browser.
 * Boots the 3D engine (WebGL/SwiftShader), starts a game, transforms,
 * moves, opens the map and saves. Run after `pnpm build`:
 *   node scripts/smoke.mjs
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const root = normalize(join(here, '..', 'dist'));
const shots = join(here, '..', 'smoke-artifacts');
if (!existsSync(root)) throw new Error('dist/ is missing — run `pnpm build` first');
mkdirSync(shots, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = normalize(join(root, pathname));
    if (!file.startsWith(root)) throw new Error('bad path');
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
});
await new Promise((resolve) => server.listen(4173, resolve));

const errors = [];
let browser;
let page;
try {
  browser = await chromium.launch({
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('favicon')) {
      errors.push(`console: ${msg.text()}`);
    }
  });

  await page.addInitScript(() => {
    localStorage.setItem(
      'ben10-ultimate-omniverse-settings-v1',
      JSON.stringify({ quality: 'low', sfxVolume: 0, musicVolume: 0, autoSave: false, screenShake: false }),
    );
  });

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
  await page.waitForSelector('.menu', { timeout: 180000 });
  assert.equal(await page.locator('.error-screen').count(), 0, 'engine showed a WebGL error screen');
  await page.screenshot({ path: join(shots, '01-menu.png') });

  const canvas = await page.locator('#game-canvas').boundingBox();
  assert.ok(canvas && canvas.width > 300 && canvas.height > 200, 'game canvas has no size');

  await page.getByRole('button', { name: /new game/i }).click();
  await page.waitForSelector('.hud', { timeout: 30000 });
  await page.waitForTimeout(700);

  // Click through the chapter intro.
  for (let i = 0; i < 40; i++) {
    if ((await page.locator('.dialogue').count()) === 0) break;
    await page.locator('.dialogue').click();
    await page.waitForTimeout(120);
  }
  await page.waitForSelector('.hud-tl', { timeout: 10000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(shots, '02-gameplay.png') });

  const startAlien = (await page.locator('.hero-name').first().textContent())?.trim();
  assert.ok(startAlien, 'HUD does not show an alien name');

  // Movement must update the engine position.
  const before = await page.evaluate(() => window.__BEN10__.getState().playerPos);
  await page.keyboard.down('w');
  await page.waitForTimeout(1100);
  await page.keyboard.up('w');
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => window.__BEN10__.getState().playerPos);
  assert.ok(
    Math.hypot(after.x - before.x, after.z - before.z) > 1,
    `player did not move (${before.x.toFixed(2)},${before.z.toFixed(2)}) -> (${after.x.toFixed(2)},${after.z.toFixed(2)})`,
  );

  // Omnitrix: all 41 aliens present, transform into a starter alien.
  await page.locator('.omni-btn').click();
  await page.waitForSelector('.wheel-wrap', { timeout: 10000 });
  const nodes = await page.locator('.wheel-node').count();
  assert.equal(nodes, 41, `Omnitrix wheel rendered ${nodes} aliens instead of 41`);
  await page.screenshot({ path: join(shots, '03-omnitrix.png') });
  await page.locator('.wheel-node[title="Four Arms"]').click({ force: true });
  const transformBtn = page.locator('.wheel-side .big-btn');
  await page.waitForFunction(
    () => {
      const b = document.querySelector('.wheel-side .big-btn');
      return !!b && !b.disabled;
    },
    undefined,
    { timeout: 20000 },
  );
  await transformBtn.click();
  await page.waitForFunction(
    () => document.querySelector('.hero-name')?.textContent?.includes('Four Arms'),
    undefined,
    { timeout: 15000 },
  );

  // Attack + ability keys should not throw.
  await page.keyboard.press('j');
  await page.keyboard.press('k');
  await page.waitForTimeout(700);

  // World map opens and closes with the keyboard.
  await page.keyboard.press('m');
  await page.waitForSelector('.map-canvas-wrap', { timeout: 10000 });
  await page.screenshot({ path: join(shots, '04-world-map.png') });
  await page.keyboard.press('Escape');
  await page.waitForSelector('.map-canvas-wrap', { state: 'detached', timeout: 10000 });

  // Pause, save, resume.
  await page.keyboard.press('Escape');
  await page.waitForSelector('.pause-grid', { timeout: 10000 });
  await page.screenshot({ path: join(shots, '05-pause.png') });
  await page.getByRole('button', { name: /save game/i }).click();
  const saved = await page.evaluate(() => Object.keys(localStorage).some((k) => k.includes('save')));
  assert.ok(saved, 'manual save did not write to localStorage');
  const pause = page.locator('.pause-grid');
  await pause.getByRole('button', { name: /^resume$/i }).click();
  await page.waitForSelector('.pause-grid', { state: 'detached', timeout: 10000 });

  assert.deepEqual(errors, [], `runtime errors:\n${errors.join('\n')}`);
  console.log(
    `SMOKE OK · ${startAlien} -> Four Arms · movement, Omnitrix, map, pause and save all working`,
  );
} catch (err) {
  if (page) await page.screenshot({ path: join(shots, 'failure.png') }).catch(() => undefined);
  console.error(err);
  if (errors.length) console.error(errors.join('\n'));
  process.exitCode = 1;
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
