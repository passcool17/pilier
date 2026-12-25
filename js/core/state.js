// Données locales : clé pilier-v2. La clé pilier-v1 (ancienne app) est lue, jamais modifiée.
import { PROFILES } from '../data/profiles.js';
import { dayKey } from './engine.js';

export const KEY = 'pilier-v2';
export const V1_KEY = 'pilier-v1';
const PEOPLE = ['homme', 'fille'];

export const blankPerson = (id) => ({ weights: { ...PROFILES[id].charges }, holdSec: 20, startWeekday: 1, sessions: [], extras: [], bonus: [], bonusLast: {}, backLog: {}, protein: {}, active: null, morning: null });
export const blankState = () => ({
  v: 2,
  profile: 'homme',
  settings: { theme: 'auto', restSec: 60, sound: true, voice: false },
  people: { homme: blankPerson('homme'), fille: blankPerson('fille') },
  migration: null,
});

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const arr = (x) => (Array.isArray(x) ? x : []);
const num = (x, d = null) => (Number.isFinite(Number(x)) && x !== null && x !== '' ? Number(x) : d);
const effortFromRir = (r) => (r === null || r === undefined ? null : r <= 0 ? 'hard' : r >= 3 ? 'easy' : 'ok');

function cleanSession(s) {
  const startedAt = num(s?.startedAt);
  if (!startedAt) return null;
  return {
    id: String(s.id ?? 's' + startedAt),
    startedAt,
    endedAt: num(s.endedAt, startedAt),
    feel: s.feel ?? s.backFeel ?? (s.lowBackMode ? 'stiff' : 'ok'),
    durationSec: num(s.durationSec, 0),
    entries: arr(s.entries).filter((e) => e && typeof e.exerciseId === 'string').map((e) => ({
      exerciseId: e.exerciseId,
      skipped: !!e.skipped,
      sets: arr(e.sets).map((x) => ({
        round: num(x?.round, 1), side: x?.side ?? null, done: !!x?.done,
        weight: num(x?.weight), reps: num(x?.reps), seconds: num(x?.seconds),
        effort: x?.effort ?? effortFromRir(x?.rir),
      })),
    })),
  };
}
function cleanExtra(e) {
  const startedAt = num(e?.startedAt);
  if (!startedAt || typeof e.kind !== 'string') return null;
  return { id: String(e.id ?? e.kind + startedAt), kind: e.kind, startedAt, durationSec: num(e.durationSec, 0), level: num(e.level), count: num(e.count), dist: num(e.dist), cal: num(e.cal), sets: Array.isArray(e.sets) ? e.sets.map((n) => num(n, 0)) : null };
}
const between = (x, min, max) => { const n = num(x); return n === null || n < min || n > max ? null : n; };
function cleanNumbers(x) {
  const sets = between(x?.sets, 1, 20), reps = between(x?.reps, 1, 100), weight = between(x?.weight, 0, 200);
  return sets === null || reps === null || weight === null ? null : { sets, reps, weight, mode: x.mode === 'two' ? 'two' : 'one' };
}
const PRESETS = ['biceps', 'triceps', 'lateral'];
function cleanBonus(b) {
  const numbers = cleanNumbers(b);
  const name = typeof b?.name === 'string' ? b.name.trim().slice(0, 40) : '';
  const day = typeof b?.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.day) && !Number.isNaN(Date.parse(b.day)) ? b.day : null;
  if (!numbers || !name || !day) return null;
  const createdAt = num(b.createdAt, Date.parse(day + 'T12:00:00Z'));
  return { id: String(b.id ?? 'b' + createdAt), day, createdAt, preset: PRESETS.includes(b.preset) ? b.preset : null, name, ...numbers };
}
function cleanBonusLast(memory) {
  const out = {};
  for (const [key, v] of Object.entries(obj(memory))) {
    const numbers = cleanNumbers(v);
    if (numbers) out[key] = typeof v.name === 'string' ? { ...numbers, name: v.name.slice(0, 40) } : numbers;
  }
  return out;
}
function mergeById(a, b) {
  const seen = new Set(a.map((x) => x.kind + ':' + x.startedAt));
  return [...a, ...b.filter((x) => !seen.has(x.kind + ':' + x.startedAt))].sort((x, y) => y.startedAt - x.startedAt);
}
function cleanBackLog(log) {
  const out = {};
  for (const [k, v] of Object.entries(obj(log))) {
    if (!['ok', 'stiff', 'hurt'].includes(v)) continue;
    const key = /^\d{4}-\d{2}-\d{2}/.test(k) ? k.slice(0, 10) : Number.isFinite(Date.parse(k)) ? dayKey(Date.parse(k)) : null;
    if (key) out[key] = v;
  }
  return out;
}
/** Remet des données (stockées ou importées) dans la forme attendue. */
export function normalize(raw) {
  const s = blankState();
  const r = obj(raw);
  if (PEOPLE.includes(r.profile)) s.profile = r.profile;
  const st = obj(r.settings);
  if (['auto', 'light', 'dark'].includes(st.theme)) s.settings.theme = st.theme;
  if ([60, 75, 90].includes(st.restSec)) s.settings.restSec = st.restSec;
  if (typeof st.sound === 'boolean') s.settings.sound = st.sound;
  if (typeof st.voice === 'boolean') s.settings.voice = st.voice;
  for (const id of PEOPLE) {
    const p = obj(obj(r.people)[id]), t = s.people[id];
    for (const [k, v] of Object.entries(obj(p.weights))) if (num(v) !== null) t.weights[k] = num(v);
    t.holdSec = num(p.holdSec, 20);
    t.startWeekday = num(p.startWeekday, 1);
    t.sessions = arr(p.sessions).map(cleanSession).filter(Boolean);
    t.extras = arr(p.extras).map(cleanExtra).filter(Boolean);
    t.bonus = arr(p.bonus).map(cleanBonus).filter(Boolean);
    t.bonusLast = cleanBonusLast(p.bonusLast);
    t.backLog = cleanBackLog(p.backLog);
    t.protein = { ...obj(p.protein) };
    t.active = p.active && typeof p.active === 'object' && num(p.active.startedAt) && p.active.results && Array.isArray(p.active.skipped) ? p.active : null;
    t.morning = p.morning && typeof p.morning === 'object' ? p.morning : null;
  }
  s.migration = r.migration ?? null;
  return s;
}

