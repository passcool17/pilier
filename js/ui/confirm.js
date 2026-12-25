// Demande de confirmation : <dialog> natif, « Annuler » reçoit le focus, Échap et le fond annulent.
import { h, buzz } from './dom.js';

export function confirmDialog({ title, lines, confirm }) {
  return new Promise((resolve) => {
    const done = (value) => { buzz(); dlg.close(); dlg.remove(); resolve(value); };
    const cancel = h('button', { type: 'button', class: 'btn xl', onclick: () => done(false) }, 'Annuler');
    const dlg = h('dialog', { class: 'confirm', role: 'alertdialog', 'aria-labelledby': 'confirm-title' },
      h('div', { class: 'confirm-box' }, h('h2', { id: 'confirm-title' }, title), lines.map((t) => h('p', {}, t)),
        h('button', { type: 'button', class: 'btn danger xl', 'data-testid': 'confirm-yes', onclick: () => done(true) }, confirm), cancel));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(false); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) done(false); });
    document.body.append(dlg);
    dlg.showModal();
    cancel.focus();
  });
}
