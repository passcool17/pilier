// Vérifie la v2.2.2 : lien vers Sadhana sur l’Accueil, le Guide et Réglages. BASE=… SHOTS=… node tests/v222.mjs
import { chromium } from '/workspace/pilier-work/node_modules/playwright-core/index.mjs';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE ?? 'http://127.0.0.1:8766/pilier/';
const SHOTS = process.env.SHOTS ?? '/tmp/pilier-v222';
const URL_S = 'https://passcool17.github.io/sadhana/';
mkdirSync(SHOTS, { recursive: true });
let pass = 0; const fails = [], errors = [], net = [], axeFound = [], sizes = {};
const ok = (c, m) => { if (c) pass++; else fails.push(m); };
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
for (const [w, h, scheme] of [[412, 915, 'light'], [412, 915, 'dark'], [915, 412, 'light'], [1280, 800, 'dark']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 1000, locale: 'fr-CA', timezoneId: 'America/Toronto', colorScheme: scheme });
  const page = await ctx.newPage(), id = w + 'x' + h + '-' + scheme;
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => { const why = r.failure()?.errorText; if (!(why === 'net::ERR_ABORTED' && /favicon|[.]mp3|[.]svg/.test(r.url()))) net.push(why + ' ' + r.url()); });
  page.on('response', (r) => { if (r.status() >= 400) net.push(r.status() + ' ' + r.url()); });
  const check = async (where, scope) => {
    const a = scope.getByTestId('sadhana-link');
    ok(await a.count() === 1, id + ' ' + where + ' : un seul lien');
    await page.waitForTimeout(600);
    await a.evaluate((e) => { // on fait défiler seulement la zone qui défile, comme un doigt
      let box = e.parentElement;
      while (box && !(/auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
      box ??= document.scrollingElement;
      const r = e.getBoundingClientRect();
      box.scrollBy({ top: r.y + r.height / 2 - innerHeight / 2, behavior: 'instant' });
    });
    ok(await a.getAttribute('href') === URL_S, id + ' ' + where + ' : adresse');
    ok(await a.getAttribute('rel') === 'noopener' && await a.getAttribute('target') === '_blank', id + ' ' + where + ' : rel/target');
    const b = await a.boundingBox(); sizes[id + ' ' + where] = Math.round(b.width) + 'x' + Math.round(b.height);
    ok(b.height >= 44 && b.width >= 44, id + ' ' + where + ' : hauteur ' + b.height);
    const hit = await a.evaluate((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e.contains(t) ? '' : Math.round(r.y) + ' sous ' + (t ? t.tagName + '.' + t.className : 'rien'); }); ok(hit === '', id + ' ' + where + ' : touchable ' + hit);
    ok((await a.textContent()).includes('Kundalini · Sadhana'), id + ' ' + where + ' : libellé');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), id + ' ' + where + ' : pas de débordement');
    await page.waitForTimeout(350);
    await page.screenshot({ path: SHOTS + '/' + where + '-' + id + '.png' });
    if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({ path: process.env.AXE ?? '/workspace/pilier-work/node_modules/axe-core/axe.min.js' });
    const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } })).violations.map((x) => x.id + ' ' + x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' ; ')));
    for (const x of v) axeFound.push(id + ' ' + where + ' : ' + x);
  };
  await page.goto(BASE); await page.locator('h1').waitFor();
  await check('accueil', page);
  await page.goto(BASE + '#/guide'); await page.getByText('En option : Sadhana').waitFor();
  await check('guide', page);
  await page.goto(BASE + '#/'); await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.locator('dialog.sheet').waitFor(); await page.waitForTimeout(600);
  const pinned = () => page.evaluate(() => { const d = document.querySelector('dialog.sheet'); d.scrollTop = 500; return d.scrollTop === 0 && Math.abs(document.querySelector('.sheet-panel').getBoundingClientRect().bottom - innerHeight) <= 1; });
  ok(await pinned(), id + ' Réglages : tiroir collé au bas à l’ouverture');
  await check('reglages', page.locator('dialog.sheet'));
  ok(await pinned(), id + ' Réglages : tiroir collé au bas après défilement');
  await page.mouse.move(w / 2, h - 100); await page.locator('dialog .sheet-body').evaluate((e) => { e.scrollTop = 0; });
  await page.mouse.wheel(0, 600); await page.waitForTimeout(400);
  ok(await page.locator('dialog .sheet-body').evaluate((e) => e.scrollTop > 100), id + ' Réglages : le contenu défile');
  if (w === 412) {
    // Le toucher ouvre Sadhana dans un nouvel onglet (réponse simulée : on ne teste que le lien).
    await ctx.route(URL_S + '**', (r) => r.fulfill({ contentType: 'text/html', body: '<title>Sadhana</title><link rel="icon" href="data:,">' }));
    const [tab] = await Promise.all([ctx.waitForEvent('page'), page.locator('dialog.sheet').getByTestId('sadhana-link').click()]);
    await tab.waitForLoadState(); ok(tab.url() === URL_S && await tab.evaluate(() => window.opener === null), id + ' nouvel onglet ' + tab.url()); await tab.close();
    await ctx.unroute(URL_S + '**');
    await page.goto(BASE); await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(async () => (await caches.keys()).includes('pilier-v2.2.2'));
    await page.reload(); await page.locator('h1').waitFor();
    await ctx.setOffline(true);
    await page.reload(); await page.getByTestId('sadhana-link').waitFor();
    await page.getByRole('button', { name: 'Réglages', exact: true }).click();
    ok((await page.locator('dialog .about').textContent()).includes('Pilier 2.2.2'), id + ' hors ligne : version');
  }
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify({ pass, fails, errors, net, axe: axeFound, sizes }, null, 1));
process.exit(fails.length || errors.length || net.length || axeFound.length ? 1 : 0);
