// Tiroir du bas : <dialog> natif (le reste devient inactif), fermé par glissement, Échap, fond ou bouton.
import { h, buzz } from './dom.js';
import { icon } from './icons.js';

export function openSheet(title, content, { onClose, onClosing } = {}) {
  const opener = document.activeElement;
  const body = h('div', { class: 'sheet-body' }, content);
  const head = h('header', { class: 'sheet-head' },
    h('span', { class: 'grabber', 'aria-hidden': 'true' }),
    h('h2', {}, title),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fermer', html: icon('x'), onclick: () => close() }));
  const panel = h('div', { class: 'sheet-panel' }, head, body);
  const dlg = h('dialog', { class: 'sheet', 'aria-label': title }, panel);
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    onClosing?.();
    const done = () => { dlg.close(); dlg.remove(); opener?.focus?.({ preventScroll: true }); onClose?.(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    dlg.classList.add('leaving');
    setTimeout(done, 200);
  }
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  let start = null, dy = 0, t0 = 0;
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    start = e.clientY; dy = 0; t0 = performance.now(); head.setPointerCapture(e.pointerId); panel.classList.add('dragging');
  });
  head.addEventListener('pointermove', (e) => { if (start === null) return; dy = Math.max(0, e.clientY - start); panel.style.translate = `0 ${dy}px`; });
  const release = () => {
    if (start === null) return;
    start = null; panel.classList.remove('dragging');
    if (dy > 110 || (dy > 40 && dy / (performance.now() - t0) > 0.6)) { buzz(); close(); }
    else { panel.classList.add('spring'); panel.style.translate = '0 0'; setTimeout(() => panel.classList.remove('spring'), 450); }
  };
  head.addEventListener('pointerup', release);
  head.addEventListener('pointercancel', release);
  document.body.append(dlg);
  dlg.showModal();
  return { close, body, dlg, head };
}
