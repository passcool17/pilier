import { h, buzz } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { header, pose, rules, details, profileToggle, toast } from '../ui/common.js';
import { get, person, update } from '../core/state.js';
import { BODY } from '../data/exercises.js';
import { PROFILES } from '../data/profiles.js';

const counts = {};

export default function corps(root) {
  const draw = () => {
    const key = get().profile;
    const block = (ex) => {
      const list = (counts[key + ex.id] ??= Array(ex.sets).fill(0));
      const total = () => list.reduce((a, b) => a + b, 0);
      const save = h('button', { type: 'button', class: 'btn primary xl', onclick: () => {
        const n = total(), sets = list.filter(Boolean);
        const id = ex.id + Date.now();
        buzz(); update((s, me) => { me.extras.unshift({ id, kind: ex.id, startedAt: Date.now(), durationSec: 60, count: n, sets }); });
        list.fill(0); draw();
        toast(`${n} répétitions enregistrées.`, { label: 'Annuler', run: () => { update((s, me) => { me.extras = me.extras.filter((x) => x.id !== id); }); draw(); } });
      } });
      const refresh = () => { const n = total(); save.textContent = n ? `Enregistrer ${n} répétitions` : 'Compte au moins une répétition'; save.disabled = !n; };
      const row = (i) => {
        const out = h('output', { 'aria-live': 'polite' }, String(list[i]));
        const change = (d) => { list[i] = Math.max(0, Math.min(500, list[i] + d)); out.textContent = list[i]; buzz(); refresh(); };
        return h('li', {}, h('span', {}, `Série ${i + 1}`),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Série ${i + 1} : une de moins`, html: icon('minus'), onclick: () => change(-1) }), out,
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Série ${i + 1} : une de plus`, html: icon('plus'), onclick: () => change(1) }),
          h('button', { type: 'button', class: 'chip', 'aria-label': `Série ${i + 1} : cinq de plus`, onclick: () => change(5) }, '+5'));
      };
      refresh();
      const last = person().extras.find((x) => x.kind === ex.id && x.count);
      return h('section', { class: 'card' }, h('h2', {}, ex.name), pose(ex.art, ex.name, { move: ex }), rules(ex),
        h('details', {}, h('summary', {}, 'Comment faire'), details(ex)),
        h('ol', { class: 'counter' }, list.map((_, i) => row(i))),
        h('button', { type: 'button', class: 'text-btn', html: icon('plus') + '<span>Ajouter une série</span>', onclick: () => { list.push(0); draw(); } }),
        save, h('p', { class: 'muted small' }, last ? `Dernière fois : ${last.count} répétitions.` : 'Pas encore d’entrée : compte tes répétitions puis enregistre.'));
    };
    root.replaceChildren(h('div', { class: 'page' },
      header('Poids du corps', 'Pompes et tractions'),
      profileToggle(draw),
      h('section', { class: 'card' }, h('dl', { class: 'rules' },
        h('div', {}, h('dt', {}, 'Quoi'), h('dd', {}, 'Pompes en 3 séries propres, ou le grand défi. Tractions : 3 séries de 1 à 5.')),
        h('div', {}, h('dt', {}, 'Quand'), h('dd', {}, 'Jour d’haltères : des pompes à la place de la poussée au sol, pas en plus. Les tractions, quand le dos est reposé.')),
        h('div', {}, h('dt', {}, 'Pourquoi'), h('dd', {}, PROFILES[key].pompes)))),
      block(BODY.pushup), block(BODY.chinup)));
  };
  draw();
}
