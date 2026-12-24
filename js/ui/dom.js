// Petit fabricant d’éléments, sans innerHTML pour les textes.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v; // réservé aux icônes et dessins internes
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
export const buzz = () => navigator.vibrate?.(10);
export const fmtDay = (key, opts = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'UTC', ...opts }).format(new Date(key + 'T12:00:00Z'));
