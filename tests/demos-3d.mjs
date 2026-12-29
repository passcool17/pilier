// Vérifie les démos 3D : chaque mouvement de Pilier est dans la table, chaque clip associé existe
// et se charge dans le lecteur (homme et femme) avec moins de 100 appels de dessin.
// node tests/demos-3d.mjs            (sert le dépôt localement)
// BASE=https://passcool17.github.io/pilier/ node tests/demos-3d.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as X from '../js/data/exercises.js';
import { DEMOS, demoKey } from '../js/data/demos-3d.js';
import { FEELS } from '../js/data/plans.js';
import { PROFILES } from '../js/data/profiles.js';
import { sessionSteps, liftFor } from '../js/core/engine.js';
import { JARGON } from './jargon.mjs';
import { audit } from './p3.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT ?? '/workspace/pilier-work/node_modules/playwright-core/index.mjs');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'demo3d/data');
let pass = 0; const fails = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };

// 1. Tous les mouvements, pour chaque version de séance.
const moves = new Map();
const add = (m) => moves.set(demoKey(m), m);
[...Object.values(X.LIFTS), ...X.WARMUPS, ...X.STRETCHES, ...X.BONUS, ...X.MORNING, ...Object.values(X.BODY), X.ROWER].forEach(add);
for (const feel of Object.keys(FEELS)) for (const s of sessionSteps(feel)) {
  if (s.move) add(s.move);
  if (s.exId) add(liftFor(s.exId, feel));
}
for (const key of moves.keys()) ok(DEMOS.exercises[key], 'mouvement absent de la table : ' + key);
for (const key of Object.keys(DEMOS.exercises)) ok(moves.has(key), 'entrée en trop dans la table : ' + key);

