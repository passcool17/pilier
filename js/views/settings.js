import { h, buzz } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { openSheet } from '../ui/sheet.js';
import { confirmDialog } from '../ui/confirm.js';
import * as E from '../core/engine.js';
import { PROFILES } from '../data/profiles.js';
import { profileToggle, toast, sadhanaLink } from '../ui/common.js';
import * as S from '../core/state.js';
import { LIFTS } from '../data/exercises.js';
import { play, stop } from '../core/voice.js';

export function applyTheme() {
  const t = S.get().settings.theme;
  document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1c2621' : '#2f4a40');
}
export function exportFile() {
  const a = h('a', { href: URL.createObjectURL(new Blob([S.exportJSON(S.get())], { type: 'application/json' })), download: `pilier-sauvegarde-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function backupControls(done) {
  const input = h('input', { type: 'file', accept: 'application/json,.json', class: 'visually-hidden', id: 'import-file', tabindex: '-1', 'aria-label': 'Fichier de sauvegarde Pilier à importer' });
  const error = h('p', { class: 'error', role: 'alert' });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    error.textContent = '';
    try {
      const next = S.importJSON(await file.text());
      const before = structuredClone(S.get());
      S.replace(next); applyTheme(); done?.();
      toast('Sauvegarde importée.', { label: 'Annuler', run: () => { S.replace(before); applyTheme(); done?.(); } });
    } catch (e) {
      error.textContent = e instanceof SyntaxError ? 'Ce fichier est illisible. Choisis un fichier « pilier-sauvegarde ».' : e.message;
    }
    input.value = '';
  });
  return h('div', {}, h('div', { class: 'row wrap' },
    h('button', { type: 'button', class: 'btn', html: icon('download') + '<span>Exporter</span>', onclick: exportFile }),
    h('button', { type: 'button', class: 'btn', html: icon('upload') + '<span>Importer</span>', onclick: () => input.click() }), input), error);
}

export function settingsSheet(onClose) {
  let sheet, erased = null; // ce qui vient d’être effacé, tant que les Réglages restent ouverts
  const draw = () => {
    const s = S.get(), me = S.person();
    const choice = (label, options, value, pick) => h('fieldset', {}, h('legend', {}, label), h('div', { class: 'segmented' },
      options.map(([v, text]) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => { buzz(); S.update((st, p) => pick(v, st, p)); applyTheme(); draw(); } }, text))));
    const onOff = [[true, 'Oui'], [false, 'Non']];
    sheet.body.replaceChildren(
      profileToggle(draw),
      choice('Jours d’haltères', [[1, 'Lun, mer, ven'], [2, 'Mar, jeu, sam']], me.startWeekday, (v, st, p) => { p.startWeekday = v; }),
      choice('Repos entre les tours', [[60, '60 s'], [75, '75 s'], [90, '90 s']], s.settings.restSec, (v, st) => { st.settings.restSec = v; }),
      choice('Couleurs', [['light', 'Clair'], ['dark', 'Sombre'], ['auto', 'Auto']], s.settings.theme, (v, st) => { st.settings.theme = v; }),
      choice('Bips du minuteur', onOff, s.settings.sound, (v, st) => { st.settings.sound = v; }),
      choice('Coach vocal', onOff, s.settings.voice, (v, st) => { st.settings.voice = v; if (v) play(['hello'], 'Coach vocal activé.'); else stop(); }),
      h('fieldset', {}, h('legend', {}, 'Haltères de départ (lb)'), h('p', { class: 'small muted' }, 'Poids d’un seul haltère.'), Object.values(LIFTS).filter((l) => l.kind !== 'hold').map((l) => {
        const input = h('input', { type: 'number', inputmode: 'numeric', min: '5', max: '100', step: '5', value: String(me.weights[l.id] ?? 10), id: 'w-' + l.id });
        input.addEventListener('change', () => {
          const v = Number(input.value);
          if (v >= 5 && v <= 100) S.update((st, p) => { p.weights[l.id] = v; });
          else input.value = String(me.weights[l.id]);
        });
        return h('label', { class: 'field-row', for: 'w-' + l.id }, h('span', {}, l.name), input);
      })),
      h('fieldset', {}, h('legend', {}, 'Sauvegarde'), backupControls(draw)),
      historyBlock(s.profile, me),
      h('fieldset', {}, h('legend', {}, 'Mes autres apps'), sadhanaLink()),
      h('section', { class: 'about', 'aria-label': 'À propos des dessins' },
        h('p', { class: 'small' }, 'Pilier 2.3.0. Dessins : ',
          h('a', { href: 'https://github.com/bryllim/workout-guide', target: '_blank', rel: 'noopener' }, 'Workout Guide'),
          ' (Everkinetic et Bryl Lim), recadrés, adaptés et complétés pour Pilier, licence ',
          h('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/', target: '_blank', rel: 'noopener' }, 'CC BY-SA 4.0'), '.'),
        h('p', { class: 'small', 'data-testid': 'about-3d' }, 'Démos 3D : talktofit-3d-exercises, de Mustafa Cihat Aykaş (MIT). Machines : gym3d, de devteamdrew (MIT). Affichage : three.js (MIT). Licences dans le dossier demo3d de l’app.')),
      h('button', { type: 'button', class: 'text-btn muted reset-all', onclick: async () => {
        if (!await confirmDialog({ title: 'Tout effacer ?', lines: ['Historique et réglages des deux profils reviennent à zéro.', 'L’ancienne sauvegarde v1 reste dans le téléphone.'], confirm: 'Tout effacer' })) return;
        erased = null; S.replace(S.blankState()); applyTheme(); draw();
      } }, 'Tout effacer (les deux profils et les réglages)'));
  };
  function historyBlock(profile, me) {
    const who = PROFILES[profile].label, other = PROFILES[profile === 'homme' ? 'fille' : 'homme'].label;
    const undo = erased?.profile === profile ? erased : null;
    return h('fieldset', { class: 'history' }, h('legend', {}, 'Historique'),
      h('p', { class: 'small muted' }, `Profil ${who}. Les réglages et les poids restent.`),
      h('button', { type: 'button', class: 'btn danger xl', 'data-testid': 'erase-history', disabled: !E.hasHistory(me), html: icon('trash') + '<span>Effacer l’historique</span>', onclick: async () => {
        const ok = await confirmDialog({ title: `Effacer l’historique du profil ${who} ?`, lines: [
          'Seront effacés : les séances, les exercices bonus, le rameur, les pompes et tractions, les matins, le dos du jour et les protéines.',
          `Gardés : tes réglages, tes poids d’haltères et le profil ${other}.`,
          'Pour garder une copie, fais « Exporter » avant.'], confirm: 'Effacer l’historique' });
        if (!ok) return;
        S.update((st) => { erased = { profile, data: E.clearHistory(st.people[profile]) }; });
        buzz(); draw();
        sheet.body.querySelector('[data-testid="undo-erase"]')?.focus();
      } }),
      h('p', { class: 'small history-status', role: 'status' }, undo ? 'Historique effacé. ' : !E.hasHistory(me) ? 'Rien à effacer pour ce profil.' : '',
        undo ? h('button', { type: 'button', class: 'text-btn', 'data-testid': 'undo-erase', onclick: () => { S.update((st) => { Object.assign(st.people[profile], undo.data); }); erased = null; buzz(); draw(); } }, 'Annuler') : null));
  }
  sheet = openSheet('Réglages', [], { onClose });
  draw();
}
