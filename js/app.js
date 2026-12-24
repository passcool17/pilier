import { h } from './ui/dom.js';
import { icon } from './ui/icons.js';
import * as S from './core/state.js';
import * as router from './core/router.js';
import { applyTheme } from './views/settings.js';
import home from './views/home.js';
import { morning, session } from './views/player.js';
import guide from './views/guide.js';
import corps from './views/corps.js';
import rameur from './views/rameur.js';
import progres from './views/progres.js';

S.init();
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

const NAV = [['/', 'home', 'Accueil'], ['/matin', 'sunrise', 'Matin'], ['/seance', 'dumbbell', 'Séance'], ['/guide', 'body', 'Guide'], ['/progres', 'chart', 'Progrès']];
const nav = document.getElementById('nav');
nav.replaceChildren(...NAV.map(([p, i, label]) => h('a', { href: '#' + p, 'data-path': p, html: icon(i) + `<span>${label}</span>` })));
const TITLES = { '/': 'Pilier', '/matin': 'Matin', '/seance': 'Séance', '/guide': 'Guide', '/corps': 'Poids du corps', '/rameur': 'Rameur', '/progres': 'Progrès' };

router.register({ '/': home, '/matin': morning, '/seance': session, '/guide': guide, '/corps': corps, '/rameur': rameur, '/progres': progres, '/journal': progres });
router.start(document.getElementById('view'), (path) => {
  const playing = path === '/matin' || path === '/seance';
  document.body.classList.toggle('in-player', playing);
  nav.querySelectorAll('a').forEach((a) => (a.dataset.path === path ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  document.title = path === '/' ? 'Pilier' : `${TITLES[path] ?? 'Progrès'} · Pilier`;
});

// ——— Hors ligne et mises à jour ———
if ('serviceWorker' in navigator) {
  const banner = (worker) => {
    if (document.querySelector('.update')) return;
    document.body.append(h('div', { class: 'update', role: 'status' }, h('span', {}, 'Une nouvelle version est prête.'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => worker.postMessage('activate') }, 'Mettre à jour')));
  };
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading) { reloading = true; location.reload(); } });
  // Après le premier affichage : la mise en cache ne ralentit pas l’ouverture.
  const start = () => navigator.serviceWorker.register('sw.js').then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) banner(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) banner(w); });
    });
    navigator.serviceWorker.ready.then((r) => r.active?.postMessage('warm-audio'));
  }).catch(() => { /* sans service worker : l’app marche, mais pas hors ligne */ });
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
}