// 2. Fichiers de chaque clip, pour chaque profil.
const sexes = Object.keys(PROFILES).map((p) => DEMOS.model[p]);
ok(new Set(sexes).size === 2 && sexes.every((s) => s === 'male' || s === 'female'), 'un modèle par profil');
const used = new Set(), need = new Set();
const mapped = [], unmapped = [];
for (const [key, e] of Object.entries(DEMOS.exercises)) {
  if (e.note) for (const j of JARGON) ok(!j.test(e.note), key + ' : jargon dans la note');
  if (!e.parts?.length) { unmapped.push(key); ok(!!e.none, key + ' : raison manquante'); continue; }
  mapped.push(key);
  for (const p of e.parts) {
    used.add(p.clip);
    ok(e.parts.length === 1 || !!p.label, key + ' : nom de partie manquant');
    ok(DEMOS.clips[p.clip], key + ' → ' + p.clip + ' : clip inconnu');
  }
}
for (const id of Object.keys(DEMOS.clips)) ok(used.has(id), 'clip inutilisé : ' + id);
const has = (f) => { need.add(f); return fs.existsSync(path.join(DATA, f)); };
const pairOk = (dir, n) => [n + '.json', n + '.bin'].every((f) => has(dir + '/' + f));
for (const id of used) for (const sex of sexes) {
  const f = 'clips/' + id + '-' + sex + '.bin';
  if (!has(f)) { ok(false, 'fichier manquant : ' + f); continue; }
  const b = fs.readFileSync(path.join(DATA, f));
  ok(b.toString('latin1', 0, 4) === 'TTF1', f + ' : pas un clip TTF1');
  const head = JSON.parse(b.subarray(8, b.readUInt32LE(4)).toString());
  ok(head.rig.endsWith('-' + sex), f + ' : corps ' + head.rig);
  ok(pairOk('rigs', head.rig), f + ' : corps manquant ' + head.rig);
  for (const g of [head.prop, head.stationary, ...(head.pieces ?? []).map((p) => p[0]), ...(head.rigid ?? [])].filter(Boolean)) ok(pairOk('equipment', g), f + ' : matériel manquant ' + g);
  ok(has('skins/' + sex + '.jpg'), 'peau manquante ' + sex);
  const m = DEMOS.clips[id]?.muscles ?? [];
  ok(m.length > 0 && m.length === head.counts.length - 1, f + ' : ' + m.length + ' muscles pour ' + (head.counts.length - 1) + ' zones');
}
const shipped = fs.readdirSync(DATA, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(DATA, f)).isFile());
const extra = shipped.filter((f) => !need.has(f));
ok(!extra.length, 'fichiers 3D inutiles : ' + extra.slice(0, 5).join(', '));
const bytes = shipped.reduce((t, f) => t + fs.statSync(path.join(DATA, f)).size, 0);
for (const l of ['talktofit', 'gym3d', 'three']) ok(/MIT/i.test(fs.readFileSync(path.join(ROOT, 'demo3d/LICENSE-' + l + '.txt'), 'utf8')), 'licence ' + l);
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
for (const f of ['js/data/demos-3d.js', 'js/ui/demo3d.js', 'js/demo3d/viewer.js', 'css/demo3d.css']) ok(sw.includes('"' + f + '"'), f + ' pas dans le cache de l’app');
ok(!/"demo3d\//.test(sw), 'les fichiers 3D ne doivent pas être préchargés');

// 3. Navigateur.
let server, BASE = process.env.BASE;
if (!BASE) {
  const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', mp3: 'audio/mpeg' };
  server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/pilier/, '');
    let f = path.join(ROOT, p);
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f).slice(1)] ?? 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  BASE = 'http://127.0.0.1:' + server.address().port + '/pilier/';
}
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
async function open(width, height, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2.625, hasTouch: true, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block', reducedMotion: 'reduce', ...opts });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  const got = []; page.on('request', (r) => got.push(r.url()));
  return { ctx, page, got };
}
const ready = async (page, clip) => {
  await page.waitForFunction((c) => { const d = document.querySelector('.d3'); return d && d.dataset.state !== 'loading' && d.dataset.state && (d.dataset.state !== 'ready' || !c || d.dataset.clip === c); }, clip, { timeout: 30000 });
  return page.evaluate(() => { const d = document.querySelector('.d3'), dlg = d.closest('dialog'); return { state: d.dataset.state, clip: d.dataset.clip, sex: d.dataset.sex, stats: dlg.demo3d.stats(), muscles: d.querySelectorAll('.d3-muscle').length }; });
};
const stats = {};
try {
  // 3a. Depuis l’interface : rien de 3D avant le toucher, puis ouverture, fermeture, libération.
  for (const [w, hgt, profile] of [[412, 915, 'homme'], [915, 412, 'fille']]) {
    const { ctx, page, got } = await open(w, hgt);
    await page.goto(BASE + '#/guide'); await page.locator('h1').waitFor();
    if (profile === 'fille') await page.locator('.profile button', { hasText: 'Fille' }).click();
    await page.locator('.move-row', { hasText: X.LIFTS.goblet.name }).first().click();
    const trigger = page.getByTestId('demo3d');
    await trigger.waitFor();
    ok(!got.some((u) => /\/demo3d\//.test(u)), 'lecteur 3D chargé avant le toucher');
    await trigger.click();
    const r = await ready(page, 'dumbbell-goblet-squat');
    ok(r.state === 'ready' && r.sex === DEMOS.model[profile], profile + ' : ouverture ' + JSON.stringify(r));
    ok(r.stats?.pixelRatio <= 2, 'pixelRatio ' + r.stats?.pixelRatio);
    ok(got.some((u) => u.includes('dumbbell-goblet-squat-' + DEMOS.model[profile] + '.bin')), profile + ' : clip du mauvais modèle');
    ok(r.muscles === DEMOS.clips['dumbbell-goblet-squat'].muscles.length, 'liste des muscles');
    ok(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Fermer'), 'focus sur Fermer');
    const box = await page.locator('.d3-canvas').boundingBox();
    ok(box && box.width > 200 && box.height > 200 && box.y >= 0 && box.y + box.height <= hgt + 1, w + 'x' + hgt + ' : scène ' + JSON.stringify(box));
    ok(await page.evaluate(() => { const p = document.querySelector('dialog.d3-sheet').demo3d.player; return !p.playing; }), 'réduire les animations : démarre en pause');
    await page.evaluate(() => { window.__p = document.querySelector('dialog.d3-sheet').demo3d.player; window.__c = document.querySelector('.d3-canvas'); });
    await page.locator('.d3-muscle').first().click();
    ok(await page.locator('.d3-muscle').first().getAttribute('aria-pressed') === 'true', 'choisir un muscle');
    const problems = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 ? ['débordement'] : []);
    ok(!problems.length, w + ' ' + problems);
    await page.getByRole('button', { name: 'Lecture' }).click();
    const f0 = await page.evaluate(() => window.__p.frame); await page.waitForTimeout(400);
    ok(await page.evaluate(() => window.__p.frame) !== f0, 'la lecture avance');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(150); const hid = await page.evaluate(() => window.__p.frame); await page.waitForTimeout(300);
    ok(await page.evaluate(() => window.__p.frame) === hid, 'pause quand la page est cachée');
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => window.__p.frame) !== hid, 'reprise au retour');
    await page.keyboard.press('Escape');
    await page.locator('dialog.d3-sheet').waitFor({ state: 'detached' });
    ok(await page.evaluate(() => window.__p.stats() === null && window.__c.getContext('webgl2').isContextLost()), 'lecteur libéré à la fermeture');
    ok(await page.evaluate(() => document.activeElement?.dataset.testid === 'demo3d'), 'focus rendu au bouton');
    await ctx.close();
  }

  // 3b. Accessibilité du tiroir seul.
  {
    const { ctx, page } = await open(412, 915);
    await page.goto(BASE + '#/progres'); await page.locator('h1').waitFor();
    await page.evaluate(async () => { const v = await import(new URL('js/demo3d/viewer.js', location.href)); v.openDemo('mobility', 'Réveiller les articulations'); });
    const r = await ready(page, DEMOS.exercises.mobility.parts[0].clip);
    ok(r.state === 'ready', 'mobility ouverte');
    const a = await audit(page); ok(!a.length, 'accessibilité : ' + a.join(' | '));
    const axe = process.env.AXE ?? '/workspace/pilier-work/node_modules/axe-core/axe.min.js';
    if (fs.existsSync(axe)) {
      await page.addScriptTag({ path: axe });
      const v = await page.evaluate(async () => (await window.axe.run(document.querySelector('.d3-sheet'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } })).violations.map((x) => x.id + ' ' + x.nodes[0].target.join(' ')));
      ok(!v.length, 'axe : ' + v.join(' | '));
    }
    await page.getByRole('button', { name: DEMOS.exercises.mobility.parts[1].label, exact: true }).click();
    ok((await ready(page, DEMOS.exercises.mobility.parts[1].clip)).state === 'ready', 'changer de partie');
    await page.evaluate(() => { location.hash = '#/'; });
    await page.locator('dialog.d3-sheet').waitFor({ state: 'detached' });
    await page.goto(BASE + '#/progres'); await page.getByTestId('add-bonus').click();
    await page.locator('.bonus-sheet [data-preset="triceps"]').click();
    ok(await page.locator('.bonus-sheet [data-testid="demo3d"]').getAttribute('data-demo') === 'triceps', 'bouton bonus suit le choix');
    await page.locator('.bonus-sheet [data-testid="demo3d"]').click();
    ok((await ready(page, DEMOS.exercises.triceps.parts[0].clip)).state === 'ready', 'démo bonus');
    await ctx.close();
  }

  // 3c. Mouvement sans démo.
  {
    const { ctx, page } = await open(412, 915);
    await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
    await page.getByRole('button', { name: 'Commencer l’échauffement', exact: true }).click();
    const first = sessionSteps('ok')[1].move;
    const shown = page.locator('.player-media [data-demo="' + demoKey(first) + '"]');
    await shown.waitFor();
    ok((await shown.getAttribute('data-testid')) === (DEMOS.exercises[demoKey(first)].parts.length ? 'demo3d' : 'demo3d-none'), 'carte de séance ' + first.id);
    await ctx.close();
  }

  // 3d. Chaque clip, pour chaque modèle, dans le vrai lecteur.
  {
    const { ctx, page } = await open(412, 915, { deviceScaleFactor: 1 });
    await page.goto(BASE + '#/'); await page.locator('h1').waitFor();
    await page.evaluate(async () => {
      const { ExercisePlayer } = await import(new URL('demo3d/player.js', location.href).href);
      const c = document.createElement('canvas'); Object.assign(c.style, { width: '300px', height: '300px', position: 'fixed', top: 0, left: 0 }); document.body.append(c);
      window.__pl = new ExercisePlayer(c, { data: new URL('demo3d/data', location.href).href });
      window.__pl.pause();
    });
    for (const id of used) for (const sex of sexes) {
      const res = await page.evaluate(async ([id, sex, shares]) => {
        try { const loaded = await window.__pl.load(id, sex, shares); return { loaded, ...window.__pl.stats() }; } catch (e) { return { error: String(e.message ?? e) }; }
      }, [id, sex, (DEMOS.clips[id]?.muscles ?? []).map((m) => m[1])]);
      stats[id + '-' + sex] = res;
      ok(res.loaded && res.frames > 1 && res.triangles > 1000, id + ' ' + sex + ' ne se charge pas ' + JSON.stringify(res));
      ok(res.calls > 0 && res.calls < 100, id + ' ' + sex + ' : ' + res.calls + ' appels de dessin');
    }
    await page.evaluate(() => window.__pl.dispose());
    await ctx.close();
  }
} catch (e) { fails.push('interruption : ' + e.message.split('\n')[0]); }
await browser.close(); server?.close();
for (const e of new Set(errors)) if (!e.includes('Service Worker registration blocked by Playwright')) fails.push('console/réseau : ' + e);
const list = Object.values(stats).filter((s) => s.calls);
console.log(JSON.stringify({ pass, fails, exercises: moves.size, mapped: mapped.length, unmapped, clips: used.size, files: shipped.length, megabytes: +(bytes / 1e6).toFixed(2),
  maxCalls: Math.max(...list.map((s) => s.calls)), maxTriangles: Math.max(...list.map((s) => s.triangles)), loaded: list.length }, null, 1));
if (process.env.STATS) fs.writeFileSync(process.env.STATS, JSON.stringify(stats, null, 1));
process.exit(fails.length ? 1 : 0);
