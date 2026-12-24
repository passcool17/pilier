// Coach vocal : les voix enregistrées (audio/*.mp3) jouées l’une après l’autre, jamais superposées.
// Si une voix manque ou ne peut pas jouer : la voix fr-CA du téléphone lit le texte.
let el = null, token = 0, busy = false, lastRequest = null;
const audio = () => (el ??= Object.assign(new Audio(), { preload: 'auto' }));

export function stop() {
  token++; busy = false;
  if (el) { el.onended = el.onerror = null; el.pause(); }
  globalThis.speechSynthesis?.cancel();
}
function say(text, t, done) {
  const synth = globalThis.speechSynthesis;
  if (!synth || !text) return done();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-CA';
  u.voice = synth.getVoices().find((v) => v.lang?.replace('_', '-') === 'fr-CA') ?? null;
  u.onend = u.onerror = () => t === token && done();
  synth.speak(u);
}
/** Coupe ce qui joue, puis joue les clips dans l’ordre. */
export function play(clips = [], fallback = '') {
  stop();
  const t = token, list = clips.filter(Boolean);
  lastRequest = [list, fallback];
  busy = true;
  const finish = () => { if (t === token) { busy = false; idle(); } };
  if (!list.length) return say(fallback, t, finish);
  let i = 0;
  const next = () => {
    if (t !== token) return;
    if (i >= list.length) return finish();
    const a = audio();
    const fail = () => { a.onended = a.onerror = null; if (t === token) say(fallback, t, finish); };
    a.onended = next;
    a.onerror = fail;
    a.src = `audio/${list[i++]}.mp3`;
    a.play().catch((e) => { if (e?.name !== 'AbortError') fail(); });
  };
  next();
}
export const repeat = () => lastRequest && play(...lastRequest);

// ——— Commandes mains libres (si le navigateur sait reconnaître la voix) ———
const Recognition = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const canListen = () => !!Recognition();
let rec = null, onCommand = null, onStatus = null;
export function parse(said) {
  const t = said.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/['’]/g, ' ');
  if (/silence|tais|coupe la voix|ferme la voix/.test(t)) return 'off';
  if (/repete|redis|comment|c est quoi/.test(t)) return 'repeat';
  if (/pourquoi/.test(t)) return 'why';
  if (/saute|passe celui|passe ce mouvement/.test(t)) return 'skip';
  if (/\b(suivant|termine|terminee|c est fait|c est bon|valide|j y vais|repos fini|c est reparti)\b/.test(t)) return 'next';
  return null;
}
function idle() { if (onCommand) setTimeout(startRec, 350); }
function startRec() {
  if (!onCommand || busy || rec) return;
  const R = Recognition();
  if (!R) return;
  const r = new R();
  r.lang = 'fr-CA'; r.interimResults = false; r.continuous = false;
  r.onresult = (e) => { const said = e.results?.[0]?.[0]?.transcript ?? ''; if (said && !busy) onCommand?.(parse(said), said); };
  r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { onStatus?.('blocked'); onCommand = null; } };
  r.onend = () => { if (rec === r) rec = null; if (onCommand && !busy) setTimeout(startRec, 300); };
  try { r.start(); rec = r; } catch { setTimeout(startRec, 800); }
}
export function listen(handler, status) {
  onCommand = handler; onStatus = status; startRec();
}
export function unlisten() {
  onCommand = null;
  const r = rec; rec = null;
  try { r?.abort(); } catch { /* déjà arrêté */ }
}
