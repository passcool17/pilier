// Logique pure (aucun accès à la page) : testée avec node --test.
import { LIFTS, WARMUPS, STRETCHES, PLANK_SOFT } from '../data/exercises.js';
import { FEELS, PAIR_SIZE } from '../data/plans.js';
import { WEIGHTS } from '../data/profiles.js';

export const TZ = 'America/Toronto';
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayKey = (t = Date.now()) => dayFmt.format(new Date(t));
// Les jours sont manipulés à midi UTC pour éviter les pièges de l'heure d'été.
export const keyToDate = (k) => new Date(k + 'T12:00:00Z');
export const addDays = (k, n) => new Date(keyToDate(k).getTime() + n * 864e5).toISOString().slice(0, 10);
export const weekday = (k) => keyToDate(k).getUTCDay(); // 0 = dimanche
export const mondayOf = (k) => addDays(k, -((weekday(k) + 6) % 7));
export const weekKeys = (k = dayKey()) => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(k), i));
export const isPlannedDay = (k, startWeekday = 1) => [0, 2, 4].some((o) => (startWeekday + o) % 7 === weekday(k));
export function hourIn(t = Date.now()) {
  return Number(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }).format(new Date(t)));
}
export const greeting = (t) => (hourIn(t) < 12 ? 'Bonjour' : hourIn(t) < 18 ? 'Bon après-midi' : 'Bonsoir');

export const normFeel = (f) => (FEELS[f] ? f : 'ok');
export function exerciseIds(feel) { return FEELS[normFeel(feel)].exercises; }
export function duosFor(feel) {
  const ids = exerciseIds(feel), out = [];
  for (let i = 0; i < ids.length; i += PAIR_SIZE) out.push(ids.slice(i, i + PAIR_SIZE));
  return out;
}
/** Le mouvement tel qu'il doit être fait aujourd'hui (la planche s'adoucit si le dos est raide ou fait mal). */
export function liftFor(id, feel) {
  const base = LIFTS[id];
  if (id === 'plank' && FEELS[normFeel(feel)].softPlank) return { ...base, ...PLANK_SOFT, soft: true };
  return base;
}
const fits = (feel) => (m) => !m.pour || m.pour.some((id) => exerciseIds(feel).includes(id));
export const warmupsFor = (feel) => WARMUPS.filter(fits(feel));
export const stretchesFor = (feel) => STRETCHES.filter(fits(feel));

export function nextWeight(w) {
  if (w < 10) return 10;
  const n = WEIGHTS.find((x) => x > w);
  return n ?? null;
}
export function prevWeight(w) {
  const below = WEIGHTS.filter((x) => x < w);
  return below.length ? below[below.length - 1] : w > WEIGHTS[0] ? WEIGHTS[0] : w;
}
export function weightFor(id, feel, weights) {
  const w = weights[id] ?? 10;
  return id === 'goblet' && FEELS[normFeel(feel)].lightSquat ? prevWeight(w) : w;
}

/** Toutes les cartes d'une séance, dans l'ordre : échauffement, séries deux par deux, étirements, après. */
export function sessionSteps(feel) {
  const steps = [{ type: 'intro', key: 'intro' }];
  warmupsFor(feel).forEach((m, i) => steps.push({ type: 'warmup', key: 'w-' + m.id, move: m, first: i === 0 }));
  duosFor(feel).forEach((duo, d) => {
    const rounds = Math.max(...duo.map((id) => LIFTS[id].rounds));
    for (let round = 1; round <= rounds; round++) {
      for (const id of duo) {
        const ex = LIFTS[id];
        if (round > ex.rounds) continue;
        for (const side of ex.perSide ? ['L', 'R'] : [null]) {
          steps.push({ type: 'set', key: `${id}-${round}-${side ?? 'x'}`, exId: id, round, side, duo: d });
        }
      }
    }
  });
  stretchesFor(feel).forEach((m, i) => steps.push({ type: 'stretch', key: 's-' + m.id, move: m, first: i === 0 }));
  steps.push({ type: 'after', key: 'after' }, { type: 'summary', key: 'summary' });
  return steps;
}
/** « Annuler » après un saut : le mouvement revient dans la séance et sa carte redevient la carte affichée. */
export function undoSkip(active, exId, index) {
  active.skipped = active.skipped.filter((x) => x !== exId);
  active.index = index;
  active.restUntil = null;
  active.restTotal = 0;
  return active;
}
/** Repos après la série steps[i] (secondes). Aucun entre les deux côtés d'un même mouvement. */
export function restAfter(steps, i, feel, restSec = 60) {
  const a = steps[i], b = steps.slice(i + 1).find((s) => s.type === 'set');
  if (!a || a.type !== 'set' || !b) return 0;
  const round = feel === 'hurt' ? restSec + 15 : restSec;
  const pair = Math.round(restSec / 2) + (feel === 'hurt' ? 10 : 0);
  if (b.exId === a.exId && b.round === a.round) return 0;
  if (b.duo === a.duo && b.round === a.round) return pair;
  return round;
}

