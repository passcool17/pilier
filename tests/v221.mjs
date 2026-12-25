// Vérifie la v2.2.1 : 1 ou 2 haltères dans la séance guidée, anciens totaux recalculés, « Effacer l’historique », tiroir bonus sur ordinateur. BASE=… SHOTS=… node tests/v221.mjs
import { chromium } from '/workspace/pilier-work/node_modules/playwright-core/index.mjs';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE ?? 'http://127.0.0.1:8766/pilier/';
const SHOTS = process.env.SHOTS ?? '/tmp/pilier-v221';
mkdirSync(SHOTS, { recursive: true });
let pass = 0; const fails = [], errors = [], net = [], axeFound = [], notes = { seen: {}, sheet: {} };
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
  await page.waitForTimeout(350);
  const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } })).violations.map((x) => x.id + ' ' + x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' ; ')));
  for (const x of v) axeFound.push(where + ' : ' + x);
};
const plain = (loc) => loc.textContent().then((t) => t.replace(/\s/g, ' '));
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pilier-v2')));
const num = (page, label) => page.locator('.stats div', { hasText: label }).locator('dd').textContent().then((t) => Number(t.replace(/[^0-9]/g, '')));
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
const EXPECT = { 'Squat, haltère à la poitrine': ['1 haltère', 1], 'Tirer un haltère, un bras': ['1 haltère, un bras à la fois', 1], 'Pencher les hanches': ['× 2 haltères', 2], 'Pousser vers le haut, assis': ['× 2 haltères', 2], 'Grand pas en arrière': ['× 2 haltères', 2], 'Pousser, couché au sol': ['× 2 haltères', 2], 'Pont avec haltère': ['1 haltère', 1] };

// ——— Les 3 séances × 2 profils : chaque carte dit le bon nombre d’haltères et le total tombe juste ———
for (const [profile, feel, scheme] of [['Homme', 'Ça va', 'light'], ['Homme', 'Raide', 'dark'], ['Homme', 'Mal', 'light'], ['Fille', 'Ça va', 'dark'], ['Fille', 'Raide', 'light'], ['Fille', 'Mal', 'dark']]) {
  const { ctx, page } = await open({ width: 412, height: 915 }, { colorScheme: scheme });
  const id = profile + ' ' + feel;
  await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
  await page.locator('.segmented.profile button', { hasText: profile }).click();
  await btn(page, feel).click();
  if (id === 'Homme Ça va') { ok((await plain(page.locator('.duo-list'))).includes('× 2 haltères'), 'liste : × 2'); await page.screenshot({ path: SHOTS + '/seance-liste-412x915.png', fullPage: true }); }
  await btn(page, 'Commencer l’échauffement').click();
  let guard = 0, expected = 0, shot = new Set();
  while (guard++ < 120 && !(await btn(page, 'Terminer la séance').count())) {
    if (await btn(page, 'Passer le repos').count()) { await btn(page, 'Passer le repos').click(); continue; }
    const title = await page.locator('h1').textContent();
    const line = page.getByTestId('load-line');
    if (await line.count()) {
      const [label, n] = EXPECT[title] ?? ['?', 0];
      const reps = Number(await page.locator('.stepper output b').textContent());
      const weight = parseInt(await page.locator('.weights .chip[aria-pressed="true"]').textContent(), 10);
      const t = await plain(line);
      ok(t.startsWith(label) && t.includes('= ' + (reps * weight * n).toLocaleString('fr-CA').replace(/\s/g, ' ') + ' lb'), id + ' ' + title + ' : ' + t);
      expected += reps * weight * n;
      (notes.seen[id] ||= {})[title] = t;
      if (id === 'Homme Ça va' && !shot.has(title)) { shot.add(title); await page.screenshot({ path: SHOTS + '/seance-' + (n === 2 ? 'x2' : 'x1') + '-' + shot.size + '-412x915.png' }); if (title === 'Pencher les hanches') { await axe(page, 'carte × 2'); 
        const before = await plain(line); await btn(page, 'Une répétition de plus').click(); ok(await plain(line) !== before, 'la ligne suit les répétitions'); await btn(page, 'Une répétition de moins').click(); } }
    }
    if (await btn(page, 'Juste bien').count()) await btn(page, 'Juste bien').click(); else await btn(page, 'Fait, suivant').click();
  }
  await btn(page, 'Terminer la séance').click(); await page.getByText('Séance terminée').first().waitFor();
  ok(await num(page, 'Total soulevé') === expected, id + ' total ' + await num(page, 'Total soulevé') + ' attendu ' + expected);
  await page.getByText('Voir le calcul du total').click();
  const sum = await page.locator('.volume-detail li b').allTextContents().then((a) => a.reduce((s, t) => s + Number(t.replace(/[^0-9]/g, '')), 0));
  ok(sum === expected, id + ' détail ' + sum);
  ok(!await wide(page), id + ' débordement');
  if (id === 'Homme Ça va') { await page.screenshot({ path: SHOTS + '/fin-calcul-412x915.png' }); await axe(page, 'fin avec calcul'); }
  await ctx.close();
}

