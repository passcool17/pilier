// Lecteur guidé : une carte à la fois (matin ou séance), minuteurs, voix et commandes mains libres.
import { h, buzz } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { openSheet } from '../ui/sheet.js';
import { pose, details, feelPicker, moveRow, profileToggle, todayFeel, toast, rules, volumeDetail } from '../ui/common.js';
import * as S from '../core/state.js';
import * as E from '../core/engine.js';
import { countdown, clock, beep, unlockAudio, keepAwake } from '../core/timer.js';
import * as V from '../core/voice.js';
import { LIFTS, MORNING, SHOWER, AFTER } from '../data/exercises.js';
import { bonusSheet, bonusRow } from './bonus.js';
import { FEELS } from '../data/plans.js';
import { WEIGHTS } from '../data/profiles.js';

const mic = { on: false };

function shell(root) {
  let timer = null, primary = null, skip = null, said = { clips: [], text: '' }, why = { clips: [], text: '' };
  const stopTimer = () => { timer?.stop(); timer = null; };

  const voiceOn = () => S.get().settings.voice;
  const speak = () => voiceOn() && V.play(said.clips, said.text);

  function command(cmd) {
    if (cmd === 'off') { S.update((s) => { s.settings.voice = false; }); mic.on = false; V.unlisten(); V.stop(); toast('Voix coupée.'); refreshTools(); }
    else if (cmd === 'repeat') V.play(said.clips, said.text);
    else if (cmd === 'why') V.play(why.clips, why.text);
    else if (cmd === 'skip') { if (skip) { V.play(['saute']); skip(); } else V.play(['rien']); }
    else if (cmd === 'next') { if (primary) primary(); else V.play(['pas-encore']); }
    else V.play(['compris']);
  }
  let tools;
  function refreshTools() {
    const on = voiceOn();
    tools?.replaceChildren(...[
      h('button', { type: 'button', class: 'icon-btn', 'aria-pressed': String(on), 'aria-label': on ? 'Couper la voix' : 'Activer la voix', html: icon(on ? 'volume' : 'mute'), onclick: () => {
        buzz(); unlockAudio();
        S.update((s) => { s.settings.voice = !on; });
        if (on) { V.stop(); mic.on = false; V.unlisten(); } else speak();
        refreshTools();
      } }),
      on ? h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Répète', html: icon('repeat'), onclick: () => V.play(said.clips, said.text) }) : null,
      on && V.canListen() ? h('button', { type: 'button', class: 'icon-btn', 'aria-pressed': String(mic.on), 'aria-label': 'Commandes à la voix : suivant, répète, pourquoi, saute, silence', html: icon('mic'), onclick: () => {
        mic.on = !mic.on; buzz();
        if (mic.on) { V.listen(command, () => { mic.on = false; toast('Micro bloqué. Autorise-le dans le navigateur.'); refreshTools(); }); toast('Dis : suivant, répète, pourquoi, saute ou silence.'); }
        else V.unlisten();
        refreshTools();
      } }) : null,
    ].filter(Boolean));
  }

  /** Affiche une carte. */
  function card({ label, progress, back, backLabel = 'Carte précédente', title, sub, banner, media, body, foot, clips = [], text = '', whyClips = [], whyText = '', onPrimary = null, onSkip = null, quiet = false, cls = '' }) {
    stopTimer();
    primary = onPrimary; skip = onSkip;
    const changed = said.text !== text || said.clips.join() !== clips.join();
    said = { clips, text }; why = { clips: whyClips, text: whyText };
    tools = h('div', { class: 'tools' });
    const top = h('header', { class: 'player-top' },
      back ? h('button', { type: 'button', class: 'icon-btn', 'aria-label': backLabel, html: icon('left'), onclick: back })
        : h('a', { class: 'icon-btn', href: '#/', 'aria-label': 'Fermer', html: icon('x') }),
      h('div', { class: 'grow' }, h('p', { class: 'small muted' }, label),
        progress !== undefined ? h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Avancement', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(progress * 100)) }, h('span', { style: `scale:${progress} 1` })) : null),
      back ? h('a', { class: 'icon-btn', href: '#/', 'aria-label': 'Fermer (tu pourras reprendre)', html: icon('x') }) : null,
      tools);
    const main = h('div', { class: 'player-body' },
      media ? h('div', { class: 'player-media' }, media) : null,
      h('div', { class: 'player-text' },
        h('h1', { tabindex: '-1' }, title), sub ? h('p', { class: 'muted' }, sub) : null,
        banner ? h('p', { class: 'banner', role: 'note' }, banner) : null, body));
    root.replaceChildren(h('div', { class: 'player ' + cls + (media ? '' : ' no-media') }, top, main, foot ? h('footer', { class: 'player-foot' }, foot) : h('span')));
    refreshTools();
    if (changed && !quiet) speak();
  }

  const whyButton = (m) => h('button', { type: 'button', class: 'text-btn why-btn', html: icon('info') + '<span>Pourquoi et comment</span>', onclick: () => {
    openSheet(m.name, [rules(m), details(m)]);
  } });
  const cardRules = (m) => [rules({ quoi: m.quoi, dos: m.dos }), whyButton(m)];

  /** Anneau de décompte. autoplay=false : on appuie pour partir. */
  function ring(seconds, { autoplay = false, endAt, onDone, small = false } = {}) {
    const C = 2 * Math.PI * 44;
    const num = h('b', {}, clock(endAt ? Math.max(0, Math.ceil((endAt - Date.now()) / 1000)) : seconds));
    const box = h('div', { class: 'timer' + (small ? ' small' : '') });
    const svg = h('div', { class: 'ring big', role: 'timer', 'aria-label': 'Minuteur', html: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="track"/><circle cx="50" cy="50" r="44" class="value" stroke-dasharray="${C} ${C}"/></svg>` });
    svg.append(num);
    const arc = svg.querySelector('.value');
    const toggle = h('button', { type: 'button', class: 'btn' });
    const label = (t, i) => { toggle.innerHTML = icon(i) + `<span>${t}</span>`; };
    const run = (from) => {
      stopTimer();
      timer = countdown({ seconds: from ?? seconds, endAt, onTick: (left, total) => {
        num.textContent = clock(left);
        arc.style.strokeDasharray = `${C * Math.min(1, left / total)} ${C}`;
        if (S.get().settings.sound && left <= 3 && left > 0) beep(660);
        if (voiceOn() && small && left === 10 && total >= 20) V.play(['ten']);
      }, onDone: () => { if (S.get().settings.sound) beep(990, 320); buzz(); label('Recommencer', 'repeat'); timer = null; onDone?.(); } });
      label('Pause', 'pause');
    };
    toggle.addEventListener('click', () => {
      unlockAudio(); buzz(); endAt = undefined;
      if (!timer) run();
      else if (timer.paused) { timer.resume(); label('Pause', 'pause'); }
      else { timer.pause(); label('Reprendre', 'play'); }
    });
    label(`Démarrer ${clock(seconds)}`, 'play');
    box.append(svg, toggle);
    if (autoplay) queueMicrotask(() => run());
    return box;
  }

  return { card, ring, speak, cardRules, stopTimer, command, setSpoken: (c, t) => { said = { clips: c, text: t }; }, destroy() { stopTimer(); V.stop(); V.unlisten(); mic.on = false; keepAwake(false); } };
}

// ——————————————————— MATIN ———————————————————
export function morning(root) {
  const p = shell(root);
  const today = E.dayKey();
  const saved = S.person().morning;
  let i = saved?.day === today && saved.i <= MORNING.length ? saved.i : 0;
  const total = MORNING.length + 1;
  const set = (n) => { i = n; S.update((s, me) => { me.morning = { day: today, i: n }; }); draw(); };
  const clip = { rise: 'm-rise', walk: 'm-walk', catcow: 'm-catcow', 'bridge-am': 'm-bridge', birddog: 'm-bird', knight: 'm-knight' };

  function finish() {
    S.update((s, me) => {
      if (!me.extras.some((x) => x.kind === 'morning' && E.dayKey(x.startedAt) === today)) me.extras.unshift({ id: 'm' + Date.now(), kind: 'morning', startedAt: Date.now(), durationSec: 360 });
    });
    set(total);
  }
  function draw() {
    const feel = todayFeel();
    keepAwake(i < total);
    if (i >= total) {
      p.card({ label: 'Matin', title: 'C’est fait.', sub: 'Ton bas du dos te dit merci.', media: pose('rise', 'Sortir du lit', { controls: false, eager: true }),
        body: h('p', {}, 'Ensuite : café, ou la séance si c’est un jour d’haltères.'),
        foot: [h('a', { class: 'btn primary xl', href: '#/' }, 'Retour à l’accueil'), h('div', { class: 'row' }, h('a', { class: 'btn grow', href: '#/seance' }, 'Aller à la séance'), h('button', { type: 'button', class: 'btn grow', onclick: () => set(0) }, 'Revoir'))] });
      return;
    }
    const shower = i === MORNING.length;
    const m = shower ? SHOWER : MORNING[i];
    const next = () => { buzz(); unlockAudio(); if (shower) finish(); else set(i + 1); };
    p.card({
      label: shower ? 'Matin · douche' : `Matin · geste ${i + 1} sur ${MORNING.length}`, progress: i / total,
      back: i > 0 ? () => set(i - 1) : null, backLabel: 'Geste précédent',
      title: m.name,
      banner: i === 0 && feel !== 'ok' ? FEELS[feel].morning : feel === 'hurt' && !shower ? FEELS.hurt.morning : null,
      media: pose(m.art, m.name, { eager: true, move: shower ? null : m }),
      body: shower ? [p.cardRules({ ...m, note: m.tips.join(' ') })] : p.cardRules(m),
      clips: [shower ? m.clip : clip[m.id]], text: `${m.name}. ${m.quoi}`, whyClips: ['w-morning'], whyText: m.pourquoi,
      onPrimary: next, onSkip: shower ? null : () => set(i + 1),
      foot: [m.seconds ? p.ring(m.seconds) : null,
        h('button', { type: 'button', class: 'btn primary xl', onclick: next }, shower ? 'Matin terminé' : i === MORNING.length - 1 ? 'Fait, à la douche' : 'Fait, suivant')],
    });
  }
  draw();
  return () => p.destroy();
}

// ——————————————————— SÉANCE ———————————————————
export function session(root) {
  const p = shell(root);
  let summary = null, selected = {}, shown = null;

  const active = () => S.person().active;
  const steps = () => E.sessionSteps(active().feel);
  const isSkipped = (s) => s.type === 'set' && active().skipped.includes(s.exId);
  function moveTo(n, rest = 0) {
    S.update((s, me) => {
      const list = E.sessionSteps(me.active.feel);
      let k = n;
      while (list[k]?.type === 'set' && me.active.skipped.includes(list[k].exId)) k++;
      me.active.index = Math.max(0, Math.min(k, list.length - 1));
      me.active.restUntil = rest ? Date.now() + rest * 1000 : null;
      me.active.restTotal = rest;
    });
    selected = {};
    draw();
  }
  function prev() {
    const list = steps();
    let k = active().index - 1;
    while (k > 0 && isSkipped(list[k])) k--;
    moveTo(k);
  }
  function start(feel) {
    unlockAudio(); buzz(); keepAwake(true);
    S.update((s, me) => { me.active = { kind: 'seance', feel, startedAt: Date.now(), index: 1, results: {}, skipped: [], restUntil: null, restTotal: 0 }; });
    draw();
  }
  function abandon() {
    if (!confirm('Abandonner cette séance ? Rien ne sera enregistré.')) return;
    S.update((s, me) => { me.active = null; });
    V.stop(); keepAwake(false); draw();
  }
  function entriesFrom(a) {
    const list = E.sessionSteps(a.feel);
    return E.exerciseIds(a.feel).map((id) => ({
      exerciseId: id, skipped: a.skipped.includes(id),
      sets: list.filter((s) => s.type === 'set' && s.exId === id).map((s) => ({ round: s.round, side: s.side, done: false, weight: null, reps: null, seconds: null, effort: null, ...a.results[s.key] })),
    }));
  }
  function finish() {
    const me = S.person(), a = me.active;
    const entries = entriesFrom(a);
    const record = { id: 's' + a.startedAt, startedAt: a.startedAt, endedAt: Date.now(), feel: a.feel, durationSec: Math.round((Date.now() - a.startedAt) / 1000), entries };
    const done = E.sessionSets(record);
    const history = me.sessions.slice();
    const tips = entries.filter((e) => !e.skipped && !(a.feel === 'hurt' && e.exerciseId === 'goblet'))
      .map((e) => E.suggest(e.exerciseId, e.sets, history)).filter(Boolean);
    summary = { record, done, tips, saved: done > 0 };
    S.update((s, pp) => { if (done > 0) pp.sessions.unshift(record); pp.active = null; });
    keepAwake(false);
    draw();
  }

  function intro() {
    let feel = todayFeel();
    const list = E.duosFor(feel);
    p.card({
      label: 'Séance haltères', title: 'Deux par deux.', sub: `${E.exerciseIds(feel).length} mouvements, 3 tours. Une série de l’un, une série de l’autre.`,
      clips: ['intro'], text: 'Séance haltères.', whyClips: ['w-intro'], whyText: 'Le but est le dos, pas la charge.',
      onPrimary: () => start(feel), quiet: false,
      body: [
        profileToggle(draw),
        h('h2', {}, 'Ton dos aujourd’hui ?'),
        feelPicker(feel, () => draw()),
        h('p', { class: 'line ' + feel }, FEELS[feel].line),
        h('ol', { class: 'duo-list' }, list.map((duo, d) => h('li', {}, h('p', { class: 'small muted' }, duo.length > 1 ? `Duo ${d + 1}` : 'Pour finir'),
          h('ul', { class: 'list' }, duo.map((id) => { const l = E.liftFor(id, feel); return moveRow(l, `${l.rounds} × ${l.kind === 'hold' ? `${S.person().holdSec} s` : `${l.repsMin === l.repsMax ? l.repsMin : `${l.repsMin} à ${l.repsMax}`}${l.perSide ? ' par côté' : ''} · ${E.weightFor(id, feel, S.person().weights)} lb · ${E.loadLabel(id)}`}`); }))))),
      ],
      foot: h('button', { type: 'button', class: 'btn primary xl', onclick: () => start(feel) }, 'Commencer l’échauffement'),
    });
  }

  function restCard(a, list) {
    const step = list[a.index];
    const l = step.type === 'set' ? E.liftFor(step.exId, a.feel) : null;
    const go = () => { buzz(); moveTo(a.index); };
    p.card({
      cls: 'resting', label: 'Repos', progress: a.index / (list.length - 1), title: 'Respire.', sub: 'Dos long, épaules basses.',
      body: l ? h('div', { class: 'next-up' }, h('p', { class: 'small muted' }, 'Ensuite'), h('p', {}, h('strong', {}, l.name)), h('p', { class: 'small' }, `Série ${step.round} sur ${l.rounds}${step.side ? (step.side === 'L' ? ', premier côté' : ', autre côté') : ''}`)) : null,
      media: p.ring(a.restTotal || 60, { autoplay: true, endAt: a.restUntil, small: true, onDone: () => moveTo(a.index) }),
      clips: ['rest'], text: 'Repos. Respire. Dos long.', whyClips: l ? [l.voice.w] : [], whyText: l?.pourquoi,
      onPrimary: go,
      foot: h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn', onclick: () => { buzz(); S.update((s, me) => { me.active.restUntil += 15000; me.active.restTotal += 15; }); draw(); } }, '+15 s'),
        h('button', { type: 'button', class: 'btn primary xl grow', onclick: go }, 'Passer le repos')),
    });
  }

  function moveCard(step, a, list) {
    const m = step.move, warm = step.type === 'warmup';
    const group = list.filter((s) => s.type === step.type);
    const next = () => { buzz(); unlockAudio(); moveTo(a.index + 1); };
    const warmClip = FEELS[a.feel].warmupClip;
    p.card({
      label: `${warm ? 'Échauffement' : 'Étirement'} ${group.indexOf(step) + 1} sur ${group.length}`, progress: a.index / (list.length - 1), back: a.index > 1 ? prev : null,
      title: m.name, media: pose(m.art, m.name, { eager: true, move: m }),
      banner: step.first && warm && a.feel !== 'ok' ? FEELS[a.feel].line : null,
      body: [p.cardRules(m), abandonLink()],
      clips: step.first ? [warm ? warmClip : 'etirements'] : [], text: `${m.name}. ${m.quoi}`, whyClips: [warm ? 'w-warmup' : 'w-cooldown'], whyText: m.pourquoi,
      onPrimary: next, onSkip: next,
      foot: [m.seconds ? p.ring(m.seconds) : null, h('button', { type: 'button', class: 'btn primary xl', onclick: next }, 'Fait, suivant')],
    });
  }
  const abandonLink = () => h('button', { type: 'button', class: 'text-btn muted abandon', onclick: abandon }, 'Abandonner la séance');

  function setCard(step, a, list) {
    const me = S.person(), l = E.liftFor(step.exId, a.feel), hold = l.kind === 'hold';
    const planned = E.weightFor(step.exId, a.feel, me.weights);
    const before = a.results[step.key];
    const sameSide = Object.entries(a.results).filter(([k]) => k.startsWith(step.exId + '-')).pop()?.[1];
    selected.weight ??= before?.weight ?? sameSide?.weight ?? planned;
    selected.reps ??= before?.reps ?? sameSide?.reps ?? l.repsMin;
    selected.seconds ??= before?.seconds ?? me.holdSec;
    const sides = step.side ? (step.side === 'L' ? ' · premier côté' : ' · autre côté') : '';

    function record(effort) {
      buzz(); unlockAudio();
      S.update((s, pp) => {
        const act = pp.active;
        act.results[step.key] = hold ? { done: true, seconds: selected.seconds, effort, round: step.round, side: step.side } : { done: true, weight: selected.weight, reps: selected.reps, effort, round: step.round, side: step.side };
        // Le poids choisi devient le poids de travail (sauf le squat allégé des jours « Mal »).
        if (!hold && !(a.feel === 'hurt' && step.exId === 'goblet')) pp.weights[step.exId] = selected.weight;
      });
      moveTo(a.index + 1, E.restAfter(list, a.index, a.feel, S.get().settings.restSec));
    }
    const skipMove = () => {
      // Copies : « a » est la séance vivante, son index avance avec le saut.
      const at = a.index, started = a.startedAt;
      S.update((s, pp) => { pp.active.skipped.push(step.exId); });
      toast(`${l.short} sauté.`, { label: 'Annuler', run: () => {
        if (active()?.startedAt !== started) return;
        S.update((s, pp) => { E.undoSkip(pp.active, step.exId, at); });
        selected = {};
        draw();
      } });
      moveTo(at + 1);
    };

    // Le total de la série, avec le nombre d’haltères, suit le poids et les répétitions choisis.
    const load = h('p', { class: 'small load-line', 'data-testid': 'load-line' });
    const drawLoad = () => {
      const two = l.dumbbells === 2;
      load.replaceChildren(h('strong', {}, two ? '× 2 haltères' : l.perSide ? '1 haltère, un bras à la fois' : '1 haltère'),
        ` Cette série : ${selected.reps} × ${selected.weight} lb${two ? ' × 2' : ''} = ${E.setVolume(step.exId, selected).toLocaleString('fr-CA')} lb${l.perSide ? (two ? ', pour cette jambe' : ', pour ce bras') : ''}.`);
    };
    const stepper = h('div', { class: 'stepper' });
    const drawStepper = () => stepper.replaceChildren(
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Une répétition de moins', html: icon('minus'), onclick: () => { selected.reps = Math.max(0, selected.reps - 1); buzz(); drawStepper(); drawLoad(); } }),
      h('output', { 'aria-live': 'polite' }, h('b', {}, String(selected.reps)), h('small', {}, `répétitions · vise ${l.repsMin === l.repsMax ? l.repsMin : `${l.repsMin} à ${l.repsMax}`}`)),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Une répétition de plus', html: icon('plus'), onclick: () => { selected.reps = Math.min(99, selected.reps + 1); buzz(); drawStepper(); drawLoad(); } }));
    const weights = h('div', { class: 'weights', role: 'group', 'aria-label': l.dumbbells === 2 ? 'Poids d’un haltère en livres' : 'Poids de l’haltère en livres' });
    const drawWeights = () => {
      const custom = !WEIGHTS.includes(selected.weight);
      weights.replaceChildren(
        ...WEIGHTS.map((w) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(w === selected.weight), onclick: () => { selected.weight = w; buzz(); drawWeights(); drawLoad(); } }, `${w} lb`)),
        h('button', { type: 'button', class: 'chip', 'aria-pressed': String(custom), onclick: () => {
          const v = Number(prompt('Poids de l’haltère en lb (5 à 100)', String(selected.weight)));
          if (v >= 5 && v <= 100) { selected.weight = v; drawWeights(); drawLoad(); }
        } }, custom ? `${selected.weight} lb` : 'Autre'));
    };
    if (!hold) { drawStepper(); drawWeights(); drawLoad(); }

    const feedback = h('div', { class: 'feedback' },
      h('p', { class: 'small' }, hold ? 'Tenue finie. C’était comment ?' : 'Série finie. C’était comment ?'),
      h('div', { class: 'efforts' },
        h('button', { type: 'button', class: 'btn hard', onclick: () => record('hard') }, 'Trop dur'),
        h('button', { type: 'button', class: 'btn primary', onclick: () => record('ok') }, 'Juste bien'),
        h('button', { type: 'button', class: 'btn easy', onclick: () => record('easy') }, 'Facile')));

    const first = step.round === 1 && step.side !== 'R';
    const clips = [l.soft ? 'c-plank' : l.voice.n, `serie-${Math.min(3, step.round)}`, l.voice.r, first && !hold && WEIGHTS.includes(planned) ? `kg-${planned}` : '', first && !l.soft ? l.voice.c : ''];
    p.card({
      cls: 'set', label: `Série ${step.round} sur ${l.rounds}${sides}`, progress: a.index / (list.length - 1), back: a.index > 1 ? prev : null,
      title: l.name, media: pose(l.art, l.name, { eager: true, move: l }),
      banner: l.soft ? 'Dos sensible : la planche se fait à quatre pattes pour moins forcer le bas du dos.' : a.feel === 'hurt' && step.exId === 'goblet' ? 'Dos qui fait mal : squat avec un haltère plus léger aujourd’hui.' : step.exId === 'row' && a.feel === 'hurt' && step.round === 1 ? 'Garde bien la main sur la chaise : c’est elle qui protège ton dos.' : null,
      body: [hold ? null : weights, hold ? null : stepper, hold ? null : load, p.cardRules(l),
        h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'text-btn muted', html: icon('skip') + '<span>Sauter ce mouvement</span>', onclick: skipMove }), abandonLink())],
      clips, text: `${l.name}. Série ${step.round}. ${l.quoi}`, whyClips: [l.voice.w], whyText: l.pourquoi,
      onPrimary: () => record('ok'), onSkip: skipMove,
      foot: hold ? [p.ring(selected.seconds, { onDone: () => { if (S.get().settings.voice) V.play(['hold-done']); } }), feedback] : feedback,
    });
  }

  function afterCard(a, list) {
    const done = () => { buzz(); finish(); };
    p.card({
      label: 'Après la séance', progress: a.index / (list.length - 1), back: prev, title: 'Trois petites choses.',
      body: [h('ul', { class: 'checks' }, AFTER.map((x) => h('li', {}, h('label', {}, h('input', { type: 'checkbox' }), h('span', {}, h('strong', {}, x.title), h('small', {}, x.detail)))))), abandonLink()],
      clips: [], text: 'Eau, protéines, suppléments.', onPrimary: done,
      foot: h('button', { type: 'button', class: 'btn primary xl', onclick: done }, 'Terminer la séance'),
    });
  }

  function summaryCard() {
    const { record, done, tips, saved } = summary;
    const day = E.dayKey(record.startedAt), bonus = E.dayBonus(S.person(), day);
    const extra = bonus.reduce((t, b) => t + E.bonusVolume(b), 0);
    const vol = E.sessionVolume(record) + extra;
    // Après un ajout, la fiche et les totaux se redessinent (et le bouton garde le focus).
    const refresh = () => { if (!root.querySelector('.player.summary')) return; summaryCard(); root.querySelector('[data-testid="add-bonus"]')?.focus({ preventScroll: true }); };
    const apply = (t, button) => {
      S.update((s, me) => { if (t.kind === 'time' || (t.seconds && t.kind === 'keep')) me.holdSec = t.seconds; else me.weights[t.exId] = t.weight; });
      button.textContent = 'Réglé'; button.disabled = true; buzz();
    };
    p.card({
      label: 'Séance terminée', cls: 'summary', title: saved || bonus.length ? 'Bien joué.' : 'Rien à enregistrer.', sub: saved ? 'La séance est dans tes progrès.' : bonus.length ? 'Tes exercices bonus sont dans tes progrès.' : 'Aucune série faite : rien n’a été ajouté.',
      clips: [], text: saved ? 'Séance terminée. Bien joué.' : '',
      body: [
        saved ? h('dl', { class: 'stats' },
          h('div', {}, h('dt', {}, 'Durée'), h('dd', {}, `${Math.max(1, Math.round(record.durationSec / 60))} min`)),
          h('div', {}, h('dt', {}, 'Séries'), h('dd', {}, String(done))),
          h('div', {}, h('dt', {}, 'Total soulevé'), h('dd', {}, `${vol.toLocaleString('fr-CA')} lb`))) : null,
        saved ? volumeDetail(record) : null,
        bonus.length ? h('section', { class: 'bonus-done' },
          h('h2', {}, 'Exercices bonus'),
          h('p', { class: 'small muted', 'data-testid': 'summary-bonus' }, saved ? `Le total soulevé compte ${extra.toLocaleString('fr-CA')} lb de bonus.` : `Total des bonus : ${extra.toLocaleString('fr-CA')} lb.`),
          h('ul', { class: 'bonus-list' }, bonus.map((b) => bonusRow(b, { onChange: refresh, edit: (x) => bonusSheet({ day, id: x.id, onClose: refresh }) })))) : null,
        tips.length ? [h('h2', {}, 'Pour la prochaine fois'), h('ul', { class: 'tips' }, tips.map((t) => {
          const changes = t.kind === 'up' || t.kind === 'down' || t.kind === 'time';
          const b = changes ? h('button', { type: 'button', class: 'chip' }, 'Appliquer') : null;
          b?.addEventListener('click', () => apply(t, b));
          return h('li', { class: t.kind }, h('span', {}, t.text), b);
        }))] : null],
      foot: [h('button', { type: 'button', class: 'btn xl', 'data-testid': 'add-bonus', html: icon('plus') + '<span>Ajouter des exercices bonus</span>', onclick: () => { buzz(); bonusSheet({ day, onClose: refresh }); } }),
        h('div', { class: 'row summary-links' }, h('a', { class: 'btn primary grow', href: '#/' }, 'Retour à l’accueil'), h('a', { class: 'btn grow', href: '#/progres' }, 'Voir mes progrès'))],
    });
  }

  function draw() {
    if (summary && !active()) return summaryCard();
    const a = active();
    if (!a) return intro();
    summary = null;
    keepAwake(true);
    const list = steps();
    const step = list[a.index];
    if (a.restUntil && a.restUntil > Date.now()) return restCard(a, list);
    if (step.type === 'warmup' || step.type === 'stretch') return moveCard(step, a, list);
    if (step.type === 'set') return setCard(step, a, list);
    if (step.type === 'after') return afterCard(a, list);
    if (step.type === 'summary') return finish();
    return moveTo(1);
  }
  draw();
  return () => p.destroy();
}
