// Bouton « Démo 3D ». Le lecteur 3D n’est chargé qu’au toucher.
import { h, buzz } from './dom.js';
import { icon } from './icons.js';
import { DEMOS, demoKey } from '../data/demos-3d.js';

export function demoButton(m, { cls = '', onError = () => {} } = {}) {
  const key = demoKey(m), entry = key && DEMOS.exercises[key];
  if (!entry) return null;
  if (!entry.parts.length) return h('span', { class: 'demo-none ' + cls, 'data-testid': 'demo3d-none', 'data-demo': key }, 'Pas de démo 3D');
  const btn = h('button', { type: 'button', class: 'demo-btn ' + cls, 'data-testid': 'demo3d', 'data-demo': key, 'aria-haspopup': 'dialog', 'aria-label': 'Démo 3D : ' + m.name, html: icon('cube') + '<span>Démo 3D</span>' });
  btn.addEventListener('click', async () => {
    if (btn.dataset.busy) return;
    buzz(); btn.dataset.busy = '1'; btn.setAttribute('aria-busy', 'true');
    try {
      const { openDemo } = await import('../demo3d/viewer.js');
      openDemo(key, m.name, btn);
    } catch {
      onError('La démo 3D n’a pas pu s’ouvrir. Réessaie avec Internet.');
    } finally { delete btn.dataset.busy; btn.removeAttribute('aria-busy'); }
  });
  return btn;
}
