import { h, buzz } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { silhouette } from '../ui/silhouette.js';
import { header, moveRow, profileToggle, todayFeel } from '../ui/common.js';
import { get, person, update } from '../core/state.js';
import * as E from '../core/engine.js';
import { PLAN_TEXT, FEELS } from '../data/plans.js';
import { LIFTS, MORNING, SHOWER, WARMUPS, STRETCHES, BODY, ROWER, SADHANA, RED_FLAG, ZONES, AFTER } from '../data/exercises.js';
import { PROFILES } from '../data/profiles.js';

const GROUPS = [['Matin', MORNING], ['Haltères', Object.values(LIFTS)], ['Échauffement', WARMUPS], ['Étirements', STRETCHES], ['Poids du corps et rameur', [...Object.values(BODY), ROWER]]];
let zone = null;

export default function guide(root) {
  const draw = () => {
    const s = get(), p = PROFILES[s.profile], feel = todayFeel();
    const pick = (z) => { zone = zone === z ? null : z; buzz(); draw(); root.querySelector('#moves')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    const sil = silhouette({ profile: s.profile, worked: zone ? [zone] : [], protect: true, onZone: pick });
    sil.classList.add('large');
    const section = (title, ...body) => h('section', { class: 'card' }, h('h2', {}, title), body);
    const list = (items) => h('ul', { class: 'bullets' }, items.map((t) => h('li', {}, t)));
    const didK = person().extras.some((x) => x.kind === 'kundalini' && E.dayKey(x.startedAt) === E.dayKey());
    root.replaceChildren(h('div', { class: 'page' },
      header('Guide', 'Chaque mouvement, simplement'),
      profileToggle(draw),
      h('section', { class: 'card' }, sil,
        h('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrer par zone' },
          [[null, 'Tout'], ...Object.entries(ZONES)].map(([z, label]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(zone === z), onclick: () => { zone = z; buzz(); draw(); } }, label)))),
      h('div', { id: 'moves', class: 'stack' }, GROUPS.map(([title, moves]) => {
        const shown = moves.filter((m) => !zone || m.zones.includes(zone));
        return shown.length ? section(title, h('ul', { class: 'list' }, shown.map((m) => moveRow(m)))) : null;
      })),
      section('Le plan', h('dl', { class: 'rules' },
        h('div', {}, h('dt', {}, 'Quoi'), h('dd', {}, PLAN_TEXT.quoi)),
        h('div', {}, h('dt', {}, 'Quand'), h('dd', {}, PLAN_TEXT.quand)),
        h('div', {}, h('dt', {}, 'Pourquoi'), h('dd', {}, PLAN_TEXT.pourquoi)))),
      section('Ton dos décide', list(Object.values(FEELS).map((f) => `${f.label} : ${f.id === 'ok' ? 'La séance complète.' : f.line.replace(/^[^:]+: (.)/, (_, c) => c.toUpperCase())}`))),
      section(SHOWER.name, h('p', {}, SHOWER.quoi + ' ' + SHOWER.dos), list(SHOWER.tips)),
      section(`${p.label}, ${p.taille}, ${p.poids}`, h('p', {}, p.leviers), h('h3', {}, 'Monter les poids'), list(p.progres)),
      section('Manger et boire', h('p', {}, h('strong', {}, 'Protéines : '), p.proteines + '.'), list(AFTER.map((a) => `${a.title} : ${a.detail}`))),
      section('Le lendemain', list(PLAN_TEXT.lendemain)),
      section('En option : ' + SADHANA.name, h('p', {}, `${SADHANA.duration} la première semaine. ${SADHANA.quoi}`), h('p', {}, SADHANA.dos),
        h('img', { class: 'wide-art', src: 'exercises/kundalini.jpg', alt: 'Position assise, mains jointes', width: '1200', height: '1600', loading: 'lazy' }),
        h('div', { class: 'row wrap' },
          h('a', { class: 'btn', href: SADHANA.url, target: '_blank', rel: 'noopener', html: icon('external') + '<span>Ouvrir Sadhana</span>' }),
          h('button', { type: 'button', class: 'btn', disabled: didK, onclick: () => { buzz(); update((st, me) => { me.extras.unshift({ id: 'k' + Date.now(), kind: 'kundalini', startedAt: Date.now(), durationSec: 1200 }); }); draw(); } }, didK ? 'Fait aujourd’hui' : 'Marquer fait'))),
      h('aside', { class: 'warning', html: icon('shield') }, h('p', {}, h('strong', {}, 'Précaution. '), RED_FLAG))));
  };
  draw();
}
