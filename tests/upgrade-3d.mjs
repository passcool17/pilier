// Mise à jour depuis la v2.2.2 (869f152) : les données locales restent, l’ancien cache part,
// l’app marche hors ligne et une démo 3D déjà ouverte aussi. node tests/upgrade-3d.mjs
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT ?? '/workspace/pilier-work/node_modules/playwright-core/index.mjs');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLD = process.env.FROM ?? '869f152';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pilier-up-'));
execSync('git -C "' + ROOT + '" archive ' + OLD + ' | tar x -C "' + tmp + '"');
let dir = tmp;
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', mp3: 'audio/mpeg' };
const server = http.createServer((req, res) => {
  let f = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/pilier/, ''));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f).slice(1)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port + '/pilier/';
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0; const fails = [], errors = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, locale: 'fr-CA', timezoneId: 'America/Toronto' });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const report = {};
try {
  await page.goto(BASE); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await page.locator('h1').waitFor();
  report.before = await page.evaluate(() => caches.keys());
  ok(report.before.includes('pilier-v2.2.2'), 'v2.2.2 installée ' + report.before);
  // Données posées avec le code de la v2.2.2 elle-même.
  await page.evaluate(async () => {
    const S = await import(new URL('js/core/state.js', location.href));
    const E = await import(new URL('js/core/engine.js', location.href));
    const t = Date.now() - 86400000;
    S.update((s) => {
      s.profile = 'fille'; s.settings.theme = 'dark'; s.settings.restSec = 75;
      for (const id of ['homme', 'fille']) {
        const p = s.people[id];
        p.weights.goblet = 20; p.holdSec = 35; p.backLog[E.dayKey(t)] = 'stiff';
        p.sessions.unshift({ id: 's' + id, startedAt: t, endedAt: t + 1800000, feel: 'ok', durationSec: 1800, entries: [{ exerciseId: 'goblet', skipped: false, sets: [{ round: 1, side: null, done: true, weight: 15, reps: 12, seconds: null, effort: 'ok' }] }] });
        p.extras.unshift({ id: 'm' + id, kind: 'morning', startedAt: t, durationSec: 360 });
        const b = { id: 'b' + id, day: E.dayKey(t), createdAt: t, preset: 'biceps', name: 'Curl biceps', sets: 3, reps: 17, weight: 15, mode: 'two' };
        E.putBonus(p, b); E.rememberBonus(p, b);
      }
    });
    localStorage.setItem('pilier-v1', '{"garde":true}');
  });
  await page.reload(); await page.locator('h1').waitFor();
  const seed = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
  dir = ROOT;
  await page.reload();
  await page.getByText('Une nouvelle version est prête').waitFor({ timeout: 30000 });
  await Promise.all([page.waitForEvent('load'), page.locator('.update button').click()]);
  await page.locator('h1').waitFor();
  await page.waitForFunction(async () => !(await caches.keys()).some((k) => k.includes('2.2.2')), null, { timeout: 15000 });
  report.after = await page.evaluate(() => caches.keys());
  ok(report.after.includes('pilier-v2.3.0') && !report.after.some((k) => k.includes('2.2.2')), 'cache remplacé ' + report.after);
  const after = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
  ok(after === seed, 'données locales identiques après la mise à jour');
  ok(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'thème gardé');
  const loaded = await page.evaluate(async () => (await import(new URL('js/core/state.js', location.href))).get());
  ok(loaded.profile === 'fille' && loaded.people.fille.sessions.length === 1 && loaded.people.homme.bonus.length === 1 && loaded.settings.restSec === 75, 'données relues ' + JSON.stringify(loaded.settings));
  report.keys = Object.keys(JSON.parse(after)); report.dataBytes = after.length;
  ok(!report.after.some((k) => k.endsWith('demo3d')), 'aucune démo 3D gardée avant ouverture');

  const openDemo = async (key) => {
    await page.evaluate(async (k) => { (await import(new URL('js/demo3d/viewer.js', location.href))).openDemo(k, k); }, key);
    await page.waitForFunction(() => { const s = document.querySelector('.d3')?.dataset.state; return s && s !== 'loading'; }, null, { timeout: 30000 });
    return page.evaluate(() => ({ state: document.querySelector('.d3').dataset.state, sex: document.querySelector('.d3').dataset.sex, text: document.querySelector('.d3-state').textContent }));
  };
  const closeDemo = async () => { await page.keyboard.press('Escape'); await page.locator('dialog.d3-sheet').waitFor({ state: 'detached' }); };
  const on = await openDemo('goblet');
  ok(on.state === 'ready' && on.sex === 'female', 'démo en ligne ' + JSON.stringify(on));
  await closeDemo();
  await page.goto(BASE + '#/progres'); await page.locator('h1').waitFor();
  await ctx.setOffline(true);
  await page.reload(); await page.locator('h1').waitFor();
  const off = await openDemo('goblet');
  ok(off.state === 'ready', 'démo déjà vue hors ligne ' + JSON.stringify(off));
  await closeDemo();
  const miss = await openDemo('rower');
  ok(miss.state === 'error' && /Hors ligne/.test(miss.text), 'démo jamais vue hors ligne : message ' + JSON.stringify(miss));
  await closeDemo();
  await ctx.setOffline(false);
  await openDemo('goblet');
  await page.getByRole('button', { name: 'Garder les démos hors ligne' }).click();
  await page.getByText(/prêtes hors ligne/).waitFor({ timeout: 60000 });
  report.kept = await page.evaluate(async () => { const c = await caches.open('pilier-v2.3.0-demo3d'); let n = 0; const ks = await c.keys(); for (const k of ks) n += (await (await c.match(k)).arrayBuffer()).byteLength; return { files: ks.length, megabytes: +(n / 1e6).toFixed(2) }; });
  await closeDemo();
  await ctx.setOffline(true);
  await page.reload(); await page.locator('h1').waitFor();
  ok((await openDemo('rower')).state === 'ready', 'rameur hors ligne après téléchargement');
  await closeDemo();
  ok(await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage)))) === seed, 'données locales identiques à la fin');
} catch (e) { fails.push('interruption : ' + e.message.split('\n')[0]); }
await browser.close(); server.close(); fs.rmSync(tmp, { recursive: true, force: true });
// Seul le clip volontairement absent hors ligne peut produire une erreur réseau.
for (const e of errors) if (!/Failed to load resource|ERR_INTERNET_DISCONNECTED|ERR_FAILED|Failed to fetch/.test(e)) fails.push('console : ' + e);
console.log(JSON.stringify({ pass, fails, ...report }, null, 1));
process.exit(fails.length ? 1 : 0);
