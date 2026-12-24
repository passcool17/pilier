// Silhouette face et dos, dessinée comme un mannequin de bois (comme les illustrations).
import { ZONES } from '../data/exercises.js';

const SHAPE = {
  homme: { sh: 34, waist: 20, hip: 23, head: 17, hair: false },
  fille: { sh: 27, waist: 16, hip: 27, head: 16, hair: true },
};
const cap = (x1, y1, x2, y2, w) => `<line class="seg" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"/>`;
const joint = (x, y, r = 4) => `<circle class="joint" cx="${x}" cy="${y}" r="${r}"/>`;

function figure(profile, view) {
  const s = SHAPE[profile] ?? SHAPE.homme, c = 80;
  const L = (d) => c - d, R = (d) => c + d;
  const poly = (pts) => `<path class="seg fill" d="M${pts.map((p) => p.join(' ')).join(' L')} Z"/>`;
  const arms = [-1, 1].map((k) => {
    const x = (d) => c + k * d;
    return cap(x(s.sh + 6), 72, x(s.sh + 13), 122, 14) + cap(x(s.sh + 14), 136, x(s.sh + 19), 182, 11) + `<ellipse class="seg fill" cx="${x(s.sh + 20)}" cy="196" rx="5" ry="8"/>`;
  }).join('');
  const thighs = [-1, 1].map((k) => cap(c + k * (s.hip - 11), 186, c + k * 13, 252, profile === 'fille' ? 20 : 19)).join('');
  const shins = [-1, 1].map((k) => cap(c + k * 13, 272, c + k * 13, 330, 14) + `<ellipse class="seg fill" cx="${c + k * 14}" cy="345" rx="8" ry="5"/>`).join('');
  const chest = poly([[L(s.sh), 60], [R(s.sh), 60], [R(s.waist + 3), 108], [L(s.waist + 3), 108]]);
  const belly = poly([[L(s.waist + 2), 112], [R(s.waist + 2), 112], [R(s.waist), 140], [R(s.hip - 4), 158], [L(s.hip - 4), 158], [L(s.waist), 140]]);
  const pelvis = poly([[L(s.hip - 3), 162], [R(s.hip - 3), 162], [R(s.hip), 178], [R(5), 188], [L(5), 188], [L(s.hip), 178]]);
  const glutes = [-1, 1].map((k) => `<ellipse class="seg fill" cx="${c + k * (s.hip / 2)}" cy="177" rx="${s.hip / 2 - 1}" ry="14"/>`).join('');
  const lower = poly([[L(s.waist + 2), 118], [R(s.waist + 2), 118], [R(s.hip - 3), 158], [L(s.hip - 3), 158]]);
  const upper = poly([[L(8), 54], [R(8), 54], [R(s.sh), 66], [R(s.waist + 3), 114], [L(s.waist + 3), 114], [L(s.sh), 66]]);
  const groups = view === 'front'
    ? { 'poitrine-bras': chest + arms, tronc: belly, jambes: pelvis + thighs + shins }
    : { 'haut-dos': upper, 'poitrine-bras': arms, lombaires: lower, jambes: glutes + thighs + shins };
  const hair = s.hair ? `<path class="hair" d="M${c - 17} 26 q17 -26 34 0 q6 16 -1 34 l-6 -4 q4 -14 -1 -22 q-12 4 -22 -4 q-6 10 -3 26 l-6 4 q-6 -18 5 -34z"/>` : '';
  const head = `<ellipse class="wood" cx="${c}" cy="28" rx="${s.head - 3}" ry="${s.head}"/><rect class="wood" x="${c - 5}" y="43" width="10" height="12" rx="4"/>`;
  const joints = [[L(s.sh + 2), 66], [R(s.sh + 2), 66], [L(s.sh + 13.5), 129], [R(s.sh + 13.5), 129], [c - 13, 262], [c + 13, 262]].map(([x, y]) => joint(x, y)).join('');
  // Surface de toucher invisible : au moins 48 px de côté, sans chevauchement entre zones.
  const y = view === 'front' ? { tronc: [108, 64], jambes: [172, 184] } : { 'haut-dos': [44, 64], lombaires: [108, 64], jambes: [172, 184] };
  const hit = (z) => y[z] ? '<rect class="hit" x="48" y="' + y[z][0] + '" width="64" height="' + y[z][1] + '"/>' : '';
  const zones = Object.entries(groups).map(([z, body]) => `<g class="zone" data-zone="${z}" role="button" tabindex="0" aria-label="${ZONES[z]}, vue de ${view === 'front' ? 'face' : 'dos'}">${hit(z)}${body}</g>`).join('');
  return `<svg viewBox="0 0 160 356" class="figure">${head}${zones}${joints}${hair}<path class="shield" d="${view === 'back' ? `M${L(s.waist + 8)} 116 H${R(s.waist + 8)} L${R(s.hip + 3)} 162 H${L(s.hip + 3)} Z` : 'M0 0'}"/></svg>`;
}

/** Retourne l’élément. onZone(zone) est appelé au toucher ou au clavier. */
export function silhouette({ profile, worked = [], protect = false, onZone }) {
  const box = document.createElement('div');
  box.className = 'silhouette' + (protect ? ' protect' : '');
  box.innerHTML = ['front', 'back'].map((v) => `<figure>${figure(profile, v)}<figcaption>${v === 'front' ? 'Face' : 'Dos'}</figcaption></figure>`).join('');
  box.querySelectorAll('.zone').forEach((g) => {
    if (worked.includes(g.dataset.zone)) g.classList.add('worked');
    const open = () => onZone?.(g.dataset.zone);
    g.addEventListener('click', open);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
  return box;
}