// ——— Paysage : ligne de calcul lisible, rien ne déborde ———
{
  const { ctx, page } = await open({ width: 915, height: 412 });
  await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
  await btn(page, 'Ça va').click(); await btn(page, 'Commencer l’échauffement').click();
  let guard = 0;
  while (guard++ < 20 && !(await page.getByTestId('load-line').count())) await btn(page, 'Fait, suivant').click();
  await page.getByTestId('load-line').scrollIntoViewIfNeeded();
  ok(!await wide(page), 'paysage débordement');
  await page.screenshot({ path: SHOTS + '/seance-915x412.png' }); await axe(page, 'paysage carte');
  await ctx.close();
}

// ——— Anciennes séances recalculées, puis « Effacer l’historique » ———
for (const scheme of ['light', 'dark']) {
  const { ctx, page } = await open({ width: 412, height: 915 }, { colorScheme: scheme });
  await page.goto(BASE); await page.locator('h1').waitFor();
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('pilier-v2'));
    const set = (extra) => ({ round: 1, done: true, weight: 15, reps: 10, effort: 'ok', ...extra });
    const session = (id) => ({ id, startedAt: Date.now() - 3600e3, endedAt: Date.now(), feel: 'ok', durationSec: 1800, entries: [{ exerciseId: 'goblet', sets: [set()] }, { exerciseId: 'press', sets: [set()] }, { exerciseId: 'row', sets: [set({ side: 'L' }), set({ side: 'R' })] }] });
    s.people.homme.sessions = [session('a')]; s.people.fille.sessions = [session('b')];
    s.people.homme.weights.row = 30;
    s.people.homme.bonus = [{ id: 'b', day: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date()), createdAt: Date.now(), preset: 'biceps', name: 'Curl biceps', sets: 3, reps: 17, weight: 15, mode: 'two' }];
    localStorage.setItem('pilier-v2', JSON.stringify(s));
  });
  await page.goto(BASE + '#/progres'); await page.reload(); await page.locator('h1').waitFor();
  ok(await num(page, 'Soulevé cette semaine') === 150 + 300 + 300 + 1530, 'recalcul ' + await num(page, 'Soulevé cette semaine'));
  await page.getByTestId('day-card').getByText('Voir le calcul du total').click();
  ok((await plain(page.getByTestId('day-card').locator('.volume-detail'))).includes('× 2 haltères'), 'journée : détail');
  await page.getByTestId('day-card').scrollIntoViewIfNeeded();
  await page.screenshot({ path: SHOTS + '/progres-calcul-412x915-' + scheme + '.png' });
  await axe(page, scheme + ' progrès calcul');

  await page.goto(BASE + '#/'); await page.locator('h1').waitFor();
  await btn(page, 'Réglages').click();
  const erase = page.getByTestId('erase-history');
  await erase.scrollIntoViewIfNeeded();
  await page.screenshot({ path: SHOTS + '/reglages-effacer-412x915-' + scheme + '.png' });
  await axe(page, scheme + ' réglages');
  await erase.click();
  const box = page.locator('dialog.confirm');
  ok((await plain(box)).includes('Seront effacés : les séances, les exercices bonus'), 'texte de confirmation');
  await page.screenshot({ path: SHOTS + '/reglages-confirmation-412x915-' + scheme + '.png' });
  await axe(page, scheme + ' confirmation');
  await btn(box, 'Annuler').click();
  ok((await stored(page)).people.homme.sessions.length === 1, 'Annuler ne touche à rien');
  await erase.click(); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  ok(await box.count() === 0 && (await stored(page)).people.homme.sessions.length === 1 && await page.locator('dialog.sheet').count() === 1, 'Échap annule, Réglages reste ouvert');
  await erase.click(); await page.getByTestId('confirm-yes').click();
  let d = await stored(page);
  ok(!d.people.homme.sessions.length && !d.people.homme.bonus.length && d.people.homme.weights.row === 30 && d.people.fille.sessions.length === 1, 'effacé : profil choisi seulement, poids gardés');
  ok(await erase.isDisabled(), 'bouton désactivé quand c’est vide');
  await page.screenshot({ path: SHOTS + '/reglages-efface-412x915-' + scheme + '.png' });
  await axe(page, scheme + ' effacé');
  await page.getByTestId('undo-erase').click();
  d = await stored(page);
  ok(d.people.homme.sessions.length === 1 && d.people.homme.bonus.length === 1, 'Annuler remet tout');
  await erase.click(); await page.getByTestId('confirm-yes').click();
  await page.reload(); await page.goto(BASE + '#/progres'); await page.locator('h1').waitFor();
  ok(await num(page, 'Soulevé cette semaine') === 0, 'vide après rechargement');
  await ctx.close();
}

