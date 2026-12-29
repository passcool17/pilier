import { h, buzz } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { header, pose, rules, profileToggle, toast } from '../ui/common.js';
import { get, person, update } from '../core/state.js';
import { countdown, clock, beep, unlockAudio, keepAwake } from '../core/timer.js';
import { ROWER } from '../data/exercises.js';
import { PROFILES } from '../data/profiles.js';

export default function rameur(root) {
  let minutes = 15, level = ROWER.defaultLevel, timer = null, lastId = null;
  const stop = () => { timer?.stop(); timer = null; keepAwake(false); };
  const log = (durationSec) => {
    const id = 'r' + Date.now();
    update((s, me) => { me.extras.unshift({ id, kind: 'rower', startedAt: Date.now(), durationSec, level }); });
    return id;
  };

  function form() {
    const field = (name, label, step = '1') => h('label', { class: 'field' }, h('span', {}, label), h('input', { name, type: 'number', min: '0', step, inputmode: 'decimal' }));
    const error = h('p', { class: 'error', role: 'alert' });
    const f = h('form', { class: 'screen-form', novalidate: true },
      h('div', { class: 'grid2' }, field('time', 'Temps (min)'), field('count', 'Coups'), field('dist', 'Distance', '0.01'), field('cal', 'Calories (gonflées)')),
      error, h('button', { type: 'submit', class: 'btn primary xl' }, 'Enregistrer l’écran'));
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = Object.fromEntries(['time', 'count', 'dist', 'cal'].map((k) => [k, f.elements[k].value === '' ? null : Number(f.elements[k].value)]));
      if (!v.time && !v.count) { error.textContent = 'Inscris au moins le temps ou le nombre de coups.'; return; }
      update((s, me) => {
        const same = me.extras.find((x) => x.id === lastId);
        const entry = same ?? { id: 'r' + Date.now(), kind: 'rower', startedAt: Date.now(), level };
        Object.assign(entry, { durationSec: v.time ? Math.round(v.time * 60) : entry.durationSec ?? 0, count: v.count, dist: v.dist, cal: v.cal });
        if (!same) me.extras.unshift(entry);
      });
      lastId = null; buzz(); draw();
      toast('Rameur enregistré.');
    });
    return f;
  }

  function running() {
    const total = minutes * 60;
    const num = h('b', {}, clock(total));
    const C = 2 * Math.PI * 44;
    const ring = h('div', { class: 'ring big huge', role: 'timer', 'aria-label': 'Temps restant', html: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="track"/><circle cx="50" cy="50" r="44" class="value" stroke-dasharray="${C} ${C}"/></svg>` });
    ring.append(num);
    const started = Date.now();
    let paused = 0, pausedAt = null;
    const elapsed = () => Math.round((Date.now() - started - paused - (pausedAt ? Date.now() - pausedAt : 0)) / 1000);
    const end = (seconds) => { stop(); if (seconds >= 30) { lastId = log(Math.min(seconds, total)); toast('Séance de rame enregistrée. Ajoute les chiffres de l’écran.'); } draw(); };
    const pauseBtn = h('button', { type: 'button', class: 'btn', html: icon('pause') + '<span>Pause</span>', onclick: () => {
      buzz();
      if (timer.paused) { paused += Date.now() - pausedAt; pausedAt = null; timer.resume(); pauseBtn.innerHTML = icon('pause') + '<span>Pause</span>'; }
      else { pausedAt = Date.now(); timer.pause(); pauseBtn.innerHTML = icon('play') + '<span>Reprendre</span>'; }
    } });
    root.replaceChildren(h('div', { class: 'page center' },
      header('Rame.', `${minutes} min, niveau ${level}, 20 à 24 coups par minute`),
      ring, h('p', { class: 'banner' }, ROWER.dos),
      h('p', {}, ROWER.quoi),
      h('div', { class: 'row' }, pauseBtn, h('button', { type: 'button', class: 'btn primary grow', onclick: () => end(elapsed()) }, 'Terminer'))));
    keepAwake(true);
    timer = countdown({ seconds: total, onTick: (left) => { num.textContent = clock(left); ring.querySelector('.value').style.strokeDasharray = `${(C * left) / total} ${C}`; if (get().settings.sound && left <= 3 && left > 0) beep(660); }, onDone: () => { if (get().settings.sound) beep(990, 400); buzz(); end(total); } });
  }

  function draw() {
    const p = PROFILES[get().profile];
    const hint = h('p', { class: 'line', 'aria-live': 'polite' });
    const startBtn = h('button', { type: 'button', class: 'btn primary xl', onclick: () => { unlockAudio(); buzz(); running(); } });
    const durations = h('div', { class: 'segmented' }), levels = h('div', { class: 'levels', role: 'group', 'aria-label': 'Niveau' });
    const refresh = () => {
      durations.replaceChildren(...ROWER.durations.map((m) => h('button', { type: 'button', 'aria-pressed': String(m === minutes), onclick: () => { minutes = m; buzz(); refresh(); } }, `${m} min`)));
      levels.replaceChildren(...Array.from({ length: 16 }, (_, i) => h('button', { type: 'button', class: 'chip' + (i + 1 >= ROWER.levelMin && i + 1 <= ROWER.levelMax ? ' good' : ''), 'aria-pressed': String(i + 1 === level), onclick: () => { level = i + 1; buzz(); refresh(); } }, String(i + 1))));
      hint.textContent = level > ROWER.levelMax ? `Niveau ${level} : trop lourd pour le dos. Reste entre 6 et 8.` : level < ROWER.levelMin ? `Niveau ${level} : très doux, parfait pour récupérer.` : `Niveau ${level} : bon choix.`;
      startBtn.textContent = `Démarrer ${minutes} min`;
    };
    refresh();
    const mine = person().extras.filter((x) => x.kind === 'rower').slice(0, 3);
    root.replaceChildren(h('div', { class: 'page' },
      header('Rameur', ROWER.machine),
      profileToggle(draw),
      h('section', { class: 'card' }, pose('rower', 'Rameur', { move: ROWER }), rules(ROWER), h('p', { class: 'muted' }, p.rameur)),
      h('section', { class: 'card' }, h('h2', {}, 'Durée d’un trait'), durations, h('h2', {}, 'Niveau (vise 6 à 8)'), levels, hint, startBtn),
      h('section', { class: 'card' }, h('h2', {}, lastId ? 'Les chiffres de l’écran' : 'Noter l’écran'), h('p', { class: 'muted small' }, 'Recopie ce que la console affiche.'), form()),
      h('section', { class: 'card' }, h('h2', {}, 'Dernières fois'), mine.length
        ? h('ul', { class: 'bullets' }, mine.map((x) => h('li', {}, `${new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long' }).format(x.startedAt)} : ${Math.round(x.durationSec / 60)} min, niveau ${x.level ?? '?'}${x.count ? `, ${x.count} coups` : ''}`)))
        : h('p', { class: 'muted' }, 'Rien encore. Lance un bloc de 12 à 15 minutes pour commencer.')),
      h('section', { class: 'card' }, h('h2', {}, 'Bien ramer'), h('ul', { class: 'bullets' }, ROWER.conseils.map((t) => h('li', {}, t))))));
  }
  draw();
  return stop;
}
