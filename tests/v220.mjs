// Vérifie la v2.2.0 : exercices bonus (deux entrées, trois exercices proposés, modifier, supprimer, hors ligne). BASE=… SHOTS=… node tests/v220.mjs
import { chromium } from '/workspace/pilier-work/node_modules/playwright-core/index.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const BASE = process.env.BASE ?? 'http://127.0.0.1:8766/pilier/';
const SHOTS = process.env.SHOTS ?? '/tmp/pilier-v220';
mkdirSync(SHOTS, { recursive: true });
let pass = 0; const fails = [], errors = [], net = [], axeFound = [], notes = {};
const ok = (c, m) => { if (c) pass++; else fails.push(m); };
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
async function open(viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: viewport.width < 1000, locale: 'fr-CA', timezoneId: 'America/Toronto', acceptDownloads: true, ...opts });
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
// Images chargées, rien ne déborde, cibles d’au moins 48 px dans le tiroir.
async function sound(page, where) {
  await page.waitForTimeout(320);
  const r = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('img')].filter((i) => i.getClientRects().length);
    await Promise.all(imgs.map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); }));
    const small = [...document.querySelectorAll('.bonus-sheet button, .bonus-sheet input, .bonus-row button, [data-testid^="add-bonus"], .days .day')]
      .map((e) => [e.getBoundingClientRect(), e]).filter(([b]) => b.width && (b.width < 47.5 || b.height < 47.5)).map(([b, e]) => (e.getAttribute('aria-label') || e.textContent) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height));
    const body = document.querySelector('.sheet-body');
    return { broken: imgs.filter((i) => !i.naturalWidth).map((i) => i.src), wide: document.documentElement.scrollWidth > innerWidth + 1 || (body && body.scrollWidth > body.clientWidth + 1), small };
  });
  ok(!r.broken.length, where + ' images cassées ' + r.broken);
  ok(!r.wide, where + ' débordement');
  if (r.small.length) (notes.small ||= []).push(where + ' : ' + r.small.join(', '));
}
const sheet = (page) => page.locator('dialog.bonus-sheet');
const total = (page) => page.getByTestId('bonus-total').textContent().then((t) => t.replace(/\s/g, ' '));
const text = (loc) => loc.textContent().then((t) => t.replace(/\s/g, ' '));
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('pilier-v2')));
const closeSheet = async (page) => { await sheet(page).getByRole('button', { name: 'Fermer' }).click(); await sheet(page).waitFor({ state: 'detached' }); };
const add = async (page) => { await page.waitForTimeout(500); await sheet(page).getByRole('button', { name: 'Ajouter', exact: true }).click(); };
async function finishSession(page) {
  await page.goto(BASE + '#/seance'); await page.locator('h1').waitFor();
  await btn(page, 'Ça va').click(); await btn(page, 'Commencer l’échauffement').click();
  let guard = 0;
  while (guard++ < 120 && !(await btn(page, 'Terminer la séance').count())) {
    if (await btn(page, 'Passer le repos').count()) await btn(page, 'Passer le repos').click();
    else if (await btn(page, 'Juste bien').count()) await btn(page, 'Juste bien').click();
    else await btn(page, 'Fait, suivant').click();
  }
  await btn(page, 'Terminer la séance').click();
  await page.getByText('Séance terminée').first().waitFor();
}
const statValue = (page, label) => page.locator('.stats div', { hasText: label }).locator('dd').textContent().then((t) => Number(t.replace(/[^0-9]/g, '')));

