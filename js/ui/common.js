// Morceaux partagés par les écrans.
import { h, buzz } from './dom.js';
import { icon } from './icons.js';
import { openSheet } from './sheet.js';
import { demoButton } from './demo3d.js';
import { IMAGES, ZONES, SADHANA } from '../data/exercises.js';
import { get, update } from '../core/state.js';
import { dayKey, sessionBreakdown } from '../core/engine.js';
import { FEELS } from '../data/plans.js';
import { PROFILES } from '../data/profiles.js';

// Dessins animés : les images sont superposées, une seule visible ; une horloge commune avance d’une image.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let wantsPause = null; // choix de la personne, gardé d’une carte à l’autre
setInterval(() => { if (!document.hidden) for (const el of document.querySelectorAll('.pose[data-anim]')) el.step(); }, 900);

export function pose(art, name, { controls = true, eager = false, move = null } = {}) {
  const parts = (IMAGES[art] ?? IMAGES.walk).parts;
  const imgs = parts.map((p) => p.frames.map((src) => h('img', { src, alt: '', width: '640', height: '480', loading: eager ? 'eager' : 'lazy', decoding: 'async' })));
  const stage = h('div', { class: 'stage', role: 'img', 'aria-label': `Dessin : ${name}` }, imgs);
  const box = h('div', { class: 'pose' }, stage);
  const loops = parts.map((p) => [...p.frames.keys(), ...[...p.frames.keys()].slice(1, -1).reverse()]);
  const moving = parts.length > 1 || parts[0].frames.length > 1;
  let current = 0, tick = 0, locked = false, paused = !controls || (wantsPause ?? calm());
  const stillIndex = (i) => Math.max(0, parts[i].frames.indexOf(parts[i].still));
  const dots = h('div', { class: 'pose-dots', 'aria-hidden': 'true' });
  let chips = [];
  function paint(frame) {
    imgs.forEach((list, i) => list.forEach((img, j) => img.classList.toggle('on', i === current && j === frame)));
    const n = parts[current].frames.length;
    dots.replaceChildren(...(n > 1 ? Array.from({ length: n }, (_, j) => h('i', { class: j === frame ? 'on' : '' })) : []));
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(i === current)));
  }
  box.step = () => {
    tick += 1;
    // Plusieurs parties (hanches, bras, dos) : deux tours chacune, sauf si on en a choisi une.
    const length = Math.max(loops[current].length, 2);
    if (!locked && parts.length > 1 && tick >= length * 2) { current = (current + 1) % parts.length; tick = 0; }
    paint(loops[current][tick % loops[current].length]);
  };
  const setPaused = (value) => { paused = value; box.toggleAttribute('data-anim', !paused && moving); };
  setPaused(paused);
  if (parts.length > 1 && controls) {
    chips = parts.map((p, i) => h('button', { type: 'button', class: 'chip', onclick: () => { buzz(); current = i; tick = 0; locked = true; paint(paused ? stillIndex(i) : 0); } }, p.label));
    box.classList.add('parts');
    box.append(h('div', { class: 'pose-tags', role: 'group', 'aria-label': 'Choisir le mouvement montré' }, chips));
  }
  if (controls && moving) {
    const toggle = h('button', { type: 'button', class: 'pose-play' });
    const draw = () => { toggle.innerHTML = icon(paused ? 'play' : 'pause'); toggle.setAttribute('aria-label', paused ? 'Animer le dessin' : 'Arrêter le dessin'); };
    toggle.addEventListener('click', () => { buzz(); wantsPause = !paused; setPaused(wantsPause); if (paused) paint(stillIndex(current)); else tick = loops[current].indexOf(stillIndex(current)); draw(); });
    draw();
    box.append(toggle);
  }
  const demo = controls && move ? demo3d(move) : null;
  if (demo) { box.classList.add('has-demo'); box.append(demo); }
  box.append(dots);
  paint(paused ? stillIndex(0) : 0);
  return box;
}
export const demo3d = (m) => demoButton(m, { onError: toast });
export const thumb = (art) => h('img', { class: 'thumb', src: (IMAGES[art] ?? IMAGES.walk).parts[0].still, alt: '', width: '72', height: '54', loading: 'lazy', decoding: 'async' });

