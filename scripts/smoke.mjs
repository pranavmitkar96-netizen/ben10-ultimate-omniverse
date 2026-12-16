/**
 * End-to-end smoke test of the production build with a real browser.
 * Boots the 3D engine (WebGL/SwiftShader), starts a game, transforms,
 * moves, opens the map and saves. Run after `pnpm build`:
 *   node scripts/smoke.mjs
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const APK_URL =
  'https://github.com/pranavmitkar96-netizen/ben10-ultimate-omniverse/releases/latest/download/app-debug.apk';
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
  // ── Mobile-width landing page (fresh browser, before the desktop flow) ──
  // Checks the two primary buttons fit on a 390 px phone, the layout does not
  // overflow and the hero Download APK button really downloads the APK.
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  });
  const mobile = await mobileContext.newPage();
  await mobile.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
  await mobile.waitForSelector('.landing', { timeout: 30000 });
  const overflow = await mobile.evaluate(() => {
    const l = document.querySelector('.landing');
    return l ? l.scrollWidth - l.clientWidth : -1;
  });
  assert.ok(overflow >= 0 && overflow <= 1, `mobile landing overflows horizontally by ${overflow}px`);
  for (const id of ['play-online', 'download-apk']) {
    const box = await mobile.locator(`[data-testid="${id}"]`).boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 391, `${id} is clipped on a 390px phone screen`);
  }
  await mobile.screenshot({ path: join(shots, '01-mobile-landing.png'), animations: 'disabled' });
  await mobile.locator('#download').scrollIntoViewIfNeeded();
  await mobile.waitForTimeout(250);
  await mobile.screenshot({ path: join(shots, '02-mobile-download.png'), animations: 'disabled' });
  await mobile.evaluate(() => {
    const l = document.querySelector('.landing');
    if (l) l.scrollTop = 0;
  });
  await mobile.waitForTimeout(150);
  const [mobileDownload] = await Promise.all([
    mobile.waitForEvent('download', { timeout: 180000 }),
    mobile.locator('[data-testid="download-apk"]').click(),
  ]);
  assert.equal(await mobileDownload.failure(), null, 'mobile APK download failed');
  assert.match(mobileDownload.suggestedFilename(), /\.apk$/i);
  await mobileContext.close();

  // ── Desktop landing page ──
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error' || msg.text().includes('favicon')) return;
    // A rate-limited GitHub API (403) is an expected condition: the landing page
    // falls back to its baked-in release metadata. Browsers still log the 403.
    if (/Failed to load resource: the server responded with a status of 403/.test(msg.text())) return;
    errors.push(`console: ${msg.text()}`);
  });

  await page.addInitScript(() => {
    localStorage.setItem(
      'ben10-ultimate-omniverse-settings-v1',
      JSON.stringify({ quality: 'low', sfxVolume: 0, musicVolume: 0, autoSave: false, screenShake: false }),
    );
  });

  await page.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
  await page.waitForSelector('.landing', { timeout: 30000 });
  assert.equal(await page.locator('.error-screen').count(), 0, 'engine showed a WebGL error screen');
  await page.screenshot({ path: join(shots, '03-desktop-landing.png'), animations: 'disabled' });

  // The homepage must offer both choices immediately.
  for (const id of ['play-online', 'download-apk', 'download-apk-section']) {
    assert.ok(await page.locator(`[data-testid="${id}"]`).isVisible(), `${id} is not visible`);
  }
  for (const id of ['download-apk', 'download-apk-section']) {
    assert.equal(
      await page.locator(`[data-testid="${id}"]`).getAttribute('href'),
      APK_URL,
      `${id} does not point at the latest release alias`,
    );
  }
  const landingText = await page.locator('.landing').innerText();
  assert.match(landingText, /Ben 10 Ultimate Omniverse/);
  assert.match(landingText, /v\d+\.\d+\.\d+/);
  assert.match(landingText, /\d+(\.\d+)? MB/);
  assert.match(landingText, /Android 5\.1\+ \(API 22\)/);
  assert.match(landingText, /Release date/i);
  assert.match(landingText, /Installation instructions/);
  assert.match(landingText, /Play Online/);

  // The advertised APK URL must really serve an Android package right now.
  const apkHead = await fetch(APK_URL, { method: 'HEAD', redirect: 'follow' });
  assert.equal(apkHead.status, 200, `APK HEAD returned ${apkHead.status}`);
  const apkBytes = Number(apkHead.headers.get('content-length') ?? 0);
  assert.ok(apkBytes > 1_000_000, `APK content-length is only ${apkBytes}`);
  assert.match(apkHead.headers.get('content-type') ?? '', /android\.package-archive/, 'APK content-type is wrong');

  await page.locator('#download').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(shots, '04-download-section.png'), animations: 'disabled' });

  // Clicking Download APK must trigger a real browser download of the real file.
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 180000 }),
    page.locator('[data-testid="download-apk-section"]').click(),
  ]);
  await page.waitForSelector('[data-testid="dl-started"]', { timeout: 15000 });
  assert.equal(await download.failure(), null, 'desktop APK download failed');
  assert.match(download.suggestedFilename(), /\.apk$/i, `unexpected file name ${download.suggestedFilename()}`);
  const apkPath = await download.path();
  const apkSize = apkPath ? statSync(apkPath).size : 0;
  assert.ok(apkSize > 1_000_000, `downloaded APK is only ${apkSize} bytes`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(shots, '05-download-started.png'), animations: 'disabled' });

  // Play Online enters the real game.
  await page.locator('[data-testid="play-online"]').click();
  await page.waitForSelector('.landing', { state: 'detached', timeout: 10000 });
  await page.waitForSelector('.menu', { timeout: 180000 });
  await page.screenshot({ path: join(shots, '06-menu.png') });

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
  await page.screenshot({ path: join(shots, '07-gameplay.png') });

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
  await page.screenshot({ path: join(shots, '08-omnitrix.png') });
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
  await page.screenshot({ path: join(shots, '09-world-map.png') });
  await page.keyboard.press('Escape');
  await page.waitForSelector('.map-canvas-wrap', { state: 'detached', timeout: 10000 });

  // Pause, save, resume.
  await page.keyboard.press('Escape');
  await page.waitForSelector('.pause-grid', { timeout: 10000 });
  await page.screenshot({ path: join(shots, '10-pause.png') });
  await page.getByRole('button', { name: /save game/i }).click();
  const saved = await page.evaluate(() => Object.keys(localStorage).some((k) => k.includes('save')));
  assert.ok(saved, 'manual save did not write to localStorage');
  const pause = page.locator('.pause-grid');
  await pause.getByRole('button', { name: /^resume$/i }).click();
  await page.waitForSelector('.pause-grid', { state: 'detached', timeout: 10000 });

  assert.deepEqual(errors, [], `runtime errors:\n${errors.join('\n')}`);
  console.log(
    `SMOKE OK · landing + real APK download on desktop and 390px mobile · ${startAlien} -> Four Arms · movement, Omnitrix, map, pause and save all working`,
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