/** Ancien format (zustand) -> données v2. Ne modifie rien dans l'ancien. */
export function fromV1(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { return null; }
  const old = obj(parsed?.state);
  if (!parsed?.state) return null;
  const s = blankState();
  const current = old.profile === 'fille' ? 'fille' : 'homme';
  s.profile = current;
  if ([60, 75, 90].includes(old.restSec)) s.settings.restSec = old.restSec;
  if (typeof old.sound === 'boolean') s.settings.sound = old.sound;
  if (typeof old.voiceOn === 'boolean') s.settings.voice = old.voiceOn;
  const shelf = obj(old.shelf);
  let count = 0;
  for (const id of PEOPLE) {
    const src = id === current ? old : obj(shelf[id]);
    const t = s.people[id];
    for (const [k, v] of Object.entries(obj(src.workingWeights))) if (num(v) !== null && k !== 'plank') t.weights[k] = num(v);
    t.startWeekday = num(src.startWeekday, 1);
    t.sessions = arr(src.sessions).map(cleanSession).filter(Boolean);
    t.extras = arr(src.extras).map(cleanExtra).filter(Boolean);
    t.backLog = cleanBackLog(src.backLog);
    t.protein = pickDays(src.proteinLog);
    count += t.sessions.length + t.extras.length;
  }
  s.migration = { from: V1_KEY, at: Date.now(), records: count };
  return s;
}
// L'ancienne app rangeait les protéines par jour puis par moment.
function pickDays(log) {
  const out = {};
  for (const [k, v] of Object.entries(obj(log))) if (/^\d{4}-\d{2}-\d{2}/.test(k)) out[k.slice(0, 10)] = typeof v === 'object' ? Object.values(v).reduce((a, x) => a + num(x, 0), 0) : num(v, 0);
  return out;
}
/** Ajoute ce qui manque (sans doublon ni écrasement). */
export function merge(base, extra) {
  const out = structuredClone(base);
  for (const id of PEOPLE) {
    const a = out.people[id], b = extra.people[id];
    const seen = new Set(a.sessions.map((x) => x.startedAt));
    a.sessions = [...a.sessions, ...b.sessions.filter((x) => !seen.has(x.startedAt))].sort((x, y) => y.startedAt - x.startedAt);
    a.extras = mergeById(a.extras, b.extras);
    const known = new Set(a.bonus.map((x) => x.id));
    a.bonus = [...a.bonus, ...b.bonus.filter((x) => !known.has(x.id))];
    a.bonusLast = { ...b.bonusLast, ...a.bonusLast };
    a.backLog = { ...b.backLog, ...a.backLog };
    a.protein = { ...b.protein, ...a.protein };
  }
  return out;
}

export function load(storage) {
  const saved = storage.getItem(KEY);
  if (saved) {
    try { return normalize(JSON.parse(saved)); } catch {
      storage.setItem(KEY + '-illisible', saved);
    }
  }
  const old = storage.getItem(V1_KEY);
  const state = (old && fromV1(old)) || blankState();
  storage.setItem(KEY, JSON.stringify(state));
  return state;
}
export const exportJSON = (state) => JSON.stringify({ app: 'pilier', exportedAt: new Date().toISOString(), data: state }, null, 1);
export function importJSON(text) {
  const p = JSON.parse(text);
  if (p?.app !== 'pilier' || p?.data?.v !== 2) throw new Error('Ce fichier n’est pas une sauvegarde Pilier.');
  return normalize(p.data);
}

// ——— Magasin utilisé par la page ———
let state = null;
const listeners = new Set();
export function init(storage = globalThis.localStorage) {
  let mem = {};
  let store = storage;
  try { store.getItem(KEY); } catch { store = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }; }
  state = load(store);
  init.store = store;
  return state;
}
export const get = () => state ?? init();
export const person = () => get().people[get().profile];
export let saveError = false;
export function update(fn) {
  const s = get();
  fn(s, s.people[s.profile]);
  persist();
}
export function replace(next) { state = next; persist(); }
function persist() {
  try { init.store.setItem(KEY, JSON.stringify(state)); saveError = false; } catch { saveError = true; }
  listeners.forEach((f) => f(state));
}
export const subscribe = (f) => (listeners.add(f), () => listeners.delete(f));
