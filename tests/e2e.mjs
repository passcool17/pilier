// Parcours complet : BASE=https://… SHOTS=dossier node tests/e2e.mjs
import fs from 'node:fs';
import { JARGON } from './jargon.mjs';
import { audit, underNav } from './p3.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT ?? '/workspace/pilier-work/node_modules/playwright-core/index.mjs');
const BASE = process.env.BASE ?? 'http://127.0.0.1:8766/pilier/';
const SHOTS = process.env.SHOTS ?? '/workspace/qa/pilier/v2.1.1/e2e';
fs.mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
let pass = 0; const fails = [], errors = [], netfail = [], overflow = [], a11y = [];
const ok = (c, name) => { if (c) pass++; else { fails.push(name); console.log('ÉCHEC', name); } };

async function open(viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: viewport.width < 1000, locale: 'fr-CA', timezoneId: 'America/Toronto', ...opts });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => { const f = r.failure()?.errorText; if (!(f === 'net::ERR_ABORTED' && /\.mp3|favicon/.test(r.url()))) netfail.push(f + ' ' + r.url()); });
  page.on('response', (r) => { if (r.status() >= 400) netfail.push(r.status() + ' ' + r.url()); });
  page.on('dialog', (d) => d.accept());
  return { ctx, page };
}
const tag = (p) => `${p.viewportSize().width}x${p.viewportSize().height} ${new URL(p.url()).hash || '#/'}`;
async function layout(page, where) {
  await page.waitForTimeout(350);
  const bad = await page.evaluate(() => {
    const w = document.documentElement.clientWidth, out = [];
    if (document.documentElement.scrollWidth > w) out.push('page ' + document.documentElement.scrollWidth);
    for (const el of document.querySelectorAll('button, a, h1, .card, .pose, .player-foot, select, input')) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > w + 1 || r.left < -1)) out.push(el.tagName + '.' + el.className + ' ' + Math.round(r.right));
    }
    for (const el of document.querySelectorAll('.efforts .btn, .weights .chip, .tile, #nav a, .segmented button')) if (el.scrollWidth > el.clientWidth + 1) out.push('texte coupé ' + el.textContent);
    return out.slice(0, 5);
  });
  if (bad.length) overflow.push(where + ' ' + tag(page) + ' : ' + bad.join(', '));
  for (const x of [...await audit(page), ...await underNav(page)]) a11y.push(where + ' ' + tag(page) + ' : ' + x);
  const text = await page.evaluate(() => document.body.innerText);
  for (const re of JARGON) if (re.test(text)) fails.push('jargon ' + re + ' ' + where);
}
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}` });
const imagesOk = (page) => page.evaluate(async () => { await Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })); return [...document.images].every((i) => i.naturalWidth > 0); });
const state = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pilier-v2')));

// ——— Téléphone debout : tous les parcours ———
const { ctx, page } = await open({ width: 412, height: 915 });
await page.goto(BASE);
await page.locator('h1').waitFor();
ok(await page.locator('.silhouette .zone').count() >= 6, 'silhouette');
await layout(page, 'accueil'); ok(await imagesOk(page), 'images accueil');
await shot(page, 'home-412x915.png');
await page.getByRole('button', { name: /^Fille/ }).click();
ok((await state(page)).profile === 'fille', 'profil Fille');
ok(await page.getByText('haltères de 10 lb partout').count() === 1, 'charges Fille');
await page.getByRole('button', { name: /^Homme/ }).click();
await page.getByRole('button', { name: 'Raide', exact: true }).click();
ok(await page.getByText('on retire « Pencher les hanches »').count() >= 1, 'phrase Raide');
await page.locator('.zone[data-zone="lombaires"] .fill').first().click();
await page.locator('dialog.sheet[open]').waitFor();
await page.waitForTimeout(400);
ok(await page.locator('dialog .move-row').count() >= 3, 'tiroir de zone');
await layout(page, 'tiroir'); await imagesOk(page);
await shot(page, 'silhouette-sheet-412x915.png');
await page.locator('dialog .move-row').first().click();
await page.waitForTimeout(350);
ok(await page.locator('dialog').last().getByText('Règle dos').count() >= 1, 'fiche mouvement');
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
ok(await page.locator('dialog').count() === 0, 'Échap ferme les tiroirs');
// glisser pour fermer
await page.locator('.zone-chips').getByRole('button', { name: 'Jambes et fessiers' }).click(); await page.waitForTimeout(400);
const g = await page.locator('.sheet-head').boundingBox();
await page.mouse.move(g.x + 100, g.y + 12); await page.mouse.down(); await page.mouse.move(g.x + 100, g.y + 260, { steps: 8 }); await page.mouse.up();
await page.waitForTimeout(400);
ok(await page.locator('dialog').count() === 0, 'glisser ferme le tiroir');
await page.keyboard.press('Tab');
ok(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'), 'focus visible');

// Séance adaptée
await page.goto(BASE + '#/seance');
await page.getByRole('button', { name: 'Commencer l’échauffement' }).waitFor();
ok(await page.locator('.duo-list .move-row').count() === 7 && await page.getByText(/^7 mouvements/).count() === 1, 'séance Raide : 7 mouvements');
await page.getByRole('button', { name: 'Mal', exact: true }).click();
ok(await page.locator('.duo-list .move-row').count() === 5, 'séance Mal : 5 mouvements');
await page.getByRole('button', { name: 'Ça va', exact: true }).click();
ok(await page.locator('.duo-list .move-row').count() === 8, 'séance Ça va : 8 mouvements');
await layout(page, 'intro séance');
await page.getByRole('button', { name: 'Commencer l’échauffement' }).click();
let n = 0;
while (await page.getByText(/^Échauffement \d sur/).count()) { await layout(page, 'échauffement'); ok(await imagesOk(page), 'image échauffement'); await page.getByRole('button', { name: 'Fait, suivant' }).click(); n++; if (n > 12) break; }
ok(n === 7, 'échauffements : ' + n);
ok(await page.getByText('Série 1 sur 3', { exact: true }).count() === 1, 'première série');
await layout(page, 'série'); await imagesOk(page);
await shot(page, 'player-412x915.png');
ok(await page.evaluate(() => { const b = document.querySelector('.player-body'); const q = [...document.querySelectorAll('.player .rules dt')][0].getBoundingClientRect(); return q.top < b.getBoundingClientRect().bottom; }), '« Quoi faire » visible sans défiler');
await page.getByRole('button', { name: '20 lb' }).click();
await page.getByRole('button', { name: 'Une répétition de plus' }).click();
await page.getByRole('button', { name: 'Facile' }).click();
await page.getByText('Respire.', { exact: true }).waitFor();
const t0 = await page.locator('.ring b').innerText();
await page.waitForTimeout(2100);
ok(t0 !== await page.locator('.ring b').innerText(), 'le repos décompte');
await layout(page, 'repos');
await page.reload();
ok(await page.getByText('Respire.', { exact: true }).count() === 1, 'repos repris après rechargement');
await page.getByRole('button', { name: '+15 s' }).click();
await page.getByRole('button', { name: 'Passer le repos' }).click();
ok((await state(page)).people.homme.weights.goblet === 20, 'poids mémorisé');
let sets = 1, guard = 0;
while (guard++ < 90) {
  if (await page.getByRole('button', { name: 'Terminer la séance' }).count()) break;
  if (await page.getByRole('button', { name: 'Passer le repos' }).count()) { await page.getByRole('button', { name: 'Passer le repos' }).click(); continue; }
  if (await page.getByRole('button', { name: 'Facile' }).count()) {
    if (sets === 8) await layout(page, 'série 9');
    await page.getByRole('button', { name: 'Facile' }).click(); sets++; continue;
  }
  if (await page.getByRole('button', { name: 'Fait, suivant' }).count()) { await page.getByRole('button', { name: 'Fait, suivant' }).click(); continue; }
  await page.waitForTimeout(100);
}
ok(sets === 30, 'séries faites : ' + sets);
await layout(page, 'après');
await page.getByRole('button', { name: 'Terminer la séance' }).click();
await page.getByText('Bien joué.').waitFor();
await layout(page, 'bilan');
ok(await page.locator('.tips li').count() === 8, 'conseils : un par mouvement');
await page.locator('.tips button').first().click();
ok((await state(page)).people.homme.sessions.length === 1, 'séance enregistrée');

// Matin
await page.goto(BASE + '#/matin');
for (let i = 0; i < 7; i++) {
  await layout(page, 'matin ' + i); ok(await imagesOk(page), 'image matin');
  if (i === 1) { await page.getByRole('button', { name: /Démarrer 2:00/ }).click(); await page.waitForTimeout(1300); ok(await page.locator('.timer .ring b').innerText() !== '2:00', 'minuteur matin'); }
  await page.getByRole('button', { name: /^(Fait, suivant|Fait, à la douche|Matin terminé)$/ }).click();
}
ok(await page.getByText('C’est fait.').count() === 1, 'matin terminé');
ok((await state(page)).people.homme.extras.some((x) => x.kind === 'morning'), 'matin enregistré');

// Voix : activer, les clips partent sans erreur
await page.goto(BASE + '#/seance');
await page.getByRole('button', { name: 'Activer la voix' }).click();
await page.getByRole('button', { name: 'Répète', exact: true }).click();
await page.waitForTimeout(800);
await page.getByRole('button', { name: 'Couper la voix' }).click();

// Guide, corps, rameur
await page.goto(BASE + '#/guide'); await page.getByRole('heading', { name: 'Guide' }).waitFor();
await layout(page, 'guide'); ok(await imagesOk(page), 'images guide');
await page.locator('.chips').getByRole('button', { name: 'Haut du dos' }).click();
ok(await page.locator('#moves .move-row').count() > 2, 'filtre de zone');
await page.goto(BASE + '#/corps'); await page.getByRole('heading', { name: 'Poids du corps' }).waitFor();
await page.getByRole('button', { name: 'Série 1 : cinq de plus' }).first().click();
await page.getByRole('button', { name: 'Enregistrer 5 répétitions' }).click();
await layout(page, 'corps'); ok(await imagesOk(page), 'images corps');
await page.goto(BASE + '#/rameur'); await page.getByRole('heading', { name: 'Rameur' }).waitFor();
await layout(page, 'rameur'); ok(await imagesOk(page), 'images rameur');
await page.getByRole('button', { name: 'Démarrer 15 min' }).click();
await page.waitForTimeout(1200);
ok(await page.locator('.ring b').innerText() !== '15:00', 'chrono rameur');
await page.getByRole('button', { name: 'Terminer' }).click();
await page.getByLabel('Temps (min)').fill('15'); await page.getByLabel('Coups').fill('600');
await page.getByRole('button', { name: 'Enregistrer l’écran' }).click();
ok((await state(page)).people.homme.extras.some((x) => x.kind === 'rower' && x.count === 600), 'rameur enregistré');

// Progrès, export, import
await page.goto(BASE + '#/progres'); await page.getByRole('heading', { name: 'Progrès' }).waitFor();
ok(await page.locator('.chart svg circle').count() >= 1, 'courbe');
ok(await page.locator('.journal li').count() >= 3, 'journal');
await layout(page, 'progrès');
await shot(page, 'progres-412x915.png');
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter' }).click()]);
const file = `${SHOTS}/export-test.json`; await dl.saveAs(file);
ok(JSON.parse(fs.readFileSync(file)).data.people.homme.sessions.length === 1, 'export JSON');
await page.getByRole('button', { name: 'Réglages' }).count();
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pilier-v2')); s.people.homme.sessions = []; localStorage.setItem('pilier-v2', JSON.stringify(s)); });
await page.reload(); await page.getByRole('heading', { name: 'Progrès' }).waitFor();
await page.locator('#import-file').setInputFiles(file);
await page.waitForTimeout(400);
ok((await state(page)).people.homme.sessions.length === 1, 'import JSON');
fs.rmSync(file);

// Mode sombre par les réglages
await page.goto(BASE); await page.locator('h1').waitFor();
await page.getByRole('button', { name: 'Réglages' }).click(); await page.waitForTimeout(350);
await layout(page, 'réglages');
await page.locator('dialog').getByRole('button', { name: 'Sombre' }).click();
await page.locator('dialog').getByRole('button', { name: 'Fermer' }).click(); await page.waitForTimeout(350);
ok(await page.evaluate(() => getComputedStyle(document.body).backgroundColor) === 'rgb(27, 36, 32)', 'mode sombre');
await imagesOk(page); await layout(page, 'sombre');
await shot(page, 'dark-412x915.png');
const contrast = await page.evaluate(() => {
  const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const out = [];
  for (const theme of ['light', 'dark']) {
    document.documentElement.dataset.theme = theme;
    const st = getComputedStyle(document.documentElement);
    const hex = (n) => { const h = st.getPropertyValue(n).trim().slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
    for (const [fg, bg] of [['--ink', '--bg'], ['--muted', '--bg'], ['--muted', '--surface'], ['--muted', '--surface-2'], ['--on-sage', '--sage'], ['--clay', '--surface'], ['--clay', '--clay-soft'], ['--brand-ink', '--sage-soft'], ['--ink', '--clay-soft']]) {
      const a = lum(hex(fg)), b = lum(hex(bg)), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (r < 4.5) out.push(`${theme} ${fg}/${bg} ${r.toFixed(2)}`);
    }
  }
  document.documentElement.dataset.theme = 'dark';
  return out;
});
ok(contrast.length === 0, 'contrastes ' + contrast.join('; '));

for (const r of ['', 'guide', 'corps', 'rameur', 'progres', 'matin', 'seance']) { await page.goto(BASE + '#/' + r); await page.locator('h1').first().waitFor(); await layout(page, 'sombre ' + r); }

// Anciennes adresses
await page.goto(BASE + 'matin/'); await page.waitForURL(/#\/matin/); ok(true, 'redirection /matin/');
await page.goto(BASE + 'journal/'); await page.waitForURL(/#\/progres/); ok(true, 'redirection /journal/');

// Hors ligne
await page.goto(BASE);
await page.evaluate(() => navigator.serviceWorker.ready);
for (let i = 0; i < 40; i++) { if (await page.evaluate(async () => (await (await caches.open('pilier-v2.1.1-audio')).keys()).length) === 68) break; await page.waitForTimeout(500); }
const keys = await page.evaluate(() => caches.keys());
ok(keys.includes('pilier-v2.1.1') && await page.evaluate(() => !!navigator.serviceWorker.controller), 'service worker pilier-v2.1.1 actif');
ok(await page.evaluate(async () => (await (await caches.open('pilier-v2.1.1-audio')).keys()).length) === 68, '68 voix en cache');
const manifest = await page.evaluate(async () => (await fetch('manifest.webmanifest')).json());
ok(manifest.display === 'standalone' && manifest.icons.length === 3, 'manifest');
await ctx.setOffline(true);
await page.reload(); await page.locator('h1').waitFor();
ok(await page.locator('.silhouette').count() === 1, 'rechargement hors ligne');
const images = await page.evaluate(async () => { const { IMAGES } = await import('./js/data/exercises.js'); const all = [...new Set(Object.values(IMAGES).flatMap((i) => i.parts.flatMap((p) => p.frames)))]; const res = await Promise.all(all.map((src) => new Promise((done) => { const i = new Image(); i.onload = () => done(i.naturalWidth > 0); i.onerror = () => done(false); i.src = src; }))); return { total: all.length, good: res.filter(Boolean).length }; });
ok(images.total === 86 && images.good === 86, `images hors ligne ${images.good}/${images.total}`);
await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
const ranged = await page.evaluate(async () => { const r = await fetch('audio/rest.mp3', { headers: { Range: 'bytes=0-99' } }); return [r.status, (await r.arrayBuffer()).byteLength]; });
ok(ranged[0] === 206 && ranged[1] === 100, 'voix hors ligne (Range) ' + ranged);
await ctx.setOffline(false);
await ctx.close();

// ——— Couché et ordinateur ———
for (const [name, viewport] of [['landscape-915x412.png', { width: 915, height: 412 }], ['desktop-1280x800.png', { width: 1280, height: 800 }]]) {
  const { ctx, page } = await open(viewport);
  await page.goto(BASE); await page.locator('h1').waitFor();
  await layout(page, 'accueil'); ok(await imagesOk(page), 'images ' + name);
  if (name.startsWith('desktop')) await shot(page, name);
  for (const r of ['guide', 'corps', 'rameur', 'progres', 'matin', 'seance']) { await page.goto(BASE + '#/' + r); await page.locator('h1').first().waitFor(); await layout(page, r); }
  await page.getByRole('button', { name: 'Commencer l’échauffement' }).click();
  await layout(page, 'échauffement');
  for (let i = 0; i < 7; i++) await page.getByRole('button', { name: 'Fait, suivant' }).click();
  await page.getByRole('button', { name: 'Juste bien' }).waitFor();
  await layout(page, 'série'); await imagesOk(page);
  const box = await page.getByRole('button', { name: 'Juste bien' }).boundingBox();
  ok(box.y + box.height <= viewport.height && box.height >= 48, 'bouton principal visible ' + name);
  if (name.startsWith('landscape')) await shot(page, name);
  await page.getByRole('button', { name: 'Juste bien' }).click(); await layout(page, 'repos');
  await ctx.close();
}
await browser.close();
const net = [...new Set(netfail)], err = [...new Set(errors)], over = [...new Set(overflow)];
console.log(JSON.stringify({ pass, fail: fails.length, fails: [...new Set(fails)], console: err, network: net, overflow: over, a11y: [...new Set(a11y)].slice(0, 40), a11yCount: new Set(a11y).size }, null, 1));
process.exit(fails.length || err.length || net.length || over.length || a11y.length ? 1 : 0);
