/**
 * Checks the DEPLOYED GitHub Pages site with a real browser (desktop + phone).
 * Run via the `live` job in the workflow (workflow_dispatch) or locally:
 *   node scripts/live-check.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = dirname(fileURLToPath(import.meta.url));
const LIVE_URL = process.env.LIVE_URL || 'https://pranavmitkar96-netizen.github.io/ben10-ultimate-omniverse/';
const APK_URL =
  process.env.APK_URL ||
  'https://github.com/pranavmitkar96-netizen/ben10-ultimate-omniverse/releases/latest/download/app-debug.apk';
const shots = join(here, '..', 'live-artifacts');
if (!existsSync(shots)) mkdirSync(shots, { recursive: true });

const errors = [];
let browser;
let page;
try {
  const res = await fetch(LIVE_URL, { redirect: 'follow' });
  assert.equal(res.status, 200, `live site returned HTTP ${res.status}`);
  const html = await res.text();
  assert.match(html, /Ben 10: Ultimate Omniverse/, 'live HTML is not the game site');
  console.log(`live HTML ${res.status} · ${html.length} bytes · cache-control: ${res.headers.get('cache-control')}`);

  browser = await chromium.launch({
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });

  // ── Phone-width visitor ──
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  });
  const mobile = await mobileContext.newPage();
  const mobileErrors = [];
  mobile.on('pageerror', (err) => mobileErrors.push(err.message));
  await mobile.goto(LIVE_URL, { waitUntil: 'load' });
  await mobile.waitForSelector('.landing', { timeout: 30000 });
  for (const id of ['play-online', 'download-apk']) {
    assert.ok(await mobile.locator(`[data-testid="${id}"]`).isVisible(), `mobile live site: ${id} not visible`);
  }
  await mobile.screenshot({ path: join(shots, 'live-mobile-landing.png'), animations: 'disabled' });
  assert.deepEqual(mobileErrors, [], `mobile page errors: ${mobileErrors.join(' | ')}`);
  await mobileContext.close();

  // ── Desktop visitor ──
  page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error' || msg.text().includes('favicon')) return;
    if (/Failed to load resource: the server responded with a status of 403/.test(msg.text())) return; // rate-limited metadata API
    errors.push(`console: ${msg.text()}`);
  });
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        'ben10-ultimate-omniverse-settings-v1',
        JSON.stringify({ quality: 'low', sfxVolume: 0, musicVolume: 0, autoSave: false, screenShake: false }),
      );
    } catch {
      /* ignore */
    }
  });

  await page.goto(LIVE_URL, { waitUntil: 'load' });
  await page.waitForSelector('.landing', { timeout: 30000 });
  assert.equal(await page.locator('.error-screen').count(), 0, 'live site showed an error screen');
  await page.screenshot({ path: join(shots, 'live-desktop-landing.png'), animations: 'disabled' });

  const href = await page.locator('[data-testid="download-apk"]').getAttribute('href');
  assert.equal(href, APK_URL, 'live download button does not point at the latest APK alias');
  const head = await fetch(APK_URL, { method: 'HEAD', redirect: 'follow' });
  assert.equal(head.status, 200, `live APK HEAD returned ${head.status}`);
  const apkBytes = Number(head.headers.get('content-length') ?? 0);
  assert.ok(apkBytes > 1_000_000, `live APK is only ${apkBytes} bytes`);

  await page.locator('#download').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(shots, 'live-desktop-download-section.png'), animations: 'disabled' });

  // Play Online must boot the real game from the deployed bundle.
  await page.locator('[data-testid="play-online"]').click();
  await page.waitForSelector('.landing', { state: 'detached', timeout: 10000 });
  await page.waitForSelector('.menu', { timeout: 180000 });
  assert.equal(await page.locator('.error-screen').count(), 0, 'live Play Online showed an error screen');
  await page.screenshot({ path: join(shots, 'live-desktop-menu.png') });
  assert.deepEqual(errors, [], `desktop page errors:\n${errors.join('\n')}`);
  console.log(`LIVE CHECK OK · ${LIVE_URL} · landing, APK (${apkBytes} bytes) and Play Online verified in a browser`);
} catch (err) {
  if (page) await page.screenshot({ path: join(shots, 'live-failure.png') }).catch(() => undefined);
  console.error(err);
  if (errors.length) console.error(errors.join('\n'));
  process.exitCode = 1;
} finally {
  await browser?.close();
}