// ——— Tiroir bonus : le choix 1 / 2 haltères est visible dès l’ouverture ———
for (const [w, h] of [[1280, 800], [1024, 768], [1440, 900], [412, 915], [915, 412], [412, 800], [412, 740], [1280, 650], [800, 1280]]) {
  const { ctx, page } = await open({ width: w, height: h });
  const id = w + 'x' + h;
  await page.goto(BASE + '#/progres'); await page.locator('h1').waitFor();
  await page.getByTestId('add-bonus').click(); await page.locator('dialog.bonus-sheet').waitFor(); await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const body = document.querySelector('.bonus-sheet .sheet-body'), foot = document.querySelector('.bonus-foot').getBoundingClientRect();
    const seen = (e) => { const b = e.getBoundingClientRect(), at = document.elementFromPoint(b.x + b.width / 2, b.bottom - 3); return e.contains(at) && b.bottom <= foot.top + 1; };
    const modes = [...document.querySelectorAll('.bonus-sheet [data-mode]')];
    return { scrolled: body.scrollTop, seen: modes.map(seen), toggleBottom: Math.round(modes[0].getBoundingClientRect().bottom), footTop: Math.round(foot.top), add: foot.bottom <= innerHeight + 1, wide: body.scrollWidth > body.clientWidth + 1 };
  });
  notes.sheet[id] = r;
  ok(r.scrolled === 0 && r.seen.length === 2 && r.seen.every(Boolean) && r.add && !r.wide, 'tiroir ' + id + ' ' + JSON.stringify(r));
  await page.screenshot({ path: SHOTS + '/tiroir-' + id + '.png' });
  if ([1280, 1024].includes(w)) await axe(page, 'tiroir ' + id);
  await ctx.close();
}

// ——— Hors ligne ———
{
  const { ctx, page } = await open({ width: 412, height: 915 });
  await page.goto(BASE); await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => (await caches.keys()).includes('pilier-v2.2.1'));
  await page.reload(); await page.locator('h1').waitFor();
  await ctx.setOffline(true);
  await page.reload(); await page.locator('h1').waitFor();
  await btn(page, 'Réglages').click();
  await page.getByTestId('erase-history').waitFor();
  ok((await plain(page.locator('dialog .about'))).includes('Pilier 2.2.1'), 'hors ligne : version');
  notes.caches = await page.evaluate(() => caches.keys());
  await ctx.close();
}
await browser.close();
const { seen, ...rest } = notes;
console.log(JSON.stringify({ pass, fails, errors, net, axe: axeFound, notes: rest, lignes: seen['Homme Ça va'] }, null, 1));
process.exit(fails.length || errors.length || net.length || axeFound.length ? 1 : 0);
