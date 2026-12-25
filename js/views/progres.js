import { h, buzz, fmtDay } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { header, profileToggle, volumeDetail } from '../ui/common.js';
import { backupControls } from './settings.js';
import { bonusSheet, bonusRow, dayName } from './bonus.js';
import * as S from '../core/state.js';
import * as E from '../core/engine.js';
import { LIFTS } from '../data/exercises.js';
import { PROFILES } from '../data/profiles.js';

let month = null, chartEx = 'goblet', picked = null, pickedOn = null;
const KIND = { morning: 'Routine du matin', rower: 'Rameur', pushup: 'Pompes', chinup: 'Tractions', kundalini: 'Sadhana' };
const SVG = 'http://www.w3.org/2000/svg';

function lineChart(points) {
  const W = 320, H = 150, pad = 28;
  const max = Math.max(...points.map((p) => p.weight)) + 5, min = Math.max(0, Math.min(...points.map((p) => p.weight)) - 5);
  const x = (i) => (points.length === 1 ? W / 2 : pad + (i * (W - pad - 10)) / (points.length - 1));
  const y = (v) => H - 22 - ((v - min) / (max - min)) * (H - 36);
  const ticks = [...new Set(points.map((p) => p.weight))];
  return h('div', { class: 'chart', html: `<svg xmlns="${SVG}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Poids par séance : ${points.map((p) => `${p.day} ${p.weight} lb`).join(', ')}">
    ${ticks.map((t) => `<line class="grid" x1="${pad}" x2="${W - 6}" y1="${y(t)}" y2="${y(t)}"/><text x="0" y="${y(t) + 4}">${t} lb</text>`).join('')}
    <polyline class="curve" points="${points.map((p, i) => `${x(i)},${y(p.weight)}`).join(' ')}"/>
    ${points.map((p, i) => `<circle class="pt" cx="${x(i)}" cy="${y(p.weight)}" r="4"/>`).join('')}
    <text x="${pad}" y="${H - 4}">${fmtDay(points[0].day)}</text>${points.length > 1 ? `<text x="${W - 4}" y="${H - 4}" text-anchor="end">${fmtDay(points[points.length - 1].day)}</text>` : ''}</svg>` });
}

