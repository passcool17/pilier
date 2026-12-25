// Vérifie les quatre corrections de la v2.0.1. BASE=… SHOTS=… node tests/v201.mjs
import { chromium } from '/workspace/pilier-work/node_modules/playwright-core/index.mjs';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE ?? 'http://127.0.0.1:8766/pilier/';
const SHOTS = process.env.SHOTS ?? '/tmp/pilier-v201';
mkdirSync(SHOTS, { recursive: true });
let pass = 0; const fails = [], errors = [], net = [], boxes = {};
const ok = (c, m) => { if (c) pass++; else fails.push(m); };
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
async function open(viewport) {
  const ctx = await browser.newContext({ viewport, hasTouch: viewport.width < 1000, locale: 'fr-CA', timezoneId: 'America/Toronto' });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => { const why = r.failure()?.errorText; if (!(why === 'net::ERR_ABORTED' && /favicon|[.]mp3/.test(r.url()))) net.push(why + ' ' + r.url()); });
  page.on('response', (r) => { if (r.status() >= 400) net.push(r.status() + ' ' + r.url()); });
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
const btn = (page, name) => page.getByRole('button', { name, exact: true });
async function toSet(page, feel) {
  await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
  await btn(page, feel).click();
  await btn(page, 'Commencer l’échauffement').click();
  while (!(await btn(page, 'Juste bien').count())) await btn(page, 'Fait, suivant').click();
  await page.waitForTimeout(600);
}
for (const [w, h] of [[915, 412], [412, 915], [1280, 800]]) {
  for (const feel of ['Ça va', 'Mal']) {
    const { ctx, page } = await open({ width: w, height: h });
    await toSet(page, feel);
    const id = w + 'x' + h + ' ' + feel;
    const b = await page.evaluate(() => {
      const r = (s) => { const x = document.querySelector(s).getBoundingClientRect(); return { top: +x.top.toFixed(1), bottom: +x.bottom.toFixed(1) }; };
      const text = document.querySelector('.player-text'), body = document.querySelector('.player-body');
      return { title: document.querySelector('h1').textContent, reps: r('.stepper'), weights: r('.weights'), bar: r('.player-foot'), scrolled: text.scrollTop + body.scrollTop };
    });
    boxes[id] = b;
    ok(/Squat/.test(b.title), id + ' : squat attendu, ' + b.title);
    for (const k of ['reps', 'weights']) ok(b.scrolled === 0 && b[k].top >= 0 && b[k].bottom <= b.bar.top && b[k].bottom <= h, id + ' : ' + k + ' ' + b[k].bottom + ' > barre ' + b.bar.top);
    ok(!(await overflow(page)), id + ' : débordement');
    if (w === 915) await page.screenshot({ path: SHOTS + '/player-set-915x412-' + (feel === 'Mal' ? 'mal' : 'cava') + '.png' });
    if (w === 412 && feel === 'Ça va') await page.screenshot({ path: SHOTS + '/player-set-412x915.png' });
    // Sauter puis Annuler : même carte.
    const card = () => page.evaluate(() => document.querySelector('h1').textContent + ' | ' + document.querySelector('.player-top p').textContent);
    const skipUndo = async (label) => {
      const before = await card();
      await page.getByRole('button', { name: 'Sauter ce mouvement' }).click();
      const skipped = await card();
      await btn(page, 'Annuler').click();
      const after = await card();
      ok(skipped !== before && after === before, id + ' ' + label + ' : ' + before + ' → ' + skipped + ' → ' + after);
    };
    await skipUndo('série 1');
    // Aussi plus loin dans le mouvement, après des séries faites.
    for (let i = 0; i < 3; i++) {
      await btn(page, 'Juste bien').click();
      const rest = btn(page, 'Passer le repos'); // pas de repos entre les deux côtés
      if (await rest.count()) await rest.click();
    }
    await skipUndo('plus loin');
    await ctx.close();
  }
}
// Toutes les cartes de série, pour les trois états du dos, en paysage : poids et répétitions au-dessus de la barre.
const walked = {};
for (const feel of ['Ça va', 'Raide', 'Mal']) {
  const { ctx, page } = await open({ width: 915, height: 412 });
  await toSet(page, feel);
  let cards = 0, guard = 0; const hidden = new Set();
  while (guard++ < 120 && !(await btn(page, 'Terminer la séance').count())) {
    if (await btn(page, 'Juste bien').count()) {
      const r = await page.evaluate(() => {
        const bar = document.querySelector('.player-foot').getBoundingClientRect().top;
        return { title: document.querySelector('h1').textContent, bad: [...document.querySelectorAll('.weights, .stepper')].filter((x) => x.getBoundingClientRect().bottom > bar).length };
      });
      cards++; if (r.bad) hidden.add(r.title);
      await btn(page, 'Juste bien').click();
    } else if (await btn(page, 'Passer le repos').count()) await btn(page, 'Passer le repos').click();
    else await btn(page, 'Fait, suivant').click();
  }
  walked[feel] = cards;
  ok(cards > 0 && !hidden.size, 'paysage ' + feel + ' : cachés ' + [...hidden].join(', '));
  await ctx.close();
}
// /progres/ en direct puis hors ligne, champ d’import, service worker.
const { ctx, page } = await open({ width: 412, height: 915 });
const res = await page.goto(BASE + 'progres/');
await page.waitForURL(/#.progres$/); await page.locator('h1').waitFor();
ok(res.status() === 200, 'progres/ en ligne ' + res.status());
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForFunction(async () => (await (await caches.open('pilier-v2.2.1-audio')).keys()).length === 68, null, { timeout: 90000, polling: 500 });
await page.reload(); await page.locator('h1').waitFor();
const sw = await page.evaluate(async () => ({ state: (await navigator.serviceWorker.getRegistration()).active.state, caches: await caches.keys() }));
ok(sw.state === 'activated' && sw.caches.includes('pilier-v2.2.1') && !sw.caches.some((k) => k.includes('2.0.0')), 'SW ' + JSON.stringify(sw));
ok(await page.locator('#import-file').getAttribute('aria-label') === 'Fichier de sauvegarde Pilier à importer', 'nom du champ d’import');
await page.addScriptTag({ path: process.env.AXE ?? '/workspace/pilier-work/node_modules/axe-core/axe.min.js' });
const axe = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'rule', values: ['label'] } })).violations.length);
ok(axe === 0, 'axe label ' + axe);
await ctx.setOffline(true);
for (const path of ['progres/', 'progres']) {
  await page.goto('about:blank');
  await page.goto(BASE + path); await page.locator('h1').waitFor();
  ok(await page.locator('#import-file').count() === 1 && !(await overflow(page)), 'hors ligne ' + path);
}
await ctx.close();
await browser.close();
console.log(JSON.stringify({ pass, fail: fails.length, fails, console: [...new Set(errors)], network: [...new Set(net)], sw, walked, boxes }));
process.exit(fails.length || errors.length || net.length ? 1 : 0);