export const rules = (m) => h('dl', { class: 'rules' },
  h('div', {}, h('dt', { html: icon('check') + '<span>Quoi faire</span>' }), h('dd', {}, m.quoi)),
  m.dos ? h('div', { class: 'back-rule' }, h('dt', { html: icon('shield') + '<span>Règle dos</span>' }), h('dd', {}, m.dos)) : null,
  m.pourquoi ? h('div', {}, h('dt', { html: icon('info') + '<span>Pourquoi</span>' }), h('dd', {}, m.pourquoi)) : null);

export const details = (m) => [
  m.setup ? h('p', {}, h('strong', {}, 'Place-toi. '), m.setup) : null,
  m.steps ? h('ol', { class: 'steps' }, m.steps.map((s) => h('li', {}, s))) : null,
  m.note ? h('p', { class: 'muted' }, m.note) : null,
];
export function moveSheet(m) {
  openSheet(m.name, [pose(m.art, m.name, { move: m }), rules(m), details(m),
    h('p', { class: 'zone-tags' }, (m.zones ?? []).map((z) => h('span', { class: 'tag' }, ZONES[z])))]);
}
export const moveRow = (m, sub) => h('li', {}, h('button', { type: 'button', class: 'move-row', onclick: () => moveSheet(m) },
  thumb(m.art), h('span', { class: 'grow' }, h('strong', {}, m.name), h('small', {}, sub ?? m.quoi)), h('span', { html: icon('right') })));

export const header = (title, sub, action) => h('header', { class: 'page-head' },
  h('div', {}, sub ? h('p', { class: 'muted' }, sub) : null, h('h1', {}, title)), action);

export function profileToggle(onChange) {
  const current = get().profile;
  return h('div', { class: 'segmented profile', role: 'group', 'aria-label': 'Profil' },
    Object.values(PROFILES).map((p) => h('button', { type: 'button', 'aria-pressed': String(p.id === current), onclick: () => {
      if (p.id === get().profile) return;
      buzz(); update((s) => { s.profile = p.id; }); onChange?.();
    } }, p.label, h('small', {}, `${p.taille} · ${p.poids}`))));
}
export const todayFeel = () => get().people[get().profile].backLog[dayKey()] ?? 'ok';
export function feelPicker(value, onPick) {
  return h('div', { class: 'segmented feel', role: 'group', 'aria-label': 'Comment va ton dos aujourd’hui' },
    Object.values(FEELS).map((f) => h('button', { type: 'button', class: f.id, 'aria-pressed': String(f.id === value), onclick: () => {
      buzz(); update((s, me) => { me.backLog[dayKey()] = f.id; }); onPick(f.id);
    } }, f.label)));
}
export function toast(text, action) {
  document.querySelector('.toast')?.remove();
  const el = h('div', { class: 'toast', role: 'status' }, h('span', {}, text),
    action ? h('button', { type: 'button', onclick: () => { el.remove(); action.run(); } }, action.label) : null);
  document.body.append(el);
  setTimeout(() => el.remove(), 7000);
}

/** Le calcul du total d’une séance, replié par défaut. */
export function volumeDetail(session) {
  const rows = sessionBreakdown(session);
  return rows.length ? h('details', { class: 'volume-detail' }, h('summary', {}, 'Voir le calcul du total'),
    h('ul', {}, rows.map((r) => h('li', {}, h('span', {}, h('strong', {}, r.name), h('small', {}, r.label)), h('b', {}, `${r.volume.toLocaleString('fr-CA')} lb`))))) : null;
}

/** Lien vers l’autre app de Pascal : Sadhana (kundalini). */
export const sadhanaLink = () => h('a', { class: 'app-link', href: SADHANA.url, target: '_blank', rel: 'noopener', 'data-testid': 'sadhana-link' },
  h('span', { class: 'app-ico', html: icon('waves') }),
  h('span', { class: 'grow' }, h('strong', {}, 'Kundalini · Sadhana'), h('small', {}, '5 kriyas et programme de 30 jours')),
  h('span', { class: 'app-out', html: icon('external') }));
