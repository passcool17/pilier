import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../js/core/engine.js';
import * as S from '../js/core/state.js';
import { FEELS } from '../js/data/plans.js';
import * as plans from '../js/data/plans.js';
import * as profiles from '../js/data/profiles.js';
import * as data from '../js/data/exercises.js';
import { JARGON } from './jargon.mjs';
import { LIFTS, MORNING, WARMUPS, STRETCHES, BODY, ROWER, IMAGES, SHOWER } from '../js/data/exercises.js';

const memory = (init = {}) => { const m = { ...init }; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; }, m }; };
const sets = (n, extra) => Array.from({ length: n }, () => ({ done: true, weight: 15, reps: 12, effort: 'ok', ...extra }));
const root = new URL('../', import.meta.url);

test('Ça va : les 8 mouvements, deux par deux', () => {
  assert.equal(E.exerciseIds('ok').length, 8);
  assert.deepEqual(E.duosFor('ok'), [['goblet', 'row'], ['rdl', 'press'], ['lunge', 'floor'], ['bridge', 'plank']]);
  assert.equal(E.liftFor('plank', 'ok').soft, undefined);
});
test('Raide : sans « Pencher les hanches », planche à quatre pattes, explication en clair', () => {
  assert.ok(!E.exerciseIds('stiff').includes('rdl'));
  assert.equal(E.liftFor('plank', 'stiff').soft, true);
  assert.match(FEELS.stiff.line, /retire « Pencher les hanches ».*bas du dos/);
  assert.ok(!E.warmupsFor('stiff').some((w) => w.id === 'hinge'));
  assert.ok(!E.stretchesFor('stiff').some((w) => w.id === 'hams'));
});
test('Mal : 5 mouvements, aucun penché, squat plus léger, plus de repos', () => {
  assert.deepEqual(E.exerciseIds('hurt'), ['goblet', 'row', 'bridge', 'press', 'plank']);
  assert.equal(E.weightFor('goblet', 'hurt', { goblet: 20 }), 15);
  assert.equal(E.weightFor('goblet', 'ok', { goblet: 20 }), 20);
  assert.match(FEELS.hurt.line, /sans se pencher.*plus léger/);
  const s = E.sessionSteps('hurt');
  const i = s.findIndex((x) => x.key === 'row-1-R');
  assert.equal(E.restAfter(s, i, 'hurt', 60), 75);
});
test('Repos : aucun entre les côtés, court entre les deux, long après le tour', () => {
  const s = E.sessionSteps('ok');
  const at = (key) => E.restAfter(s, s.findIndex((x) => x.key === key), 'ok', 60);
  assert.equal(at('goblet-1-x'), 30);
  assert.equal(at('row-1-L'), 0);
  assert.equal(at('row-1-R'), 60);
  assert.equal(at('plank-3-x'), 0);
  assert.equal(new Set(s.map((x) => x.key)).size, s.length);
  assert.equal(s.filter((x) => x.type === 'set').length, 30);
});
test('Progression : Trop dur baisse, Juste bien garde ou vise plus, Facile monte', () => {
  assert.equal(E.suggest('goblet', sets(3, { effort: 'hard' })).kind, 'down');
  assert.equal(E.suggest('goblet', sets(3, { effort: 'hard' })).weight, 10);
  assert.equal(E.suggest('goblet', sets(3)).kind, 'keep');
  const easy = E.suggest('goblet', sets(3, { effort: 'easy' }));
  assert.deepEqual([easy.kind, easy.weight], ['up', 20]);
  assert.equal(E.suggest('goblet', sets(3, { reps: 15 })).kind, 'up');
  assert.equal(E.suggest('goblet', sets(2, { effort: 'easy' })).kind, 'keep');
  assert.equal(E.suggest('goblet', sets(3, { weight: 25, effort: 'easy' })).kind, 'keep');
  assert.equal(E.suggest('goblet', []), null);
});
test('Haut du corps : patience avant de monter', () => {
  const s = sets(3, { effort: 'easy', reps: 12 });
  assert.equal(E.suggest('press', s).kind, 'patience');
  const past = Array.from({ length: 3 }, () => ({ entries: [{ exerciseId: 'press', sets: s }] }));
  assert.equal(E.suggest('press', s, past).kind, 'up');
});
test('Planche : le temps monte quand c’est facile', () => {
  const s = sets(3, { effort: 'easy', seconds: 20, weight: null, reps: null });
  assert.equal(E.suggest('plank', s).seconds, 30);
});
test('Jours, semaine, série et volume (heure de Toronto)', () => {
  assert.equal(E.dayKey(Date.parse('2026-12-24T03:00:00Z')), '2026-12-23');
  assert.equal(E.mondayOf('2026-12-24'), '2026-12-21');
  assert.equal(E.isPlannedDay('2026-12-23', 1), true);
  assert.equal(E.isPlannedDay('2026-12-24', 1), false);
  assert.equal(E.isPlannedDay('2026-12-24', 2), true);
  assert.equal(E.streak(new Set(['2026-12-22', '2026-12-23']), '2026-12-24'), 2);
  const t = Date.parse('2026-12-23T17:00:00Z');
  const me = { sessions: [{ startedAt: t, entries: [{ exerciseId: 'goblet', sets: sets(3) }] }], extras: [] };
  assert.deepEqual(E.weekStats(me, '2026-12-24'), { days: 1, sessions: 1, sets: 3, bonus: 0, volume: 540 });
  assert.equal(E.loadHistory(me, 'goblet')[0].weight, 15);
});

