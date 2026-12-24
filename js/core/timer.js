// Minuteur fiable : on compare à Date.now(), même si l’écran dort ou l’onglet ralentit.
export const remaining = (endAt, now = Date.now()) => Math.max(0, Math.ceil((endAt - now) / 1000));
export const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function countdown({ seconds, endAt, onTick, onDone }) {
  let end = endAt ?? Date.now() + seconds * 1000, total = seconds, pausedLeft = null, last = null, id = null, finished = false;
  const tick = () => {
    const left = pausedLeft !== null ? Math.ceil(pausedLeft / 1000) : remaining(end);
    if (left !== last) { last = left; onTick?.(left, total); }
    if (left <= 0 && pausedLeft === null && !finished) { finished = true; stop(); onDone?.(); }
  };
  const start = () => { id = setInterval(tick, 200); tick(); };
  const stop = () => { clearInterval(id); id = null; };
  start();
  return {
    stop,
    pause() { if (pausedLeft === null) { pausedLeft = Math.max(0, end - Date.now()); } },
    resume() { if (pausedLeft !== null) { end = Date.now() + pausedLeft; pausedLeft = null; tick(); } },
    add(s) { if (pausedLeft !== null) pausedLeft += s * 1000; else end += s * 1000; total += s; last = null; tick(); },
    get paused() { return pausedLeft !== null; },
    get endAt() { return end; },
  };
}

let ctx = null;
/** À appeler dans un geste du doigt pour permettre le son. */
export function unlockAudio() {
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); } catch { ctx = null; }
}
export function beep(freq = 660, ms = 140) {
  if (!ctx || ctx.state !== 'running') return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.frequency.value = freq; o.type = 'sine';
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
}

// Garde l’écran allumé pendant une séance.
let lock = null, wanted = false;
async function acquire() {
  if (!wanted || lock || document.visibilityState !== 'visible') return;
  try { lock = await navigator.wakeLock?.request('screen') ?? null; lock?.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
}
export function keepAwake(on) {
  wanted = on;
  if (on) acquire(); else { lock?.release().catch(() => {}); lock = null; }
}
globalThis.document?.addEventListener('visibilitychange', acquire);
