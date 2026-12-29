// Tiroir de la démo 3D. Chargé seulement à l’ouverture ; tout est libéré à la fermeture.
import { h, buzz } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { openSheet } from '../ui/sheet.js';
import { DEMOS } from '../data/demos-3d.js';
import { get } from '../core/state.js';
import { PROFILES } from '../data/profiles.js';

const PLAYER = new URL('../../demo3d/player.js', import.meta.url).href;
const DATA = new URL('../../demo3d/data', import.meta.url).href;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Tous les fichiers d’un clip pour un modèle (pour les garder hors ligne). */
export async function clipFiles(id, sex) {
  const clip = DATA + '/clips/' + id + '-' + sex + '.bin';
  const res = await fetch(clip);
  if (!res.ok) throw new Error(res.status + ' ' + clip);
  const bytes = await res.arrayBuffer(), view = new DataView(bytes);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 8, view.getUint32(4, true) - 8)));
  const gear = [head.prop, head.stationary, ...(head.pieces ?? []).map((p) => p[0]), ...(head.rigid ?? [])].filter(Boolean);
  const pair = (dir, name) => [DATA + '/' + dir + '/' + name + '.json', DATA + '/' + dir + '/' + name + '.bin'];
  return [...pair('rigs', head.rig), ...gear.flatMap((g) => pair('equipment', g)), DATA + '/skins/' + sex + '.jpg'];
}

function webglReady() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}

