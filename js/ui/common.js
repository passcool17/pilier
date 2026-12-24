// Morceaux partagés par les écrans.
import { h, buzz } from './dom.js';
import { icon } from './icons.js';
import { openSheet } from './sheet.js';
import { IMAGES, ZONES } from '../data/exercises.js';
import { get, update } from '../core/state.js';
import { dayKey } from '../core/engine.js';
import { FEELS } from '../data/plans.js';
import { PROFILES } from '../data/profiles.js';

/** Images départ / arrivée qui alternent doucement ; un toucher fige l’une ou l’autre. */
export function pose(art, name, { controls = true, eager = false } = {}) {
  const set = IMAGES[art] ?? IMAGES.stand;
  const img = (src, cls, alt) => h('img', { src, class: cls, alt, width: '600', height: '800', loading: eager ? 'eager' : 'lazy', decoding: 'async' });
  const box = h('div', { class: 'pose' + (set.b ? ' duo' : '') + (art === 'bridge' ? ' wide' : '') },
    img(set.a, 'a', set.b ? `${name}, ${set.labels[0].toLowerCase()}` : name),
    set.b ? img(set.b, 'b', `${name}, ${set.labels[1].toLowerCase()}`) : null);
  if (set.b && controls) {
    const buttons = set.labels.map((label, i) => h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: () => {
      const key = i ? 'b' : 'a';
      const already = box.dataset.show === key;
      if (already) delete box.dataset.show; else box.dataset.show = key;
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(!already && j === i)));
      buzz();
    } }, label));
    box.append(h('div', { class: 'pose-tags' }, buttons));
  }
  return box;
}
export const thumb = (art) => h('img', { class: 'thumb', src: (IMAGES[art] ?? IMAGES.stand).a, alt: '', width: '60', height: '80', loading: 'lazy', decoding: 'async' });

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
  openSheet(m.name, [pose(m.art, m.name), rules(m), details(m),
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