// ——— 412x915, clair et sombre : fin de séance ———
for (const scheme of ['light', 'dark']) {
  const { ctx, page } = await open({ width: 412, height: 915 }, { colorScheme: scheme });
  await finishSession(page);
  const before = await statValue(page, 'Total soulevé');
  ok(await page.getByTestId('add-bonus').isVisible(), scheme + ' bouton bonus en fin de séance');
  await sound(page, scheme + ' fin');
  await page.screenshot({ path: SHOTS + '/fin-seance-412x915-' + scheme + '.png' });
  await axe(page, scheme + ' fin de séance');
  await page.getByTestId('add-bonus').click();
  await sound(page, scheme + ' tiroir');
  ok(await sheet(page).locator('.bonus-picker button').count() === 4, 'quatre choix');
  ok(await total(page) === '3 × 17 × 15 lb × 2 = 1 530 lb', 'curl ' + await total(page));
  await page.screenshot({ path: SHOTS + '/tiroir-curl-412x915-' + scheme + '.png' });
  await axe(page, scheme + ' tiroir');
  await add(page);
  ok(await total(page) === '3 × 15 × 15 lb = 675 lb', 'triceps ' + await total(page));
  ok(await sheet(page).locator('[data-preset="triceps"]').getAttribute('aria-pressed') === 'true', 'passe au suivant');
  await page.screenshot({ path: SHOTS + '/tiroir-triceps-412x915-' + scheme + '.png' });
  await add(page);
  ok(await total(page) === '3 × 15 × 7 lb × 2 = 630 lb', 'latérales ' + await total(page));
  await add(page);
  await sound(page, scheme + ' tiroir rempli');
  ok(await sheet(page).locator('.bonus-row').count() === 3, 'trois lignes dans le tiroir');
  await page.screenshot({ path: SHOTS + '/tiroir-apres-3-ajouts-412x915-' + scheme + '.png' });
  await axe(page, scheme + ' tiroir rempli');
  await closeSheet(page);
  ok(await statValue(page, 'Total soulevé') === before + 2835, scheme + ' total de la fiche ' + before + ' → ' + await statValue(page, 'Total soulevé'));
  ok(await page.locator('.bonus-row').count() === 3, 'trois lignes sur la fiche');
  await page.screenshot({ path: SHOTS + '/fin-seance-avec-bonus-412x915-' + scheme + '.png' });
  await page.locator('.bonus-done').scrollIntoViewIfNeeded();
  await page.screenshot({ path: SHOTS + '/fin-seance-liste-bonus-412x915-' + scheme + '.png' });
  await axe(page, scheme + ' fin avec bonus');

  // Progrès : total de la semaine, journée, journal.
  await page.goto(BASE + '#/progres'); await page.locator('h1').waitFor();
  ok(await statValue(page, 'Soulevé cette semaine') === before + 2835, scheme + ' semaine ' + await statValue(page, 'Soulevé cette semaine'));
  ok((await text(page.getByTestId('bonus-share'))).includes('2 835 lb'), 'part des bonus');
  ok(await page.getByTestId('day-card').locator('.bonus-row').count() === 3, 'journée : trois bonus');
  ok((await text(page.getByTestId('day-card'))).includes('3 × 17 × 15 lb (2 haltères) · 1 530 lb'), 'ligne curl');
  await sound(page, scheme + ' progrès');
  await page.screenshot({ path: SHOTS + '/progres-412x915-' + scheme + '.png' });
  await page.getByTestId('day-card').scrollIntoViewIfNeeded();
  await page.screenshot({ path: SHOTS + '/progres-journee-412x915-' + scheme + '.png' });
  await axe(page, scheme + ' progrès');
  await ctx.close();
}

