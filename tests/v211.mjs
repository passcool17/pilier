// Vérifie la v2.1.1 : dessins sur toutes les cartes, animation, carte de maintien en paysage. BASE=… SHOTS=… node tests/v211.mjs
import { chromium } from '/workspace/pilier-work/node_modules/playwright-core/index.mjs';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE ?? 'http://127.0.0.1:8766/pilier/';
const SHOTS = process.env.SHOTS ?? '/tmp/pilier-v211';
mkdirSync(SHOTS, { recursive: true });
let pass = 0; const fails = [], errors = [], net = [], holds = {}, axeFound = [], cards = [];
const ok = (c, m) => { if (c) pass++; else fails.push(m); };
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
async function open(viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: viewport.width < 1000, locale: 'fr-CA', timezoneId: 'America/Toronto', ...opts });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => { const why = r.failure()?.errorText; if (!(why === 'net::ERR_ABORTED' && /favicon|[.]mp3|[.]svg/.test(r.url()))) net.push(why + ' ' + r.url()); });
  page.on('response', (r) => { if (r.status() >= 400) net.push(r.status() + ' ' + r.url()); });
  return { ctx, page };
}
const btn = (page, name) => page.getByRole('button', { name, exact: true });
const axe = async (page, where) => {
  if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({ path: process.env.AXE ?? '/workspace/pilier-work/node_modules/axe-core/axe.min.js' });
  const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } })).violations.map((x) => x.id + ' ' + x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' ; ')));
  for (const x of v) axeFound.push(where + ' : ' + x);
};
// La carte affichée : un dessin visible et chargé, pas de débordement, rien de caché sous le pied.
async function card(page, where) {
  await page.waitForTimeout(120);
  const r = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('.player-media .pose img')];
    await Promise.all(imgs.map((i) => i.decode().catch(() => {})));
    const on = imgs.filter((i) => i.classList.contains('on'));
    return { title: document.querySelector('h1').textContent, total: imgs.length, good: imgs.filter((i) => i.naturalWidth === 640 && i.naturalHeight === 480 && i.src.endsWith('.svg')).length, on: on.length, src: on[0]?.getAttribute('src'), wide: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  if (r.total) { ok(r.total === r.good && r.on === 1, where + ' « ' + r.title + ' » dessins ' + r.good + '/' + r.total + ' visibles ' + r.on); cards.push(where + ' | ' + r.title + ' | ' + r.src); }
  ok(!r.wide, where + ' « ' + r.title + ' » débordement');
}
const slug = (s) => s.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase().replace(/^-|-$/g, '');
async function walkSession(page, feel, prefix, shoot) {
  await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
  await btn(page, feel).click(); await btn(page, 'Commencer l’échauffement').click();
  let guard = 0; const seen = new Set();
  while (guard++ < 120 && !(await btn(page, 'Terminer la séance').count())) {
    if (await btn(page, 'Passer le repos').count()) { await btn(page, 'Passer le repos').click(); continue; }
    const title = await page.locator('h1').textContent();
    if (!seen.has(title)) { seen.add(title); await card(page, prefix + ' ' + feel); if (shoot) await page.screenshot({ path: SHOTS + '/card-' + slug(title) + shoot + '.png' }); }
    if (await btn(page, 'Juste bien').count()) await btn(page, 'Juste bien').click();
    else await btn(page, 'Fait, suivant').click();
  }
  return seen.size;
}
const walked = {};
for (const scheme of ['light', 'dark']) {
  for (const feel of ['Ça va', 'Raide', 'Mal']) {
    const { ctx, page } = await open({ width: 412, height: 915 }, { colorScheme: scheme });
    walked[scheme + ' ' + feel] = await walkSession(page, feel, scheme, scheme === 'dark' && feel === 'Ça va' ? '-dark' : '');
    await ctx.close();
  }
  // Matin, geste par geste.
  const { ctx, page } = await open({ width: 412, height: 915 }, { colorScheme: scheme });
  await page.goto(BASE + '#/matin'); await page.locator('h1').waitFor();
  for (let i = 0; i < 7; i++) {
    await card(page, scheme + ' matin');
    await axe(page, scheme + ' matin ' + i);
    await page.screenshot({ path: SHOTS + '/matin-' + (i + 1) + '-' + scheme + '.png' });
    await page.locator('.player-foot .btn.primary').click();
  }
  await ctx.close();
}
// La carte de la capture de Pascal : « Réveiller les articulations », sombre, 412x915 ; animation et pause.
{
  const { ctx, page } = await open({ width: 412, height: 915 }, { colorScheme: 'dark' });
  await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
  await btn(page, 'Ça va').click(); await btn(page, 'Commencer l’échauffement').click(); await btn(page, 'Fait, suivant').click();
  ok(await page.locator('h1').textContent() === 'Réveiller les articulations', 'carte articulations');
  await card(page, 'dark articulations');
  const src = () => page.locator('.player-media .pose img.on').getAttribute('src');
  const chips = await page.locator('.pose-tags .chip').allTextContents();
  ok(chips.join() === 'Hanches,Bras,Dos', 'parties ' + chips);
  const a = await src(); await page.waitForTimeout(1000); const b = await src();
  ok(a !== b && /hip-circles/.test(b), 'animation ' + a + ' → ' + b);
  await page.screenshot({ path: SHOTS + '/warmup-articulations-412x915-dark.png' });
  await btn(page, 'Arrêter le dessin').click();
  const c = await src(); await page.waitForTimeout(2000);
  ok(c === await src(), 'pause');
  for (const [label, re] of [['Bras', /arm-circles/], ['Dos', /cat-cow/]]) {
    await btn(page, label).click(); ok(re.test(await src()), 'partie ' + label);
    await page.screenshot({ path: SHOTS + '/warmup-articulations-' + label.toLowerCase() + '-412x915-dark.png' });
  }
  await axe(page, 'dark articulations');
  await page.emulateMedia({ colorScheme: 'light' }); await axe(page, 'light articulations');
  await page.screenshot({ path: SHOTS + '/warmup-articulations-412x915-light.png' });
  await ctx.close();
}
// « Réduire les animations » : image fixe, on peut quand même lancer le dessin.
{
  const { ctx, page } = await open({ width: 412, height: 915 }, { reducedMotion: 'reduce' });
  await page.goto(BASE + '#/matin'); await page.locator('h1').waitFor();
  const src = () => page.locator('.player-media .pose img.on').getAttribute('src');
  const a = await src(); await page.waitForTimeout(2100);
  ok(a === await src() && await btn(page, 'Animer le dessin').count() === 1, 'mouvement réduit : fixe');
  await btn(page, 'Animer le dessin').click(); await page.waitForTimeout(1000);
  ok(a !== await src(), 'mouvement réduit : lancement manuel');
  await ctx.close();
}
// Maintien (planche) : « Juste bien » entier et minuteur visible pendant le décompte.
for (const [w, h] of [[915, 412], [412, 915], [1280, 800], [740, 360]]) {
  for (const feel of ['Ça va', 'Raide']) {
    const { ctx, page } = await open({ width: w, height: h });
    await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
    await btn(page, feel).click(); await btn(page, 'Commencer l’échauffement').click();
    let guard = 0;
    while (guard++ < 100 && !(await page.locator('.player-foot .timer + .feedback').count())) {
      if (await btn(page, 'Passer le repos').count()) await btn(page, 'Passer le repos').click();
      else if (await btn(page, 'Juste bien').count()) await btn(page, 'Juste bien').click();
      else await btn(page, 'Fait, suivant').click();
    }
    await page.locator('.player-foot .timer .btn').click();
    await page.waitForTimeout(2300);
    const id = w + 'x' + h + ' ' + feel;
    const m = await page.evaluate(() => {
      const q = (s) => document.querySelector(s), box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      const efforts = [...document.querySelectorAll('.efforts .btn')];
      const ring = q('.player-foot .ring');
      return { title: q('h1').textContent, efforts: efforts.map((e) => ({ t: e.textContent, scroll: e.scrollWidth, client: e.clientWidth, box: box(e) })), ring: box(ring), display: getComputedStyle(ring).display, left: ring.querySelector('b').textContent, foot: box(q('.player-foot')), media: box(q('.player-media .pose')) };
    });
    holds[id] = m;
    ok(m.efforts.length === 3 && m.efforts.every((e) => e.scroll <= e.client && e.box[1] + e.box[3] <= h && e.box[0] + e.box[2] <= w), id + ' : bouton coupé ' + JSON.stringify(m.efforts));
    ok(m.display !== 'none' && m.ring[2] >= 40 && m.ring[1] + m.ring[3] <= h && /^0:\d\d$/.test(m.left) && m.left !== '0:20', id + ' : minuteur ' + JSON.stringify([m.display, m.ring, m.left]));
    await page.screenshot({ path: SHOTS + '/player-hold-' + w + 'x' + h + (feel === 'Raide' ? '-raide' : '') + '.png' });
    if (w === 915) await axe(page, id + ' maintien');
    await ctx.close();
  }
}
// Accueil, guide (avec Kundalini), réglages, poids du corps, rameur, ordinateur ; puis hors ligne.
{
  const { ctx, page } = await open({ width: 412, height: 915 });
  for (const [hash, name] of [['', 'home'], ['guide', 'guide'], ['corps', 'corps'], ['rameur', 'rameur'], ['progres', 'progres']]) {
    await page.goto(BASE + '#/' + hash); await page.locator('h1').waitFor(); await page.waitForTimeout(500);
    await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
    ok(await page.evaluate(() => [...document.images].every((i) => i.naturalWidth > 0) && document.documentElement.scrollWidth <= innerWidth + 1), name + ' : images et largeur');
    await axe(page, name);
    await page.screenshot({ path: SHOTS + '/' + name + '-412x915.png' });
  }
  // Fiche d’une zone, vignettes et fiche d’un mouvement.
  await page.goto(BASE + '#/'); await page.locator('h1').waitFor();
  await page.locator('.zone-chips .chip', { hasText: 'Haut du dos' }).click();
  await page.locator('dialog[open] .thumb').first().waitFor(); await page.waitForTimeout(600);
  await page.screenshot({ path: SHOTS + '/zone-412x915.png' });
  await axe(page, 'zone');
  await page.locator('dialog[open] .move-row').first().click();
  await page.locator('dialog[open] .pose').waitFor(); await page.waitForTimeout(600);
  ok(await page.locator('dialog[open] .pose img.on').count() === 1, 'fiche mouvement : dessin');
  await page.screenshot({ path: SHOTS + '/move-sheet-412x915.png' });
  await axe(page, 'fiche mouvement');
  await page.goto('about:blank'); await page.goto(BASE + '#/'); await page.locator('h1').waitFor();
  await page.getByRole('button', { name: 'Réglages' }).first().click();
  await page.locator('dialog[open] .about').scrollIntoViewIfNeeded();
  ok(await page.locator('.about a').count() === 2, 'attribution');
  await axe(page, 'reglages');
  await page.screenshot({ path: SHOTS + '/reglages-412x915.png' });
  await page.goto(BASE); await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => (await (await caches.open('pilier-v2.3.0-audio')).keys()).length === 68, null, { timeout: 90000, polling: 500 });
  await page.reload(); await page.locator('h1').waitFor();
  const sw = await page.evaluate(async () => ({ caches: await caches.keys(), files: (await (await caches.open('pilier-v2.3.0')).keys()).length, svg: (await (await caches.open('pilier-v2.3.0')).keys()).filter((r) => r.url.endsWith('.svg') && r.url.includes('/exercises/')).length }));
  ok(sw.svg === 94 && !sw.caches.some((k) => k.includes('2.0.') || k.includes('2.1.0')), 'cache ' + JSON.stringify(sw));
  await ctx.setOffline(true);
  await page.reload(); await page.locator('h1').waitFor();
  await walkSession(page, 'Ça va', 'hors-ligne', '');
  await ctx.close();
  holds.sw = sw;
}
{
  const { ctx, page } = await open({ width: 1280, height: 800 });
  await page.goto(BASE); await page.locator('h1').waitFor(); await page.waitForTimeout(600);
  await axe(page, 'ordinateur accueil');
  await page.screenshot({ path: SHOTS + '/desktop-1280x800.png' });
  await page.goto(BASE + '#/matin'); await page.locator('h1').waitFor(); await page.waitForTimeout(600);
  await card(page, 'ordinateur matin');
  await page.screenshot({ path: SHOTS + '/desktop-matin-1280x800.png' });
  await ctx.close();
}
// v2.1.1 : boutons Hanches/Bras/Dos sous le dessin, « Haut du dos » animé, les dessins refaits se chargent.
const gaps = {};
for (const scheme of ['light', 'dark']) {
  for (const [w, h] of [[412, 915], [915, 412], [360, 740], [740, 360], [1280, 800]]) {
    const { ctx, page } = await open({ width: w, height: h }, { colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
    await btn(page, 'Ça va').click(); await btn(page, 'Commencer l’échauffement').click(); await btn(page, 'Fait, suivant').click();
    for (const part of ['Hanches', 'Bras', 'Dos']) {
      await btn(page, part).click();
      // Bas réel de l'encre (pixels), sur toutes les images de la partie.
      const gap = await page.evaluate(async () => {
        const stage = document.querySelector('.player-media .pose .stage').getBoundingClientRect();
        const all = [...document.querySelectorAll('.player-media .pose img')];
        const dir = all.find((i) => i.classList.contains('on')).getAttribute('src').replace(/-\d\.svg$/, '');
        let low = 0;
        for (const img of all.filter((i) => i.getAttribute('src').startsWith(dir))) {
          await img.decode();
          const c = new OffscreenCanvas(640, 480), g = c.getContext('2d'); g.drawImage(img, 0, 0, 640, 480);
          const d = g.getImageData(0, 0, 640, 480).data;
          let y = 479; scan: for (; y > 0; y--) for (let x = 0; x < 640; x++) if (d[(y * 640 + x) * 4 + 3] > 40) break scan;
          const s = Math.min(stage.width / 640, stage.height / 480);
          low = Math.max(low, stage.top + (stage.height - 480 * s) / 2 + (y + 1) * s);
        }
        const chips = [...document.querySelectorAll('.player-media .pose-tags .chip')].map((c) => c.getBoundingClientRect());
        const top = Math.min(...chips.map((c) => c.top));
        return { gap: Math.round(top - low), figure: Math.round(stage.height), stageGap: Math.round(top - stage.bottom) };
      });
      const id = [scheme, w + 'x' + h, part].join(' ');
      gaps[id] = gap;
      ok(gap.gap >= 12 && gap.figure >= 90, id + ' : écart boutons ' + JSON.stringify(gap));
      if (w === 412 || w === 915) await page.screenshot({ path: SHOTS + '/articulations-' + part.toLowerCase() + '-' + w + 'x' + h + '-' + scheme + '.png' });
    }
    await ctx.close();
  }
  // Chaque dessin refait, avec le composant de l'application.
  const { ctx, page } = await open({ width: 412, height: 915 }, { colorScheme: scheme });
  await page.goto(BASE + '#/'); await page.locator('h1').waitFor();
  for (const art of ['rise', 'walk', 'mobility', 'hinge', 'shower', 'hams', 'floor', 'figure4', 'kundalini', 'row', 'quads', 'back-reach']) {
    const res = await page.evaluate(async (art) => {
      const { pose } = await import(new URL('js/ui/common.js', document.baseURI));
      document.getElementById('v211')?.remove();
      const el = pose(art, art, { eager: true }); el.id = 'v211';
      Object.assign(el.style, { position: 'fixed', left: '10px', top: '200px', width: '392px', height: '294px', zIndex: 9999 });
      document.body.append(el);
      const imgs = [...el.querySelectorAll('img')];
      await Promise.all(imgs.map((i) => i.decode().catch(() => {})));
      return { n: imgs.length, good: imgs.filter((i) => i.naturalWidth === 640).length };
    }, art);
    ok(res.n >= 1 && res.n === res.good, art + ' images ' + JSON.stringify(res));
    await page.locator('#v211').screenshot({ path: SHOTS + '/dessin-' + art + '-' + scheme + '.png' });
    if (art === 'back-reach') {
      const seen = new Set();
      for (let i = 0; i < 6; i++) { seen.add(await page.locator('#v211 img.on').getAttribute('src')); await page.waitForTimeout(920); }
      ok(seen.size === 3 && [...seen].every((s) => /upper-back/.test(s)), 'haut du dos animé ' + [...seen]);
      await page.locator('#v211 .pose-play').click();
      const a = await page.locator('#v211 img.on').getAttribute('src'); await page.waitForTimeout(2000);
      ok(a === await page.locator('#v211 img.on').getAttribute('src') && a.endsWith('upper-back-3.svg'), 'haut du dos pause ' + a);
    }
  }
  await ctx.close();
}
holds.gaps = gaps;
await browser.close();
const out = { pass, fail: fails.length, fails, console: [...new Set(errors)], network: [...new Set(net)], axe: [...new Set(axeFound)], walked, holds };
const { writeFileSync } = await import('node:fs');
writeFileSync(SHOTS + '/v211-result.json', JSON.stringify({ ...out, cards }, null, 1));
console.log(JSON.stringify(out));
process.exit(fails.length || errors.length || net.length || axeFound.length ? 1 : 0);
