// Exercices bonus : ce qu’on fait en plus de la séance. Tiroir d’ajout ou de modification, et lignes d’affichage.
import { h, buzz, fmtDay } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { openSheet } from '../ui/sheet.js';
import { thumb, toast, demo3d } from '../ui/common.js';
import * as S from '../core/state.js';
import * as E from '../core/engine.js';
import { BONUS } from '../data/exercises.js';

const lb = (n) => `${n.toLocaleString('fr-CA')} lb`;
const dumbbells = (mode) => (mode === 'two' ? '2 haltères' : '1 haltère');
export const bonusLine = (b) => (b.weight
  ? `${b.sets} × ${b.reps} × ${lb(b.weight)} (${dumbbells(b.mode)}) · ${lb(E.bonusVolume(b))}`
  : `${b.sets} × ${b.reps}, sans poids`);
export const dayName = (day) => (day === E.dayKey() ? 'aujourd’hui' : day === E.addDays(E.dayKey(), -1) ? 'hier' : fmtDay(day, { weekday: 'long', day: 'numeric', month: 'long' }));

/** Supprime tout de suite, avec « Annuler ». `notify` affiche le message à un endroit visible. */
function remove(id, after, notify) {
  let gone;
  S.update((s, me) => { gone = E.removeBonus(me, id); });
  if (!gone) return;
  buzz(); after?.();
  const profile = S.get().profile;
  notify(`${gone.name} supprimé.`, { label: 'Annuler', run: () => { S.update((s) => { E.putBonus(s.people[profile], gone); }); after?.(); } });
}

