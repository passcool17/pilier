// Pilier hors ligne. Une version = un cache ; la nouvelle attend le bouton « Mettre à jour ».
// v2.3.0 : démos 3D. Les fichiers 3D ne sont gardés qu’une fois ouverts (cache à part).
const CACHE = 'pilier-v2.3.0';
const AUDIO_CACHE = 'pilier-v2.3.0-audio';
const DEMO_CACHE = 'pilier-v2.3.0-demo3d';
const SHELL = [
 "./",
 "index.html",
 "manifest.webmanifest",
 "favicon.svg",
 "css/base.css",
 "css/components.css",
 "css/player.css",
 "css/demo3d.css",
 "css/silhouette.css",
 "css/tokens.css",
 "exercises/svg/LICENSE.md",
 "exercises/svg/arm-circles-1.svg",
 "exercises/svg/arm-circles-2.svg",
 "exercises/svg/arm-circles-3.svg",
 "exercises/svg/biceps-curl-1.svg",
 "exercises/svg/biceps-curl-2.svg",
 "exercises/svg/biceps-curl-3.svg",
 "exercises/svg/bird-dog-1.svg",
 "exercises/svg/bird-dog-2.svg",
 "exercises/svg/bird-dog-3.svg",
 "exercises/svg/bodyweight-squat-1.svg",
 "exercises/svg/bodyweight-squat-2.svg",
 "exercises/svg/bodyweight-squat-3.svg",
 "exercises/svg/cat-cow-1.svg",
 "exercises/svg/cat-cow-2.svg",
 "exercises/svg/cat-cow-3.svg",
 "exercises/svg/chin-up-1.svg",
 "exercises/svg/chin-up-2.svg",
 "exercises/svg/chin-up-3.svg",
 "exercises/svg/cross-body-1.svg",
 "exercises/svg/cross-body-3.svg",
 "exercises/svg/doorway-chest-1.svg",
 "exercises/svg/doorway-chest-2.svg",
 "exercises/svg/doorway-chest-3.svg",
 "exercises/svg/dumbbell-bridge-1.svg",
 "exercises/svg/dumbbell-bridge-2.svg",
 "exercises/svg/dumbbell-bridge-3.svg",
 "exercises/svg/figure-four-1.svg",
 "exercises/svg/figure-four-2.svg",
 "exercises/svg/figure-four-3.svg",
 "exercises/svg/floor-press-1.svg",
 "exercises/svg/floor-press-2.svg",
 "exercises/svg/floor-press-3.svg",
 "exercises/svg/glute-bridge-1.svg",
 "exercises/svg/glute-bridge-2.svg",
 "exercises/svg/glute-bridge-3.svg",
 "exercises/svg/goblet-squat-1.svg",
 "exercises/svg/goblet-squat-2.svg",
 "exercises/svg/goblet-squat-3.svg",
 "exercises/svg/half-kneeling-1.svg",
 "exercises/svg/half-kneeling-2.svg",
 "exercises/svg/half-kneeling-3.svg",
 "exercises/svg/ham-step-1.svg",
 "exercises/svg/ham-step-2.svg",
 "exercises/svg/ham-step-3.svg",
 "exercises/svg/lateral-raise-2.svg",
 "exercises/svg/lateral-raise-3.svg",
 "exercises/svg/hinge-1.svg",
 "exercises/svg/hinge-2.svg",
 "exercises/svg/hinge-3.svg",
 "exercises/svg/hip-circles-1.svg",
 "exercises/svg/hip-circles-2.svg",
 "exercises/svg/hip-circles-3.svg",
 "exercises/svg/march-1.svg",
 "exercises/svg/march-3.svg",
 "exercises/svg/one-arm-row-1.svg",
 "exercises/svg/one-arm-row-2.svg",
 "exercises/svg/one-arm-row-3.svg",
 "exercises/svg/overhead-triceps-1.svg",
 "exercises/svg/plank-1.svg",
 "exercises/svg/push-up-1.svg",
 "exercises/svg/push-up-2.svg",
 "exercises/svg/push-up-3.svg",
 "exercises/svg/quad-stretch-1.svg",
 "exercises/svg/quad-stretch-2.svg",
 "exercises/svg/reverse-lunge-1.svg",
 "exercises/svg/reverse-lunge-2.svg",
 "exercises/svg/reverse-lunge-3.svg",
 "exercises/svg/rise-1.svg",
 "exercises/svg/rise-2.svg",
 "exercises/svg/rise-3.svg",
 "exercises/svg/romanian-deadlift-1.svg",
 "exercises/svg/romanian-deadlift-2.svg",
 "exercises/svg/romanian-deadlift-3.svg",
 "exercises/svg/rowing-1.svg",
 "exercises/svg/rowing-2.svg",
 "exercises/svg/rowing-3.svg",
 "exercises/svg/seated-prayer-1.svg",
 "exercises/svg/seated-press-1.svg",
 "exercises/svg/seated-press-2.svg",
 "exercises/svg/seated-press-3.svg",
 "exercises/svg/shower-foot-1.svg",
 "exercises/svg/shower-foot-2.svg",
 "exercises/svg/shower-foot-3.svg",
 "exercises/svg/triceps-extension-1.svg",
 "exercises/svg/triceps-extension-2.svg",
 "exercises/svg/triceps-extension-3.svg",
 "exercises/svg/upper-back-1.svg",
 "exercises/svg/upper-back-2.svg",
 "exercises/svg/upper-back-3.svg",
 "exercises/svg/walk-1.svg",
 "exercises/svg/walk-3.svg",
 "exercises/svg/wall-push-up-1.svg",
 "exercises/svg/wall-push-up-2.svg",
 "exercises/svg/wall-push-up-3.svg",
 "fonts/figtree-latin-ext.woff2",
 "fonts/figtree-latin.woff2",
 "fonts/fraunces-italic-latin.woff2",
 "fonts/fraunces-latin-ext.woff2",
 "fonts/fraunces-latin.woff2",
 "icons/icon-180.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "js/app.js",
 "js/core/engine.js",
 "js/core/router.js",
 "js/core/state.js",
 "js/core/timer.js",
 "js/core/voice.js",
 "js/data/exercises.js",
 "js/data/demos-3d.js",
 "js/demo3d/viewer.js",
 "js/data/plans.js",
 "js/data/profiles.js",
 "js/ui/common.js",
 "js/ui/confirm.js",
 "js/ui/demo3d.js",
 "js/ui/dom.js",
 "js/ui/icons.js",
 "js/ui/sheet.js",
 "js/ui/silhouette.js",
 "js/views/bonus.js",
 "js/views/corps.js",
 "js/views/guide.js",
 "js/views/home.js",
 "js/views/player.js",
 "js/views/progres.js",
 "js/views/rameur.js",
 "js/views/settings.js",
 "matin/",
 "seance/",
 "guide/",
 "corps/",
 "rameur/",
 "journal/",
 "progres/"
];
const AUDIO = ["audio/c-bridge.mp3","audio/c-floor.mp3","audio/c-goblet.mp3","audio/c-lunge.mp3","audio/c-plank.mp3","audio/c-press.mp3","audio/c-rdl.mp3","audio/c-row.mp3","audio/compris.mp3","audio/etirements.mp3","audio/hello.mp3","audio/hold-done.mp3","audio/home-done.mp3","audio/home-free.mp3","audio/home-go.mp3","audio/home-hurt.mp3","audio/home-matin.mp3","audio/home-open.mp3","audio/home-stiff.mp3","audio/intro.mp3","audio/kg-10.mp3","audio/kg-15.mp3","audio/kg-20.mp3","audio/kg-25.mp3","audio/m-bird.mp3","audio/m-bridge.mp3","audio/m-catcow.mp3","audio/m-knight.mp3","audio/m-rise.mp3","audio/m-shower.mp3","audio/m-walk.mp3","audio/n-bridge.mp3","audio/n-floor.mp3","audio/n-goblet.mp3","audio/n-lunge.mp3","audio/n-plank.mp3","audio/n-press.mp3","audio/n-rdl.mp3","audio/n-row.mp3","audio/pas-encore.mp3","audio/r-10-15.mp3","audio/r-10.mp3","audio/r-20.mp3","audio/r-8-12.mp3","audio/r-8.mp3","audio/rest.mp3","audio/rien.mp3","audio/saute.mp3","audio/serie-1.mp3","audio/serie-2.mp3","audio/serie-3.mp3","audio/ten.mp3","audio/w-bridge.mp3","audio/w-cooldown.mp3","audio/w-floor.mp3","audio/w-goblet.mp3","audio/w-home.mp3","audio/w-intro.mp3","audio/w-lunge.mp3","audio/w-morning.mp3","audio/w-plank.mp3","audio/w-press.mp3","audio/w-rdl.mp3","audio/w-row.mp3","audio/w-warmup.mp3","audio/warmup-mal.mp3","audio/warmup-normal.mp3","audio/warmup-raide.mp3"];
// Anciens caches de cette app (v1) : « pilier-v1.0.0 », « pilier-v1 » à « pilier-v5 ». Jamais « pilier-v100 » (archive).
const isV1 = (k) => /^pilier-v([1-5]$|1\.)/.test(k);
const isMine = (k) => isV1(k) || /^pilier-v2\./.test(k);

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })));
    // Depuis la v1, on remplace tout de suite : l’ancienne app ne sait pas demander la mise à jour.
    if ((await caches.keys()).some(isV1)) await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => isMine(k) && k !== CACHE && k !== AUDIO_CACHE && k !== DEMO_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => {
  if (e.data === 'activate') self.skipWaiting();
  if (e.data === 'warm-audio') e.waitUntil(warm());
});
async function warm() {
  const cache = await caches.open(AUDIO_CACHE);
  for (const u of AUDIO) {
    if (await cache.match(u)) continue;
    try { await cache.add(u); } catch { return; }
  }
}
// Les lecteurs audio demandent des morceaux (Range) : on découpe le fichier gardé en entier.
async function ranged(request, response) {
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.get('range') || '');
  if (!range) return response;
  const data = await response.arrayBuffer();
  const start = Number(range[1]);
  const end = range[2] ? Math.min(Number(range[2]), data.byteLength - 1) : data.byteLength - 1;
  return new Response(data.slice(start, end + 1), { status: 206, headers: { 'Content-Type': response.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${data.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith((async () => {
    if (url.pathname.includes('/audio/')) {
      const cache = await caches.open(AUDIO_CACHE);
      let hit = await cache.match(url.pathname);
      if (!hit) {
        const full = await fetch(url.pathname);
        if (full.status !== 200) return full;
        await cache.put(url.pathname, full.clone());
        hit = full;
      }
      return ranged(request, hit);
    }
    if (url.pathname.includes('/demo3d/')) {
      const demos = await caches.open(DEMO_CACHE);
      const kept = await demos.match(url.pathname);
      if (kept) return kept;
      const full = await fetch(url.pathname);
      if (full.status === 200) await demos.put(url.pathname, full.clone()).catch(() => {});
      return full;
    }
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(request); }
    catch (error) {
      // Adresse sans « / » final (ex. /pilier/progres) : comme en ligne, on ajoute la barre oblique.
      if (request.mode === 'navigate' && await cache.match(url.pathname + '/')) return Response.redirect(url.pathname + '/');
      if (request.mode === 'navigate') { const home = await cache.match('./'); if (home) return home; }
      throw error;
    }
  })());
});