const goalReps = (ex) => (ex.region === 'lower' ? Math.min(12, ex.repsMax) : ex.repsMin);
const isClean = (ex, sets, weight) => sets.length > 0 && sets.every((s) => s.done && s.weight === weight && s.effort !== 'hard' && (s.reps ?? 0) >= goalReps(ex));

/** Conseil pour la prochaine séance, en français simple. history = séances précédentes (la plus récente d'abord). */
export function suggest(exId, sets, history = []) {
  const ex = LIFTS[exId];
  const done = sets.filter((s) => s.done);
  if (!done.length) return null;
  const hard = done.filter((s) => s.effort === 'hard').length;
  const allEasy = done.every((s) => s.effort === 'easy');
  const complete = done.length >= ex.rounds * (ex.perSide ? 2 : 1);
  if (ex.kind === 'hold') {
    const sec = Math.min(...done.map((s) => s.seconds ?? ex.repsMin));
    if (hard) return { kind: 'keep', exId, seconds: Math.max(ex.repsMin, sec - 5), text: `${ex.short} : tiens ${Math.max(ex.repsMin, sec - 5)} secondes, bien droit.` };
    if (complete && allEasy && sec < ex.repsMax) return { kind: 'time', exId, seconds: Math.min(ex.repsMax, sec + 10), text: `${ex.short} : passe à ${Math.min(ex.repsMax, sec + 10)} secondes la prochaine fois.` };
    return { kind: 'keep', exId, seconds: sec, text: `${ex.short} : garde ${sec} secondes.` };
  }
  const weight = Math.max(...done.map((s) => s.weight ?? 10));
  if (!complete) return { kind: 'keep', exId, weight, text: `${ex.short} : finis toutes les séries à ${weight} lb avant de monter.` };
  if (hard * 2 >= done.length) {
    const down = prevWeight(weight);
    return down < weight
      ? { kind: 'down', exId, weight: down, text: `${ex.short} : c’était trop dur, prends ${down} lb la prochaine fois.` }
      : { kind: 'keep', exId, weight, text: `${ex.short} : garde ${weight} lb et fais moins de répétitions, bien faites.` };
  }
  if (hard || !isClean(ex, done, weight)) return { kind: 'keep', exId, weight, text: `${ex.short} : garde ${weight} lb jusqu’à ce que tout soit propre.` };
  const easy = allEasy || done.every((s) => (s.reps ?? 0) >= ex.repsMax && s.effort === 'easy');
  const maxed = ex.repsMax > ex.repsMin && done.every((s) => (s.reps ?? 0) >= ex.repsMax);
  if (!easy && !maxed) {
    const more = ex.repsMax > ex.repsMin ? 'vise une répétition de plus' : 'quand ça devient facile, on monte';
    return { kind: 'keep', exId, weight, text: `${ex.short} : bon niveau à ${weight} lb, ${more}.` };
  }
  const up = nextWeight(weight);
  if (!up) return { kind: 'keep', exId, weight, text: `${ex.short} : tu es au plus lourd, ajoute des répétitions.` };
  if (ex.region === 'upper' && weight <= 15) {
    const clean = 1 + history.filter((h) => {
      const e = h.entries?.find((x) => x.exerciseId === exId);
      return e && !e.skipped && isClean(ex, e.sets, weight);
    }).length;
    if (clean < 4) return { kind: 'patience', exId, weight, text: `${ex.short} : bravo. Le haut du corps monte plus lentement : encore ${4 - clean} bonne${4 - clean > 1 ? 's' : ''} séance${4 - clean > 1 ? 's' : ''} à ${weight} lb.` };
  }
  return { kind: 'up', exId, weight: up, text: `${ex.short} : c’est facile, essaie ${up} lb la prochaine fois.` };
}

/** Haltères tenus pendant une série de ce mouvement (mouvement inconnu : 1). */
export const dumbbellsFor = (exId) => LIFTS[exId]?.dumbbells ?? 1;
export const setVolume = (exId, x) => (x.weight && x.reps ? x.weight * x.reps * dumbbellsFor(exId) : 0);
const entryVolume = (e) => e.sets.reduce((a, x) => a + (x.done ? setVolume(e.exerciseId, x) : 0), 0);
export const sessionVolume = (s) => (s.entries || []).reduce((t, e) => t + entryVolume(e), 0);
/** Ce que veut dire le total d’un mouvement, en mots simples. */
export function loadLabel(exId) {
  const l = LIFTS[exId];
  if (!l || l.dumbbells === 0) return l ? 'poids du corps' : '1 haltère';
  if (l.dumbbells === 2) return l.perSide ? '× 2 haltères, chaque jambe' : '× 2 haltères';
  return l.perSide ? '1 haltère, chaque bras compté' : '1 haltère';
}
/** Le détail du total d’une séance, mouvement par mouvement. */
export const sessionBreakdown = (s) => (s.entries || []).map((e) => ({ id: e.exerciseId, name: LIFTS[e.exerciseId]?.name ?? e.exerciseId, label: loadLabel(e.exerciseId), volume: entryVolume(e) })).filter((x) => x.volume > 0);
export const sessionSets = (s) => (s.entries || []).reduce((t, e) => t + e.sets.filter((x) => x.done).length, 0);

