import { h, buzz } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { openSheet } from '../ui/sheet.js';
import { silhouette } from '../ui/silhouette.js';
import { feelPicker, header, moveRow, profileToggle, thumb, sadhanaLink, todayFeel } from '../ui/common.js';
import { settingsSheet } from './settings.js';
import { get, person } from '../core/state.js';
import * as E from '../core/engine.js';
import { FEELS } from '../data/plans.js';
import { LIFTS, MORNING, ZONES } from '../data/exercises.js';
import { PROFILES } from '../data/profiles.js';
import { play } from '../core/voice.js';

export function zoneSheet(zone, feel) {
  const all = [['Matin', MORNING], ['Séance haltères', E.exerciseIds('ok').map((id) => LIFTS[id])]];
  openSheet(ZONES[zone], [
    zone === 'lombaires' ? h('p', { class: 'banner' }, feel === 'ok' ? 'On protège le bas du dos en renforçant le ventre et les fesses autour de lui.' : FEELS[feel].line) : null,
    all.map(([title, list]) => {
      // La séance ne montre que les mouvements gardés selon le dos du jour.
      const moves = list.filter((m) => m.zones.includes(zone) && (title === 'Matin' || E.exerciseIds(feel).includes(m.id)));
      return moves.length ? [h('h3', {}, title), h('ul', { class: 'list' }, moves.map((m) => moveRow(title === 'Matin' ? m : E.liftFor(m.id, feel))))] : null;
    }),
  ]);
}

export default function home(root) {
  const draw = () => {
    const s = get(), me = person(), today = E.dayKey(), feel = todayFeel();
    const week = E.weekKeys(today), days = E.activeDays(me), n = week.filter((d) => days.has(d)).length;
    const planned = E.isPlannedDay(today, me.startWeekday);
    const didSession = me.sessions.some((x) => E.dayKey(x.startedAt) === today);
    const didMorning = me.extras.some((x) => x.kind === 'morning' && E.dayKey(x.startedAt) === today);
    const open = me.active;
    const ids = E.exerciseIds(feel);
    const worked = [...new Set((planned && !didSession ? ids.map((id) => LIFTS[id]) : MORNING).flatMap((m) => m.zones))];
    const C = 2 * Math.PI * 26;
    const ring = h('div', { class: 'week card' },
      h('div', { class: 'ring', role: 'img', 'aria-label': `${n} jours actifs sur 7 cette semaine`, html:
        `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" class="track"/><circle cx="32" cy="32" r="26" class="value" stroke-dasharray="${(C * n) / 7} ${C}"/></svg><b>${n}<small>/7</small></b>` }),
      h('div', { class: 'grow' },
        h('p', {}, h('strong', {}, 'Cette semaine')),
        h('ol', { class: 'dots' }, week.map((d, i) => h('li', { class: (days.has(d) ? 'done ' : '') + (d === today ? 'today' : ''), 'aria-label': `${d}${days.has(d) ? ', fait' : ''}` }, 'LMMJVSD'[i]))),
        h('p', { class: 'muted small' }, `Semaine ${E.programWeek(me)} sur 8 · série de ${E.streak(days)} jour${E.streak(days) > 1 ? 's' : ''}`)));

    const sessionSub = open ? 'Reprendre où tu étais' : didSession ? 'Fait aujourd’hui, bravo' : !planned ? 'Jour libre aujourd’hui' : feel === 'hurt' ? 'Courte et douce' : feel === 'stiff' ? 'Allégée pour ton dos' : 'Prévue aujourd’hui';
    const count = `${ids.length} mouvements`;
    const action = (href, art, title, sub, main) => h('a', { class: 'action' + (main ? ' main' : ''), href, onclick: buzz }, thumb(art), h('strong', {}, title), h('small', {}, sub));
    const homeClip = open ? ['home-open'] : feel === 'hurt' ? ['home-hurt'] : feel === 'stiff' ? ['home-stiff'] : !didMorning ? ['home-matin'] : didSession ? ['home-done'] : planned ? ['home-go'] : ['home-free'];

    root.replaceChildren(h('div', { class: 'page' },
      header(E.greeting() + '.', new Intl.DateTimeFormat('fr-CA', { timeZone: E.TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Réglages', html: icon('settings'), onclick: () => settingsSheet(draw) })),
      profileToggle(draw),
      h('section', { class: 'card feel-card', 'aria-labelledby': 'dos-t' },
        h('h2', { id: 'dos-t' }, 'Ton dos aujourd’hui ?'),
        feelPicker(feel, draw),
        h('p', { class: 'line ' + feel, 'aria-live': 'polite' }, feel === 'ok' && !planned ? 'Tout va bien. La routine du matin suffit aujourd’hui.' : FEELS[feel].line)),
      h('div', { class: 'actions' },
        action('#/matin', 'rise', 'Matin', didMorning ? 'Fait aujourd’hui' : '6 min, puis la douche', !didMorning),
        action('#/seance', 'goblet', 'Séance haltères', h('span', {}, count, h('br'), sessionSub), didMorning && (planned || !!open) && !didSession)),
      h('section', { class: 'card', 'aria-labelledby': 'corps-t' },
        h('div', { class: 'row between' }, h('h2', { id: 'corps-t' }, planned && !didSession ? 'Travaillé aujourd’hui' : 'Travaillé ce matin'),
          h('button', { type: 'button', class: 'text-btn', html: icon('volume') + '<span>Écouter</span>', onclick: () => play(homeClip, FEELS[feel].line) })),
        silhouette({ profile: s.profile, worked, protect: true, onZone: (z) => { buzz(); zoneSheet(z, feel); } }),
        h('div', { class: 'chips zone-chips', role: 'group', 'aria-label': 'Voir les mouvements d’une zone' },
          Object.entries(ZONES).map(([z, label]) => h('button', { type: 'button', class: 'chip' + (worked.includes(z) ? ' on' : ''), onclick: () => { buzz(); zoneSheet(z, feel); } }, label))),
        h('p', { class: 'legend muted small' }, h('span', { class: 'key worked' }), 'Travaillé ', h('span', { class: 'key guard' }), 'Bas du dos protégé · Touche une zone')),
      ring,
      h('nav', { class: 'tiles', 'aria-label': 'Aussi' },
        [['#/corps', 'body', 'Poids du corps'], ['#/rameur', 'waves', 'Rameur'], ['#/guide', 'book', 'Guide'], ['#/progres', 'chart', 'Progrès']]
          .map(([href, i, label]) => h('a', { href, class: 'tile', html: icon(i) + `<span>${label}</span>` }))),
      h('p', { class: 'muted small' }, `${PROFILES[s.profile].depart} Protéines : ${PROFILES[s.profile].proteines}.`),
      sadhanaLink()));
  };
  draw();
}