// ——— Progrès sans séance : date, exercice maison, modifier, supprimer, mémoire, rechargement, profils ———
{
  const { ctx, page } = await open({ width: 412, height: 915 });
  await page.goto(BASE + '#/progres'); await page.locator('h1').waitFor();
  ok(await statValue(page, 'Soulevé cette semaine') === 0, 'départ à zéro');
  await page.getByTestId('add-bonus').click();
  await btn(sheet(page), 'Hier').click();
  const yesterday = await sheet(page).locator('#bonus-date').inputValue();
  await sheet(page).locator('[data-preset="autre"]').click();
  await add(page);
  ok((await text(sheet(page).locator('.bonus-status'))).includes('Écris le nom'), 'nom obligatoire');
  await sheet(page).locator('#bonus-name').fill('Haussements d’épaules');
  await sheet(page).locator('#bonus-reps').fill('');
  await add(page);
  ok(await sheet(page).locator('#bonus-reps').getAttribute('aria-invalid') === 'true', 'champ vide refusé');
  await sheet(page).locator('#bonus-reps').fill('10');
  await sheet(page).locator('#bonus-weight').fill('20');
  await btn(sheet(page), 'Une série de plus').click();
  await sheet(page).locator('[data-mode="one"]').click();
  ok(await total(page) === '4 × 10 × 20 lb = 800 lb', '1 haltère ' + await total(page));
  await sheet(page).locator('[data-mode="two"]').click();
  ok(await total(page) === '4 × 10 × 20 lb × 2 = 1 600 lb', '2 haltères ' + await total(page));
  await page.screenshot({ path: SHOTS + '/tiroir-autre-412x915-light.png' });
  await axe(page, 'autre exercice');
  await add(page);
  await closeSheet(page);
  ok((await text(page.getByTestId('day-card').locator('h2'))) === 'Hier', 'montre le jour noté');
  let data = await stored(page);
  ok(data.people.homme.bonus.length === 1 && data.people.homme.bonus[0].day === yesterday, 'enregistré hier');
  ok(await page.locator('.days [data-day="' + yesterday + '"].has-bonus.light').count() === 1, 'calendrier marqué sans séance');

  // Modifier depuis la journée.
  await page.getByTestId('day-card').locator('.bonus-open').click();
  await sheet(page).locator('#bonus-reps').fill('12');
  await btn(sheet(page), 'Enregistrer').click(); await sheet(page).waitFor({ state: 'detached' });
  ok((await text(page.getByTestId('day-card'))).includes('4 × 12 × 20 lb (2 haltères) · 1 920 lb'), 'modifié');
  // Supprimer puis annuler.
  await page.getByTestId('day-card').getByRole('button', { name: 'Supprimer : Haussements d’épaules' }).click();
  ok((await stored(page)).people.homme.bonus.length === 0, 'supprimé');
  await page.locator('.toast button').click();
  ok((await stored(page)).people.homme.bonus.length === 1, 'annulé');
  // Supprimer depuis le tiroir de modification.
  await page.getByTestId('day-card').locator('.bonus-open').click();
  await btn(sheet(page), 'Supprimer').click(); await sheet(page).waitFor({ state: 'detached' });
  ok((await stored(page)).people.homme.bonus.length === 0, 'supprimé depuis le tiroir');
  await page.locator('.toast button').click();
  await page.waitForTimeout(100);
  ok((await stored(page)).people.homme.bonus.length === 1, 'annulé (tiroir)');

  // Mémoire : nouveaux chiffres du curl, puis rechargement.
  await page.locator('.days .today').click();
  await page.getByTestId('add-bonus').click();
  await sheet(page).locator('#bonus-reps').fill('18'); await sheet(page).locator('#bonus-weight').fill('17.5');
  await add(page);
  // Effacer puis annuler depuis le tiroir (le message est dans le tiroir).
  await sheet(page).locator('.bonus-row').getByRole('button', { name: 'Supprimer : Curl biceps' }).click();
  ok((await stored(page)).people.homme.bonus.length === 1, 'supprimé dans la liste du tiroir');
  await btn(sheet(page).locator('.bonus-status'), 'Annuler').click();
  ok((await stored(page)).people.homme.bonus.length === 2, 'annulé dans le tiroir');
  await closeSheet(page);
  await page.reload(); await page.locator('h1').waitFor();
  ok((await stored(page)).people.homme.bonus.length === 2, 'gardé après rechargement');
  ok(await statValue(page, 'Soulevé cette semaine') >= 1890, 'semaine après rechargement');
  await page.getByTestId('add-bonus').click();
  await sheet(page).locator('[data-preset="biceps"]').click();
  ok(await sheet(page).locator('#bonus-reps').inputValue() === '18' && await sheet(page).locator('#bonus-weight').inputValue() === '17.5', 'derniers chiffres repris');
  await sheet(page).locator('[data-preset="autre"]').click();
  await btn(sheet(page), 'Haussements d’épaules').click();
  ok(await sheet(page).locator('#bonus-reps').inputValue() === '10' || await sheet(page).locator('#bonus-reps').inputValue() === '12', 'chiffres de l’exercice maison');
  await closeSheet(page);
  // Autre profil : valeurs de départ, aucune entrée.
  await page.locator('.segmented.profile button').nth(1).click();
  ok(await statValue(page, 'Soulevé cette semaine') === 0, 'autre profil vide');
  await page.getByTestId('add-bonus').click();
  ok(await sheet(page).locator('#bonus-reps').inputValue() === '17' && await sheet(page).locator('#bonus-weight').inputValue() === '15', 'autre profil : valeurs de départ');
  // Échap ferme.
  await page.keyboard.press('Escape'); await sheet(page).waitFor({ state: 'detached' }); ok(true, 'échap');
  await page.locator('.segmented.profile button').nth(0).click();

  // Export puis import.
  const [download] = await Promise.all([page.waitForEvent('download'), btn(page, 'Exporter').click()]);
  const file = SHOTS + '/sauvegarde-test.json'; writeFileSync(file, readFileSync(await download.path()));
  const saved = JSON.parse(readFileSync(file, 'utf8')).data.people.homme.bonus;
  ok(saved.length === 2, 'export avec bonus');
  await page.evaluate(() => localStorage.removeItem('pilier-v2')); await page.reload(); await page.locator('h1').waitFor();
  await page.locator('#import-file').setInputFiles(file); await page.waitForTimeout(500);
  ok(JSON.stringify((await stored(page)).people.homme.bonus) === JSON.stringify(saved), 'import identique');
  // Données 2.1.1 (sans bonus) : rien ne change.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('pilier-v2'));
    for (const p of Object.values(s.people)) { delete p.bonus; delete p.bonusLast; }
    s.people.homme.sessions = [{ id: 's1', startedAt: Date.now() - 3600e3, endedAt: Date.now(), feel: 'ok', durationSec: 1800, entries: [{ exerciseId: 'goblet', sets: [{ round: 1, done: true, weight: 20, reps: 10, effort: 'ok' }] }] }];
    localStorage.setItem('pilier-v2', JSON.stringify(s));
  });
  await page.reload(); await page.locator('h1').waitFor();
  ok(await statValue(page, 'Soulevé cette semaine') === 200 && !(await page.getByTestId('bonus-share').count()), 'données 2.1.1');
  await ctx.close();
}