export default function progres(root) {
  const draw = () => {
    const state = S.get(), me = S.person(), today = E.dayKey();
    month ??= today.slice(0, 7);
    // Le jour choisi revient à « aujourd’hui » quand la date change.
    if (!picked || pickedOn !== today) { picked = today; pickedOn = today; }
    const bonusDays = new Set(me.bonus.map((b) => b.day));
    // Ouvre le tiroir ; au retour, montre le jour où l’on a noté quelque chose.
    const openBonus = (options, focus) => {
      buzz();
      bonusSheet({ ...options, onClose: (date) => { picked = date; month = date.slice(0, 7); draw(); root.querySelector(focus)?.focus({ preventScroll: true }); } });
    };
    // « Annuler » peut arriver après un changement d’écran : on ne redessine que si la page est encore là.
    const rowOptions = { onChange: () => { if (root.querySelector('[data-testid="day-card"]')) draw(); }, edit: (b) => openBonus({ id: b.id }, `[data-bonus="${b.id}"] .bonus-open`) };
    const days = E.activeDays(me), week = E.weekStats(me);
    const sessionDays = new Set(me.sessions.map((s) => E.dayKey(s.startedAt)));
    const morningDays = new Set(me.extras.filter((x) => x.kind === 'morning').map((x) => E.dayKey(x.startedAt)));

    const [y, m] = month.split('-').map(Number);
    const first = month + '-01', length = new Date(Date.UTC(y, m, 0)).getUTCDate(), offset = (E.weekday(first) + 6) % 7;
    const shift = (d) => { const n = new Date(Date.UTC(y, m - 1 + d, 1)); month = n.toISOString().slice(0, 7); buzz(); draw(); };
    const calendar = h('div', { class: 'calendar' },
      h('div', { class: 'row between' },
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Mois précédent', html: icon('left'), onclick: () => shift(-1) }),
        h('h2', {}, fmtDay(first, { month: 'long', year: 'numeric' })),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Mois suivant', html: icon('right'), onclick: () => shift(1) })),
      h('ol', { class: 'days' }, ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => h('li', { class: 'dow', 'aria-hidden': 'true' }, d)),
        Array.from({ length: offset }, () => h('li', { 'aria-hidden': 'true' })),
        Array.from({ length }, (_, i) => {
          const key = `${month}-${String(i + 1).padStart(2, '0')}`;
          const s = sessionDays.has(key), mo = morningDays.has(key), any = days.has(key);
          const bo = bonusDays.has(key);
          return h('li', {}, h('button', { type: 'button', class: ['day', s ? 'lift' : any ? 'light' : '', key === today ? 'today' : '', bo ? 'has-bonus' : ''].filter(Boolean).join(' '), 'data-day': key, disabled: key > today, 'aria-pressed': String(key === picked), 'aria-label': `${i + 1}${s ? ', séance' : ''}${mo ? ', matin' : ''}${bo ? ', bonus' : ''}`, onclick: () => { buzz(); picked = key; draw(); root.querySelector(`[data-day="${key}"]`)?.focus({ preventScroll: true }); } }, String(i + 1)));
        })),
      h('p', { class: 'legend small muted' }, h('span', { class: 'key worked' }), 'Haltères ', h('span', { class: 'key soft' }), 'Matin ou autre ', h('span', { class: 'key dot' }), 'Bonus'),
      h('p', { class: 'small muted' }, 'Touche un jour pour voir ce que tu as fait.'));

    const history = E.loadHistory(me, chartEx);
    const select = h('select', { id: 'chart-ex' }, Object.values(LIFTS).filter((l) => l.kind !== 'hold').map((l) => h('option', { value: l.id, selected: l.id === chartEx }, l.name)));
    select.addEventListener('change', () => { chartEx = select.value; draw(); });

    const weeks = Array.from({ length: 6 }, (_, i) => E.addDays(E.mondayOf(today), -7 * (5 - i)));
    const volumes = weeks.map((w) => E.weekStats(me, w).volume);
    const top = Math.max(...volumes, 1);

    const morning = me.extras.filter((x) => x.kind === 'morning').slice(0, 10);
    const daySessions = me.sessions.filter((s) => E.dayKey(s.startedAt) === picked);
    const dayItems = [
      ...daySessions.map((s) => ({ title: 'Séance haltères', sub: `${E.sessionSets(s)} séries, ${E.sessionVolume(s).toLocaleString('fr-CA')} lb`, detail: volumeDetail(s) })),
      ...me.extras.filter((x) => E.dayKey(x.startedAt) === picked).map((x) => ({ title: KIND[x.kind] ?? x.kind, sub: x.kind !== 'rower' && x.count ? `${x.count} répétitions` : `${Math.max(1, Math.round(x.durationSec / 60))} min` })),
    ];
    const dayEntries = E.dayBonus(me, picked);
    const dayTotal = daySessions.reduce((a, s) => a + E.sessionVolume(s), 0) + dayEntries.reduce((a, b) => a + E.bonusVolume(b), 0);
    const label = dayName(picked);
    const dayCard = h('section', { class: 'card day-card', 'data-testid': 'day-card' },
      h('h2', {}, label[0].toLocaleUpperCase('fr-CA') + label.slice(1)),
      dayTotal ? h('p', { class: 'small' }, 'Soulevé ce jour-là : ', h('strong', {}, `${dayTotal.toLocaleString('fr-CA')} lb`)) : null,
      dayItems.length ? h('ul', { class: 'journal' }, dayItems.map((j) => h('li', {}, h('strong', {}, j.title), h('span', { class: 'small' }, j.sub), j.detail))) : null,
      dayEntries.length ? h('ul', { class: 'bonus-list' }, dayEntries.map((b) => bonusRow(b, rowOptions))) : null,
      !dayItems.length && !dayEntries.length ? h('p', { class: 'empty' }, 'Rien de noté ce jour-là.') : null,
      h('button', { type: 'button', class: 'btn', 'data-testid': 'add-bonus-day', html: icon('plus') + '<span>Ajouter un bonus ce jour-là</span>', onclick: () => openBonus({ day: picked }, '[data-testid="add-bonus-day"]') }));

    const journal = [
      ...me.bonus.map((b) => ({ at: E.dayKey(b.createdAt) === b.day ? b.createdAt : E.keyToDate(b.day).getTime(), bonus: b })),
      ...me.sessions.map((s) => ({ at: s.startedAt, title: 'Séance haltères', sub: `${E.sessionSets(s)} séries, ${E.sessionVolume(s).toLocaleString('fr-CA')} lb, dos : ${s.feel === 'hurt' ? 'mal' : s.feel === 'stiff' ? 'raide' : 'ça va'}` })),
      ...me.extras.filter((x) => x.kind !== 'morning').map((x) => ({ at: x.startedAt, title: KIND[x.kind] ?? x.kind, sub: x.kind === 'rower' ? `${Math.round(x.durationSec / 60)} min, niveau ${x.level ?? '?'}${x.count ? `, ${x.count} coups` : ''}${x.dist ? `, distance ${x.dist}` : ''}` : x.count ? `${x.count} répétitions` : `${Math.round(x.durationSec / 60)} min` })),
    ].sort((a, b) => b.at - a.at).slice(0, 30);
    const date = (t) => new Intl.DateTimeFormat('fr-CA', { timeZone: E.TZ, weekday: 'short', day: 'numeric', month: 'short' }).format(t);

    const grams = me.protein[today] ?? 0;
    const protein = (d) => { buzz(); S.update((st, p) => { p.protein[today] = Math.max(0, Math.min(400, (p.protein[today] ?? 0) + d)); }); draw(); };
    let hasV1 = false;
    try { hasV1 = !!localStorage.getItem(S.V1_KEY); } catch { /* stockage fermé */ }
    const migration = h('p', { class: 'muted small', 'data-testid': 'migration' }, state.migration
      ? `Ancienne app (v1) : ${state.migration.records} entrée${state.migration.records > 1 ? 's' : ''} reprise${state.migration.records > 1 ? 's' : ''} le ${new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'long' }).format(state.migration.at)}. L’ancienne sauvegarde n’a pas été touchée.`
      : hasV1 ? 'Des données de l’ancienne app sont dans ce téléphone.' : 'Aucune donnée de l’ancienne app sur cet appareil.');

    root.replaceChildren(h('div', { class: 'page' },
      header('Progrès', PROFILES[state.profile].label + ', tes efforts'),
      profileToggle(draw),
      h('dl', { class: 'stats card' },
        h('div', {}, h('dt', {}, 'Jours de suite'), h('dd', {}, String(E.streak(days)))),
        h('div', {}, h('dt', {}, 'Séances cette semaine'), h('dd', {}, String(week.sessions))),
        h('div', {}, h('dt', {}, 'Soulevé cette semaine'), h('dd', {}, `${week.volume.toLocaleString('fr-CA')} lb`))),
      week.bonus ? h('p', { class: 'small muted bonus-share', 'data-testid': 'bonus-share' }, `Cette semaine, dont ${week.bonus.toLocaleString('fr-CA')} lb en exercices bonus.`) : null,
      h('button', { type: 'button', class: 'btn primary xl', 'data-testid': 'add-bonus', html: icon('plus') + '<span>Exercice bonus</span>', onclick: () => openBonus({ day: picked }, '[data-testid="add-bonus"]') }),
      h('section', { class: 'card' }, calendar),
      dayCard,
      h('section', { class: 'card' }, h('h2', {}, 'Poids par mouvement'), h('label', { class: 'field', for: 'chart-ex' }, h('span', {}, 'Mouvement'), select),
        history.length ? [lineChart(history), h('p', { class: 'small muted' }, `Dernier : ${history.at(-1).weight} lb, ${history.at(-1).reps} répétitions au total.`)] : h('p', { class: 'empty' }, 'Pas encore de série pour ce mouvement. Fais une séance et la courbe apparaît ici.')),
      h('section', { class: 'card' }, h('h2', {}, 'Total soulevé par semaine'),
        volumes.some(Boolean) ? h('ol', { class: 'bars' }, weeks.map((w, i) => h('li', {}, h('span', { class: 'v' }, volumes[i] ? volumes[i].toLocaleString('fr-CA') : ''), h('span', { class: 'b', style: `height:${Math.max(2, (volumes[i] / top) * 90)}px` }), h('span', { class: 'd' }, fmtDay(w)))))
          : h('p', { class: 'empty' }, 'Le total soulevé s’affichera après ta première séance.'),
        h('p', { class: 'small muted' }, 'En livres : répétitions × poids d’un haltère, × 2 quand tu en tiens deux. Un bras à la fois : les deux côtés s’additionnent.')),
      h('section', { class: 'card' }, h('h2', {}, 'Matins'), morning.length
        ? h('ul', { class: 'bullets' }, morning.map((x) => h('li', {}, date(x.startedAt))))
        : h('p', { class: 'empty' }, 'Aucun matin noté. La routine de 6 minutes s’inscrit ici.', h('br'), h('a', { class: 'btn', href: '#/matin' }, 'Faire le matin'))),
      h('section', { class: 'card' }, h('h2', {}, 'Journal'), journal.length
        ? h('ul', { class: 'journal' }, journal.map((j) => (j.bonus ? bonusRow(j.bonus, { ...rowOptions, showDay: date(E.keyToDate(j.bonus.day).getTime()) })
            : h('li', {}, h('span', { class: 'small muted' }, date(j.at)), h('strong', {}, j.title), h('span', { class: 'small' }, j.sub)))))
        : h('p', { class: 'empty' }, 'Séances, rameur, pompes et tractions apparaîtront ici.')),
      h('section', { class: 'card' }, h('h2', {}, 'Protéines aujourd’hui'), h('p', {}, h('b', { class: 'big-num' }, `${grams} g`), ` sur ${PROFILES[state.profile].proteines.replace(' par jour', '')}`),
        h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: () => protein(10) }, '+10 g'), h('button', { type: 'button', class: 'btn', onclick: () => protein(25) }, '+25 g'), h('button', { type: 'button', class: 'btn', disabled: !grams, onclick: () => protein(-10) }, 'Enlever 10 g'))),
      h('section', { class: 'card' }, h('h2', {}, 'Sauvegarde'), h('p', { class: 'small' }, 'Garde une copie de tes données, ou remets-les sur un autre téléphone.'), backupControls(draw), migration,
        hasV1 ? h('button', { type: 'button', class: 'text-btn', onclick: () => {
          const old = S.fromV1(localStorage.getItem(S.V1_KEY));
          if (old) { const next = S.merge(S.get(), old); next.migration = old.migration; S.replace(next); buzz(); draw(); }
        } }, 'Reprendre les nouveautés de l’ancienne app') : null,
        S.saveError ? h('p', { class: 'error', role: 'alert' }, 'Le téléphone refuse d’enregistrer (espace plein ou navigation privée). Exporte tes données.') : null)));
  };
  draw();
}
