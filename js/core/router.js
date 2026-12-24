// Navigation par adresse (#/…) : fonctionne sous /pilier/ sans serveur.
const routes = {};
let current = null, outlet = null, after = null;
export function register(map) { Object.assign(routes, map); }
export const path = () => location.hash.replace(/^#/, '').split('?')[0] || '/';
export function go(to) { if (path() === to) render(); else location.hash = to; }
export function render() {
  const p = path();
  const view = routes[p] ?? routes['/'];
  const swap = () => {
    current?.();
    document.querySelector('.toast')?.remove();
    outlet.replaceChildren();
    current = view(outlet) ?? null;
    after?.(routes[p] ? p : '/');
  };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches && outlet.childElementCount && document.visibilityState === 'visible') {
    document.startViewTransition(swap).ready.catch(() => {});
  } else swap();
}
export function start(el, onRoute) {
  outlet = el; after = onRoute;
  addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
  render();
}