const v1 = JSON.stringify({ version: 9, state: {
  profile: 'fille', restSec: 90, sound: false, voiceOn: true,
  workingWeights: { goblet: 20, row: 15 }, startWeekday: 2, proteinLog: { '2026-12-01': { a: 30, b: 20 } },
  sessions: [{ id: 'x', startedAt: 1796000000000, endedAt: 1796002400000, backFeel: 'stiff', durationSec: 2400, entries: [{ exerciseId: 'goblet', skipped: false, sets: [{ round: 1, done: true, weight: 20, reps: 12, rir: 3 }] }] }],
  extras: [{ id: 'm', kind: 'morning', startedAt: 1796090000000, durationSec: 360 }], backLog: { '2026-12-01': 'hurt' },
  shelf: { homme: { workingWeights: { row: 25 }, sessions: [], extras: [{ kind: 'rower', startedAt: 1796100000000, durationSec: 900, level: 7, count: 600 }] } },
} });

test('Migration v1 -> v2 : par profil, sans toucher à la v1', () => {
  const store = memory({ 'pilier-v1': v1 });
  const s = S.load(store);
  assert.equal(store.m['pilier-v1'], v1);
  assert.equal(s.profile, 'fille');
  assert.equal(s.settings.restSec, 90);
  assert.equal(s.people.fille.weights.goblet, 20);
  assert.equal(s.people.fille.sessions[0].feel, 'stiff');
  assert.equal(s.people.fille.sessions[0].entries[0].sets[0].effort, 'easy');
  assert.equal(s.people.fille.extras[0].kind, 'morning');
  assert.equal(s.people.fille.backLog['2026-12-01'], 'hurt');
  assert.equal(s.people.fille.protein['2026-12-01'], 50);
  assert.equal(s.people.homme.extras[0].count, 600);
  assert.equal(s.migration.records, 3);
  assert.ok(store.m['pilier-v2']);
  // Deuxième ouverture : on garde la v2, on ne réimporte pas par-dessus.
  s.people.fille.weights.goblet = 25; store.setItem('pilier-v2', JSON.stringify(s));
  assert.equal(S.load(store).people.fille.weights.goblet, 25);
  // Reprise sans doublon.
  const merged = S.merge(S.load(store), S.fromV1(v1));
  assert.equal(merged.people.fille.sessions.length, 1);
});
test('Sauvegarde JSON : aller-retour identique, fichiers étrangers refusés', () => {
  const s = S.fromV1(v1);
  const back = S.importJSON(S.exportJSON(s));
  assert.deepEqual(back, S.normalize(s));
  assert.deepEqual(S.importJSON(S.exportJSON(back)), back);
  assert.throws(() => S.importJSON('{"a":1}'), /sauvegarde Pilier/);
  assert.throws(() => S.importJSON('pas du json'), SyntaxError);
});
test('Données illisibles ou vides : on repart proprement', () => {
  assert.equal(S.load(memory()).profile, 'homme');
  assert.equal(S.load(memory({ 'pilier-v1': '{oups' })).people.homme.sessions.length, 0);
  const bad = memory({ 'pilier-v2': '{oups' });
  assert.equal(S.load(bad).v, 2);
  assert.equal(bad.m['pilier-v2-illisible'], '{oups');
});
test('Contenu : chaque mouvement a ses textes, ses images et ses voix ; aucun jargon', () => {
  const moves = [...MORNING, ...Object.values(LIFTS), ...WARMUPS, ...STRETCHES, ...Object.values(BODY), ROWER, SHOWER];
  for (const m of moves) {
    for (const k of ['quoi', 'dos', 'pourquoi']) assert.ok(m[k]?.length > 5, m.name + ' ' + k);
    assert.ok(IMAGES[m.art], m.name);
    assert.ok(m.zones.length, m.name);
  }
  const used = new Set(Object.values(IMAGES).flatMap((i) => i.parts.flatMap((p) => [...p.frames, p.still])));
  assert.equal(used.size, 94);
  for (const f of used) assert.ok(fs.existsSync(new URL(f, root)), f);
  const clips = [...Object.values(LIFTS).flatMap((l) => Object.values(l.voice)), ...MORNING.map((m) => m.clip), SHOWER.clip];
  for (const c of clips) assert.ok(fs.existsSync(new URL(`audio/${c}.mp3`, root)), c);
  assert.equal(fs.readdirSync(new URL('audio/', root)).length, 68);
  const strings = [];
  const collect = (v, key) => { if (typeof v === 'string') { if (['name', 'short', 'quoi', 'dos', 'pourquoi', 'setup', 'note', 'title', 'detail', 'line', 'morning', 'label', 'leviers', 'rameur', 'pompes', 'depart'].includes(key) || /\s/.test(v)) strings.push(v); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) collect(x, Array.isArray(v) ? key : k); };
  collect([Object.values(data), plans, profiles]);
  assert.ok(strings.length > 200);
  for (const re of JARGON) for (const t of strings) assert.doesNotMatch(t, re);
});
test('Cache hors ligne : tout ce qui est listé existe', () => {
  const sw = fs.readFileSync(new URL('sw.js', root), 'utf8');
  const list = (name) => JSON.parse(sw.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);`))[1]);
  for (const f of [...list('SHELL'), ...list('AUDIO')]) assert.ok(fs.existsSync(new URL(f === './' ? 'index.html' : f, root)), f);
  assert.equal(list('AUDIO').length, 68);
  // Chaque dessin du dossier est précaché, et chaque dessin utilisé existe dans la liste.
  const drawn = fs.readdirSync(new URL('exercises/svg/', root)).map((f) => 'exercises/svg/' + f).sort();
  assert.deepEqual(list('SHELL').filter((f) => f.startsWith('exercises/')).sort(), drawn);
  for (const p of Object.values(IMAGES).flatMap((i) => i.parts)) for (const f of [...p.frames, p.still]) assert.ok(drawn.includes(f), f);
});

test('Annuler après un saut : retour à la carte du mouvement sauté', () => {
  const steps = E.sessionSteps('ok');
  const at = steps.findIndex((s) => s.type === 'set');
  const exId = steps[at].exId;
  const active = { index: at + 2, skipped: [exId, 'row'], restUntil: 123, restTotal: 30 };
  E.undoSkip(active, exId, at);
  assert.equal(active.index, at);
  assert.equal(steps[active.index].exId, exId);
  assert.deepEqual(active.skipped, ['row']);
  assert.equal(active.restUntil, null);
});

// ——— Exercices bonus (v2.2.0) ———
const bonus = (x) => ({ id: 'b1', day: '2026-12-25', createdAt: Date.parse('2026-12-25T17:00:00Z'), preset: 'biceps', name: 'Curl biceps', sets: 3, reps: 17, weight: 15, mode: 'two', ...x });
test('Bonus : total avec 1 ou 2 haltères, et les trois exercices proposés', () => {
  assert.equal(E.bonusVolume(bonus()), 1530);
  assert.equal(E.bonusVolume(bonus({ mode: 'one', reps: 15 })), 675);
  assert.equal(E.bonusVolume(bonus({ weight: 7, reps: 15 })), 630);
  assert.deepEqual(data.BONUS.map((b) => [b.sets, b.reps, b.weight, b.mode]), [[3, 17, 15, 'two'], [3, 15, 15, 'one'], [3, 15, 7, 'two']]);
  assert.deepEqual(data.BONUS.map(E.bonusVolume), [1530, 675, 630]);
  for (const b of data.BONUS) assert.ok(IMAGES[b.art], b.name);
});
test('Bonus : compte dans la semaine et les jours faits, même sans séance', () => {
  const me = S.blankPerson('homme');
  E.putBonus(me, bonus());
  E.putBonus(me, bonus({ id: 'b0', day: '2026-12-13' })); // semaine d’avant
  const w = E.weekStats(me, '2026-12-25');
  assert.deepEqual([w.volume, w.bonus, w.days, w.sessions, w.sets], [1530, 1530, 1, 0, 0]);
  me.sessions.push({ id: 's', startedAt: Date.parse('2026-12-24T17:00:00Z'), entries: [{ exerciseId: 'goblet', sets: sets(3) }] });
  assert.equal(E.weekStats(me, '2026-12-25').volume, 1530 + 540);
  assert.equal(E.streak(E.activeDays(me), '2026-12-25'), 2);
});
test('Bonus : ajouter, modifier, supprimer, remettre', () => {
  const me = S.blankPerson('homme');
  E.putBonus(me, bonus());
  E.putBonus(me, bonus({ reps: 20 }));
  assert.equal(me.bonus.length, 1);
  assert.equal(E.dayBonus(me, '2026-12-25')[0].reps, 20);
  const gone = E.removeBonus(me, 'b1');
  assert.equal(me.bonus.length, 0);
  assert.equal(E.removeBonus(me, 'b1'), null);
  E.putBonus(me, gone);
  assert.equal(me.bonus[0].reps, 20);
});
test('Bonus : derniers chiffres retenus par profil et par exercice', () => {
  const store = memory();
  S.init(store);
  S.update((s, me) => { E.rememberBonus(me, bonus({ reps: 18, weight: 20 })); });
  S.update((s) => { s.profile = 'fille'; });
  assert.equal(E.lastBonus(S.person(), 'biceps'), null);
  S.update((s, me) => { E.rememberBonus(me, bonus({ reps: 10, weight: 8 })); E.rememberBonus(me, bonus({ preset: null, name: ' Haussements ' })); });
  const s = S.load(store);
  assert.equal(E.lastBonus(s.people.homme, 'biceps').weight, 20);
  assert.equal(E.lastBonus(s.people.fille, 'biceps').weight, 8);
  assert.equal(E.lastBonus(s.people.fille, E.bonusKey(null, 'haussements')).name, 'Haussements');
  assert.equal(E.lastBonus(s.people.homme, E.bonusKey(null, 'constructor')), null);
});
test('Données 2.1.1 gardées telles quelles ; anciennes sauvegardes importées', () => {
  const old = S.fromV1(v1);
  for (const p of Object.values(old.people)) { delete p.bonus; delete p.bonusLast; }
  const store = memory({ 'pilier-v2': JSON.stringify(old) });
  const now = S.load(store);
  for (const id of ['homme', 'fille']) {
    const { bonus: b, bonusLast, ...rest } = now.people[id];
    assert.deepEqual([b, bonusLast], [[], {}]);
    assert.deepEqual(rest, old.people[id]);
  }
  const back = S.importJSON(JSON.stringify({ app: 'pilier', data: old }));
  assert.deepEqual(back.people.homme.bonus, []);
  assert.equal(back.people.fille.sessions.length, 1);
});
test('Sauvegarde JSON avec bonus : aller-retour, entrées abîmées écartées', () => {
  const s = S.blankState();
  E.putBonus(s.people.homme, bonus());
  E.putBonus(s.people.fille, bonus({ id: 'b2', preset: null, name: 'Haussements', weight: 0 }));
  E.rememberBonus(s.people.homme, bonus());
  const back = S.importJSON(S.exportJSON(s));
  assert.deepEqual(back.people.homme.bonus, [bonus()]);
  assert.equal(back.people.fille.bonus[0].name, 'Haussements');
  assert.deepEqual(back.people.homme.bonusLast, s.people.homme.bonusLast);
  s.people.homme.bonus.push(bonus({ id: 'x', sets: 0 }), bonus({ id: 'y', day: 'hier' }), bonus({ id: 'z', name: ' ' }), null);
  assert.equal(S.normalize(s).people.homme.bonus.length, 1);
  // La reprise de l’ancienne app ne double ni n’efface les bonus.
  const merged = S.merge(S.normalize(s), S.fromV1(v1));
  assert.equal(merged.people.homme.bonus.length, 1);
});

// ——— Haltères et historique (v2.2.1) ———
const oneSet = (exerciseId, extra) => ({ exerciseId, sets: [{ done: true, weight: 15, reps: 10, ...extra }] });
test('Haltères : chaque mouvement de chaque séance a son nombre exact', () => {
  assert.deepEqual(Object.fromEntries(Object.values(LIFTS).map((l) => [l.id, l.dumbbells])), { goblet: 1, row: 1, rdl: 2, press: 2, lunge: 2, floor: 2, bridge: 1, plank: 0 });
  for (const f of Object.values(FEELS)) for (const id of f.exercises) assert.ok([0, 1, 2].includes(LIFTS[id].dumbbells), id);
});
test('Total : 1 ou 2 haltères, les deux côtés comptés une seule fois chacun', () => {
  const vol = (entries) => E.sessionVolume({ entries });
  assert.equal(vol([oneSet('goblet')]), 150);
  assert.equal(vol([oneSet('press')]), 300);
  assert.equal(vol([oneSet('rdl')]), 300);
  assert.equal(vol([oneSet('floor')]), 300);
  assert.equal(vol([oneSet('bridge')]), 150);
  assert.equal(vol([oneSet('plank', { weight: null, reps: null, seconds: 20 })]), 0);
  const both = (id) => ({ exerciseId: id, sets: ['L', 'R'].map((side) => ({ done: true, weight: 15, reps: 10, side })) });
  assert.equal(vol([both('row')]), 300);   // 1 haltère × 2 bras
  assert.equal(vol([both('lunge')]), 600); // 2 haltères × 2 jambes
  assert.equal(vol([{ exerciseId: 'press', sets: [{ done: false, weight: 15, reps: 10 }] }]), 0);
});
test('Séances déjà notées : recalculées sans toucher aux données', () => {
  const old = S.blankState();
  old.people.homme.sessions.push({ id: 's', startedAt: Date.parse('2026-12-24T17:00:00Z'), entries: [oneSet('goblet'), oneSet('press')] });
  const s = S.load(memory({ 'pilier-v2': JSON.stringify(old) }));
  assert.equal(E.sessionVolume(s.people.homme.sessions[0]), 450);
  assert.equal(E.weekStats(s.people.homme, '2026-12-25').volume, 450);
  assert.equal(s.people.homme.sessions[0].entries[1].sets[0].weight, 15);
  assert.deepEqual(E.sessionBreakdown(s.people.homme.sessions[0]).map((x) => [x.id, x.volume, x.label]), [['goblet', 150, '1 haltère'], ['press', 300, '× 2 haltères']]);
});
test('Effacer l’historique : un profil, réglages et poids gardés, annulable', () => {
  const s = S.blankState(), me = s.people.homme;
  me.weights.row = 30; me.holdSec = 35; me.startWeekday = 2;
  me.sessions.push({ id: 's', startedAt: 1, entries: [] }); me.extras.push({ kind: 'rower', startedAt: 2 }); E.putBonus(me, bonus()); E.rememberBonus(me, bonus());
  me.backLog['2026-12-25'] = 'ok'; me.protein['2026-12-25'] = 25;
  s.people.fille.sessions.push({ id: 'f', startedAt: 3, entries: [] });
  const before = structuredClone(me);
  const gone = E.clearHistory(me);
  assert.equal(E.hasHistory(me), false);
  assert.deepEqual([me.weights.row, me.holdSec, me.startWeekday, me.bonusLast.biceps.reps], [30, 35, 2, 17]);
  assert.equal(s.people.fille.sessions.length, 1);
  Object.assign(me, gone);
  assert.deepEqual(me, before);
});