export function openDemo(key, title, opener) {
  const entry = DEMOS.exercises[key];
  const profile = get().profile, sex = DEMOS.model[profile] ?? 'male';
  let player = null, closed = false, current = 0, muscle = 0, turn = 0;
  const loadedSex = sex;

  const canvas = h('canvas', { class: 'd3-canvas', role: 'img', 'aria-label': 'Démo 3D : ' + title });
  const state = h('div', { class: 'd3-state', role: 'status' }, 'Chargement de la démo 3D…');
  const stage = h('div', { class: 'd3-stage' }, canvas, state);
  const playBtn = h('button', { type: 'button', class: 'btn d3-play', disabled: true });
  const viewBtn = h('button', { type: 'button', class: 'btn', disabled: true, html: icon('repeat') + '<span>Recentrer</span>' });
  const speedBtn = h('button', { type: 'button', class: 'btn', disabled: true, 'aria-pressed': 'false' }, 'Au ralenti');
  const parts = entry.parts.length > 1 ? h('div', { class: 'chips', role: 'group', 'aria-label': 'Mouvement montré' }) : null;
  const muscles = h('div', { class: 'chips d3-muscles', role: 'group', 'aria-label': 'Muscles qui travaillent' });
  const keep = h('button', { type: 'button', class: 'text-btn d3-keep', html: icon('download') + '<span>Garder les démos hors ligne</span>' });
  const kept = h('p', { class: 'small muted', role: 'status' });

  const side = h('div', { class: 'd3-side' },
    parts,
    h('div', { class: 'd3-controls' }, playBtn, speedBtn, viewBtn),
    entry.note ? h('p', { class: 'banner d3-note', role: 'note' }, entry.note) : null,
    h('p', { class: 'small muted' }, 'Glisse sur le modèle pour le tourner. Modèle ' + (profile === 'fille' ? 'femme' : 'homme') + ', selon le profil ' + PROFILES[profile].label + '.'),
    h('section', {}, h('h3', {}, 'Muscles qui travaillent'), muscles,
      h('p', { class: 'small muted' }, 'En orangé sur le modèle. Touche un muscle pour le voir seul.')),
    'serviceWorker' in navigator && navigator.serviceWorker.controller ? h('div', {}, keep, kept) : null);
  const layout = h('div', { class: 'd3', 'data-sex': loadedSex, 'data-demo': key }, stage, side);

  const cleanup = () => {
    if (closed) return;
    closed = true;
    removeEventListener('hashchange', onRoute);
    player?.dispose();
    player = null;
  };
  const sheet = openSheet(title, layout, { onClosing: cleanup, onClose: () => opener?.isConnected && opener.focus({ preventScroll: true }) });
  const onRoute = () => sheet.close();
  addEventListener('hashchange', onRoute);
  sheet.dlg.classList.add('d3-sheet');
  sheet.dlg.demo3d = { stats: () => player?.stats() ?? null, get player() { return player; }, sex };
  sheet.dlg.setAttribute('aria-label', 'Démo 3D : ' + title);

  function say(text, retry) {
    state.hidden = !text;
    state.replaceChildren(...(text ? [h('span', {}, text), retry ? h('button', { type: 'button', class: 'btn', onclick: retry }, 'Réessayer') : null].filter(Boolean) : []));
  }
  function drawPlay() {
    const on = !!player?.playing;
    playBtn.innerHTML = icon(on ? 'pause' : 'play') + '<span>' + (on ? 'Pause' : 'Lecture') + '</span>';
  }
  function drawParts() {
    parts?.replaceChildren(...entry.parts.map((p, i) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(i === current), onclick: () => { if (i === current) return; buzz(); current = i; drawParts(); parts.children[i].focus({ preventScroll: true }); show(); } }, p.label)));
  }
  function drawMuscles() {
    const list = DEMOS.clips[entry.parts[current].clip]?.muscles ?? [];
    muscles.replaceChildren(...list.map(([name, share], i) => h('button', { type: 'button', class: 'chip d3-muscle', 'aria-pressed': String(muscle === i + 1), onclick: () => {
      buzz(); muscle = muscle === i + 1 ? 0 : i + 1; player?.select(muscle); drawMuscles(); muscles.children[i].focus({ preventScroll: true });
    } }, h('i', { 'aria-hidden': 'true', style: '--share:' + share }), name)));
  }
  playBtn.addEventListener('click', () => { buzz(); if (player.playing) player.pause(); else player.play(); drawPlay(); });
  viewBtn.addEventListener('click', () => { buzz(); player.recentre(); });
  speedBtn.addEventListener('click', () => { buzz(); const slow = speedBtn.getAttribute('aria-pressed') !== 'true'; speedBtn.setAttribute('aria-pressed', String(slow)); player.speed = slow ? 0.5 : 1; });
  canvas.addEventListener('webglcontextlost', () => { if (!closed) say('L’affichage 3D s’est arrêté. Ferme puis rouvre la démo.'); });

  async function show() {
    const mine = ++turn, part = entry.parts[current];
    muscle = 0; drawMuscles();
    canvas.setAttribute('aria-label', 'Démo 3D : ' + (part.label ? title + ', ' + part.label : title) + '.');
    layout.dataset.state = 'loading';
    say('Chargement de la démo 3D…');
    try {
      const ok = await player.load(part.clip, loadedSex, DEMOS.clips[part.clip].muscles.map(([, share]) => Math.min(1, 0.3 + 0.7 * share)));
      if (closed || mine !== turn || !ok) return;
      if (!player.playing) player.seek(Math.round(player.frames / 2));
      layout.dataset.state = 'ready'; layout.dataset.clip = part.clip;
      say('');
      for (const b of [playBtn, speedBtn, viewBtn]) b.disabled = false;
      drawPlay();
    } catch {
      if (closed || mine !== turn) return;
      layout.dataset.state = 'error';
      say(navigator.onLine ? 'Cette démo n’a pas chargé.' : 'Hors ligne : cette démo n’est pas encore gardée sur le téléphone.', () => show());
    }
  }
  keep.addEventListener('click', async () => {
    keep.disabled = true;
    const ids = Object.keys(DEMOS.clips);
    try {
      const seen = new Set();
      for (const [i, id] of ids.entries()) {
        kept.textContent = 'Téléchargement : ' + (i + 1) + ' sur ' + ids.length + '…';
        for (const url of await clipFiles(id, loadedSex)) {
          if (seen.has(url)) continue;
          seen.add(url);
          const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); await r.arrayBuffer();
        }
      }
      kept.textContent = 'Les ' + ids.length + ' démos de ce profil sont prêtes hors ligne.';
    } catch { kept.textContent = 'Téléchargement interrompu. Réessaie avec Internet.'; }
    keep.disabled = false;
  });

  async function start() {
    if (!webglReady()) { layout.dataset.state = 'unavailable'; say('La 3D n’est pas disponible dans ce navigateur. Le dessin montre le mouvement.'); side.hidden = true; return; }
    try {
      const { ExercisePlayer } = await import(PLAYER);
      if (closed) return;
      player = new ExercisePlayer(canvas, { data: DATA, accent: '#e2582a', background: null, onMuscle: (m) => { muscle = m; player.select(muscle); drawMuscles(); } });
      if (calm()) player.pause();
      drawPlay();
      await show();
    } catch {
      if (closed) return;
      layout.dataset.state = 'error';
      say('La démo 3D n’a pas pu démarrer. Ferme puis rouvre la démo.');
    }
  }
  drawPlay(); drawParts(); drawMuscles();
  start();
  return sheet;
}