// ——— Paysage 915x412 (et 740x360), ordinateur 1280x800 ———
for (const [w, h, scheme] of [[915, 412, 'light'], [915, 412, 'dark'], [740, 360, 'light'], [1280, 800, 'light']]) {
  const { ctx, page } = await open({ width: w, height: h }, { colorScheme: scheme });
  const id = w + 'x' + h + '-' + scheme;
  await page.goto(BASE + '#/progres'); await page.locator('h1').waitFor();
  await page.getByTestId('add-bonus').click();
  await sound(page, id + ' tiroir');
  const visible = await page.evaluate(() => { const r = document.querySelector('.bonus-foot .btn').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
  ok(visible, id + ' bouton Ajouter visible');
  await page.screenshot({ path: SHOTS + '/tiroir-' + id + '.png' });
  await axe(page, id + ' tiroir');
  await add(page);
  await sheet(page).locator('.bonus-row').scrollIntoViewIfNeeded();
  await closeSheet(page);
  ok(await statValue(page, 'Soulevé cette semaine') === 1530, id + ' ajout');
  await sound(page, id + ' progrès');
  await page.screenshot({ path: SHOTS + '/progres-' + id + '.png' });
  await axe(page, id + ' progrès');
  if (w === 915 && scheme === 'light') {
    await finishSession(page);
    await sound(page, id + ' fin');
    await page.screenshot({ path: SHOTS + '/fin-seance-' + id + '.png' });
    ok(await page.getByTestId('add-bonus').isVisible(), id + ' bouton fin de séance');
    await axe(page, id + ' fin');
  }
  await ctx.close();
}

// ——— Hors ligne ———
{
  const { ctx, page } = await open({ width: 412, height: 915 });
  await page.goto(BASE); await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => (await caches.keys()).includes('pilier-v2.2.0'));
  notes.caches = await page.evaluate(async () => caches.keys());
  await page.reload(); await page.locator('h1').waitFor();
  await ctx.setOffline(true);
  await page.goto(BASE + '#/progres'); await page.reload(); await page.locator('h1').waitFor();
  await page.getByTestId('add-bonus').click();
  await sound(page, 'hors ligne');
  for (const p of ['biceps', 'triceps', 'lateral']) ok(await sheet(page).locator('[data-preset="' + p + '"] img').evaluate((i) => i.naturalWidth === 640), 'hors ligne dessin ' + p);
  await add(page);
  ok((await stored(page)).people.homme.bonus.length === 1, 'hors ligne : ajout');
  notes.svgCached = await page.evaluate(async () => (await (await caches.open('pilier-v2.2.0')).keys()).filter((r) => r.url.endsWith('.svg') && r.url.includes('/exercises/')).length);
  ok(notes.svgCached === 94, 'dessins en cache ' + notes.svgCached);
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify({ pass, fails, errors, net, axe: axeFound, notes }, null, 1));
process.exit(fails.length || errors.length || net.length || axeFound.length ? 1 : 0);