// ——— Exercices bonus ———
export const bonusVolume = (b) => (b.sets || 0) * (b.reps || 0) * (b.weight || 0) * (b.mode === 'two' ? 2 : 1);
export const bonusKey = (preset, name = '') => preset ?? 'autre:' + name.trim().toLocaleLowerCase('fr-CA');
export const dayBonus = (person, day) => (person.bonus || []).filter((b) => b.day === day).sort((a, b) => a.createdAt - b.createdAt);
/** Ajoute, ou remplace l’entrée de même identifiant. */
export function putBonus(person, entry) {
  const list = (person.bonus ||= []);
  const at = list.findIndex((b) => b.id === entry.id);
  if (at < 0) list.push({ ...entry }); else list[at] = { ...entry };
}
export function removeBonus(person, id) {
  const at = (person.bonus || []).findIndex((b) => b.id === id);
  return at < 0 ? null : person.bonus.splice(at, 1)[0];
}
/** Retient les derniers chiffres de chaque exercice (et le nom, pour les exercices ajoutés à la main). */
export function rememberBonus(person, { preset, name, sets, reps, weight, mode }) {
  const memory = (person.bonusLast ||= {}), key = bonusKey(preset, name);
  delete memory[key]; // le plus récent passe à la fin
  memory[key] = { sets, reps, weight, mode, ...(preset ? {} : { name: name.trim() }) };
}
export const lastBonus = (person, key) => (person.bonusLast && Object.hasOwn(person.bonusLast, key) ? person.bonusLast[key] : null);

export const HISTORY_KEYS = ['sessions', 'extras', 'bonus', 'backLog', 'protein', 'active', 'morning'];
export const hasHistory = (person) => !!(person.sessions?.length || person.extras?.length || person.bonus?.length || person.active || person.morning || Object.keys(person.backLog || {}).length || Object.keys(person.protein || {}).length);
/** Vide tout ce qui a été noté. Rend une copie de ce qui a été effacé, pour « Annuler ». */
export function clearHistory(person) {
  const gone = {};
  for (const k of HISTORY_KEYS) gone[k] = person[k];
  Object.assign(person, { sessions: [], extras: [], bonus: [], backLog: {}, protein: {}, active: null, morning: null });
  return gone;
}

/** Jours où quelque chose a été fait (matin, séance, rameur, bonus…). */
export function activeDays(person) {
  const timed = [...(person.sessions || []), ...(person.extras || [])].map((x) => dayKey(x.startedAt));
  return new Set([...timed, ...(person.bonus || []).map((b) => b.day)]);
}
export function streak(days, today = dayKey()) {
  let k = days.has(today) ? today : addDays(today, -1), n = 0;
  while (days.has(k)) { n++; k = addDays(k, -1); }
  return n;
}
export function weekStats(person, today = dayKey()) {
  const keys = new Set(weekKeys(today));
  const sessions = (person.sessions || []).filter((s) => keys.has(dayKey(s.startedAt)));
  const days = [...activeDays(person)].filter((d) => keys.has(d));
  const bonus = (person.bonus || []).filter((b) => keys.has(b.day)).reduce((a, b) => a + bonusVolume(b), 0);
  return { days: days.length, sessions: sessions.length, sets: sessions.reduce((a, s) => a + sessionSets(s), 0), bonus, volume: sessions.reduce((a, s) => a + sessionVolume(s), 0) + bonus };
}
export function loadHistory(person, exId) {
  return (person.sessions || [])
    .map((s) => {
      const e = s.entries.find((x) => x.exerciseId === exId);
      const done = e?.sets.filter((x) => x.done && x.weight) ?? [];
      return done.length ? { day: dayKey(s.startedAt), at: s.startedAt, weight: Math.max(...done.map((x) => x.weight)), reps: done.reduce((a, x) => a + (x.reps || 0), 0) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.at - b.at);
}
export function programWeek(person, now = Date.now()) {
  const all = (person.sessions || []).map((s) => s.startedAt);
  const first = all.length ? Math.min(...all, now) : now;
  return Math.min(8, Math.max(1, Math.floor((now - first) / 864e5 / 7) + 1));
}