/** Ligne d’un exercice bonus : toucher pour modifier, corbeille pour supprimer. */
export function bonusRow(b, { onChange, edit, notify = toast, showDay = null }) {
  return h('li', { class: 'bonus-row', 'data-bonus': b.id },
    h('button', { type: 'button', class: 'bonus-open', onclick: () => { buzz(); edit(b); } },
      h('span', { class: 'grow' },
        showDay ? h('span', { class: 'small muted' }, showDay) : null,
        h('span', {}, h('strong', {}, b.name), ' ', h('span', { class: 'badge' }, 'Bonus')),
        h('span', { class: 'small' }, bonusLine(b))),
      h('span', { class: 'bonus-edit', html: icon('edit') }), h('span', { class: 'visually-hidden' }, 'Modifier')),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': `Supprimer : ${b.name}`, html: icon('trash'), onclick: () => remove(b.id, onChange, notify) }));
}

/**
 * Tiroir « Exercices bonus ».
 * @param {{ day?: string, id?: string, onClose?: (day: string) => void }} options
 */
export function bonusSheet({ day = E.dayKey(), id = null, onClose } = {}) {
  const editing = id ? (S.person().bonus.find((b) => b.id === id) ?? null) : null;
  let date = editing?.day ?? day;
  const logged = () => new Set(E.dayBonus(S.person(), date).map((b) => b.preset));
  // Ouvre sur le premier des trois pas encore noté ce jour-là.
  let preset = editing ? editing.preset : (BONUS.find((p) => !logged().has(p.id)) ?? BONUS[0]).id;
  let values = {}, name = editing && !editing.preset ? editing.name : '';

  // Les derniers chiffres de ce profil, sinon ceux proposés.
  const load = () => {
    const from = E.lastBonus(S.person(), E.bonusKey(preset, name)) ?? BONUS.find((p) => p.id === preset) ?? { sets: 3, reps: 12, weight: 10, mode: 'two' };
    values = { sets: from.sets, reps: from.reps, weight: from.weight, mode: from.mode };
  };
  if (editing) values = { sets: editing.sets, reps: editing.reps, weight: editing.weight, mode: editing.mode };
  else load();

  const sheet = openSheet(editing ? 'Modifier le bonus' : 'Exercices bonus', [], { onClose: () => onClose?.(date) });
  sheet.body.closest('dialog').classList.add('bonus-sheet');

  // ——— Jour ———
  const dateInput = h('input', { type: 'date', id: 'bonus-date', max: E.dayKey(), value: date });
  const quick = h('div', { class: 'chips' });
  const drawQuick = () => quick.replaceChildren(...[[E.dayKey(), 'Aujourd’hui'], [E.addDays(E.dayKey(), -1), 'Hier']].map(([key, text]) =>
    h('button', { type: 'button', class: 'chip', 'aria-pressed': String(date === key), onclick: () => { buzz(); setDate(key); } }, text)));
  const setDate = (key) => {
    date = /^\d{4}-\d{2}-\d{2}$/.test(key) && key <= E.dayKey() ? key : E.dayKey();
    dateInput.value = date; drawQuick(); drawList(); say('');
  };
  dateInput.addEventListener('change', () => setDate(dateInput.value));

  // ——— Choix de l’exercice ———
  const picker = h('div', { class: 'bonus-picker', role: 'group', 'aria-label': 'Exercice' });
  const nameInput = h('input', { type: 'text', id: 'bonus-name', maxlength: '40', autocomplete: 'off', value: name, 'aria-describedby': 'bonus-status' });
  const known = h('div', { class: 'chips' });
  const nameBox = h('div', { class: 'bonus-custom' }, h('label', { class: 'field', for: 'bonus-name' }, h('span', {}, 'Nom de l’exercice'), nameInput), known);
  nameInput.addEventListener('input', () => {
    name = nameInput.value; nameInput.removeAttribute('aria-invalid'); say('');
    if (!editing && E.lastBonus(S.person(), E.bonusKey(null, name))) { load(); drawFields(); }
  });
  // Démo 3D de l’exercice choisi, dans l’en-tête : le formulaire garde toute sa place.
  let demo3dBtn = null;
  const drawDemo = () => {
    demo3dBtn?.remove();
    const chosen = BONUS.find((p) => p.id === preset);
    demo3dBtn = chosen ? demo3d(chosen) : null;
    sheet.head.classList.toggle('d3-head', !!demo3dBtn);
    if (demo3dBtn) sheet.head.insertBefore(demo3dBtn, sheet.head.lastElementChild);
  };
  const drawPicker = () => {
    drawDemo();
    const choice = (value, art, text) => h('button', { type: 'button', 'data-preset': value ?? 'autre', 'aria-pressed': String(preset === value), onclick: () => {
      buzz(); preset = value; load(); drawPicker(); drawFields(); say('');
      picker.querySelector(`[data-preset="${value ?? 'autre'}"]`).focus({ preventScroll: true });
    } }, art, h('span', {}, text));
    picker.replaceChildren(...BONUS.map((p) => choice(p.id, thumb(p.art), p.name)), choice(null, h('span', { class: 'bonus-other', html: icon('dumbbell') }), '+ Autre exercice'));
    nameBox.hidden = preset !== null;
    const names = Object.values(S.person().bonusLast).filter((x) => x.name).map((x) => x.name).slice(-6).reverse();
    known.replaceChildren(...(editing ? [] : names.map((n) => h('button', { type: 'button', class: 'chip', onclick: () => { buzz(); name = n; nameInput.value = n; load(); drawFields(); say(''); } }, n))));
  };

  // ——— Séries, répétitions, poids ———
  const FIELDS = [
    { key: 'sets', label: 'Séries', less: 'Une série de moins', more: 'Une série de plus', min: 1, max: 20, mode: 'numeric' },
    { key: 'reps', label: 'Répétitions', less: 'Une répétition de moins', more: 'Une répétition de plus', min: 1, max: 100, mode: 'numeric' },
    { key: 'weight', label: 'Poids d’un haltère (lb)', less: 'Une livre de moins', more: 'Une livre de plus', min: 0, max: 200, mode: 'decimal' },
  ];
  const inputs = {};
  const rows = FIELDS.map((f) => {
    const input = inputs[f.key] = h('input', { type: 'number', inputmode: f.mode, id: 'bonus-' + f.key, min: String(f.min), max: String(f.max), step: f.key === 'weight' ? '0.5' : '1', 'aria-describedby': 'bonus-status' });
    input.addEventListener('input', () => { values[f.key] = input.value === '' ? NaN : Number(input.value); input.removeAttribute('aria-invalid'); say(''); drawTotal(); });
    input.addEventListener('focus', () => input.select());
    const step = (d) => () => {
      const now = Number.isFinite(values[f.key]) ? values[f.key] : f.min;
      values[f.key] = Math.min(f.max, Math.max(f.min, now + d)); input.value = String(values[f.key]);
      input.removeAttribute('aria-invalid'); buzz(); say(''); drawTotal();
    };
    return h('div', { class: 'bonus-field' }, h('label', { for: 'bonus-' + f.key }, f.label),
      h('div', { class: 'spin' },
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': f.less, html: icon('minus'), onclick: step(-1) }), input,
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': f.more, html: icon('plus'), onclick: step(1) })));
  });
  const modes = h('div', { class: 'segmented', role: 'group', 'aria-label': 'Combien d’haltères' });
  const drawModes = () => modes.replaceChildren(...[['one', '1 haltère', null], ['two', '2 haltères', '(par bras)']].map(([v, text, sub]) =>
    h('button', { type: 'button', 'data-mode': v, 'aria-pressed': String(values.mode === v), onclick: () => { buzz(); values.mode = v; drawModes(); drawTotal(); say(''); modes.querySelector(`[data-mode="${v}"]`).focus({ preventScroll: true }); } }, text, sub ? h('small', {}, sub) : null)));
  const total = h('output', { class: 'bonus-total', 'data-testid': 'bonus-total' });
  const valid = (f) => Number.isFinite(values[f.key]) && values[f.key] >= f.min && values[f.key] <= f.max && (f.key === 'weight' || Number.isInteger(values[f.key]));
  const drawTotal = () => {
    if (!FIELDS.every(valid)) { total.textContent = 'Total : à compléter'; return; }
    const { sets, reps, weight, mode } = values;
    total.textContent = `${sets} × ${reps} × ${lb(weight)}${mode === 'two' ? ' × 2' : ''} = ${lb(E.bonusVolume(values))}`;
  };
  function drawFields() {
    for (const f of FIELDS) { inputs[f.key].value = String(values[f.key]); inputs[f.key].removeAttribute('aria-invalid'); }
    drawModes(); drawTotal();
  }

  // ——— Enregistrer ———
  const status = h('div', { class: 'bonus-status', role: 'status', id: 'bonus-status' });
  function say(text, action, error = false) {
    status.classList.toggle('error', error);
    status.replaceChildren(...[text ? h('span', {}, text) : null, action ? h('button', { type: 'button', class: 'text-btn', onclick: () => { say(''); action.run(); } }, action.label) : null].filter(Boolean));
  }
  let busy = false;
  function save() {
    if (busy) return;
    const title = preset ? BONUS.find((p) => p.id === preset).name : name.trim();
    if (!title) { nameInput.setAttribute('aria-invalid', 'true'); nameInput.focus(); return say('Écris le nom de l’exercice.', null, true); }
    const bad = FIELDS.find((f) => !valid(f));
    if (bad) { inputs[bad.key].setAttribute('aria-invalid', 'true'); inputs[bad.key].focus(); return say(`${bad.label} : entre ${bad.min} et ${bad.max}${bad.key === 'weight' ? '' : ', sans virgule'}.`, null, true); }
    const entry = { id: editing?.id ?? 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), day: date, createdAt: editing?.createdAt ?? Date.now(), preset, name: title, ...values };
    S.update((s, me) => { E.putBonus(me, entry); E.rememberBonus(me, entry); });
    buzz();
    if (S.saveError) return say('Le téléphone refuse d’enregistrer. Exporte tes données.', null, true);
    if (editing) return sheet.close();
    busy = true; setTimeout(() => { busy = false; }, 450);
    // Passe au prochain des trois pas encore noté.
    const next = preset ? BONUS.find((p) => !logged().has(p.id)) : null;
    if (next) preset = next.id; else if (!preset) { name = ''; nameInput.value = ''; }
    load(); drawPicker(); drawFields(); drawList();
    say(`Ajouté : ${title}, ${lb(E.bonusVolume(entry))}.`);
  }

  // ——— Déjà noté ce jour-là ———
  const list = h('section', { class: 'bonus-done' });
  function drawList() {
    const entries = editing ? [] : E.dayBonus(S.person(), date);
    list.hidden = !entries.length;
    list.replaceChildren(...(entries.length ? [
      h('h3', {}, `Noté ${dayName(date)}`),
      h('ul', { class: 'bonus-list' }, entries.map((b) => bonusRow(b, {
        onChange: drawList,
        notify: say,
        edit: (entry) => { sheet.close(); setTimeout(() => bonusSheet({ id: entry.id, onClose }), 240); },
      })))] : []));
  }

  const erase = () => remove(editing.id, null, (text, action) => { sheet.close(); setTimeout(() => toast(text, { label: action.label, run: () => { action.run(); onClose?.(date); } }), 240); });
  const form = h('form', { class: 'bonus-form', novalidate: true },
    h('div', { class: 'bonus-what' },
      h('div', { class: 'bonus-day' }, h('label', { class: 'field', for: 'bonus-date' }, h('span', {}, 'Jour'), dateInput), quick),
      editing ? (preset ? h('p', { class: 'bonus-title' }, editing.name) : null) : picker, nameBox),
    h('div', { class: 'bonus-how' }, rows, modes),
    h('div', { class: 'bonus-foot' }, total, status,
      h('button', { type: 'submit', class: 'btn primary xl', html: icon(editing ? 'check' : 'plus') + `<span>${editing ? 'Enregistrer' : 'Ajouter'}</span>` }),
      editing ? h('button', { type: 'button', class: 'text-btn bonus-delete', html: icon('trash') + '<span>Supprimer</span>', onclick: erase }) : null));
  form.addEventListener('submit', (ev) => { ev.preventDefault(); save(); });
  sheet.body.append(form, list);
  drawQuick(); drawPicker(); drawFields(); drawList();
}
