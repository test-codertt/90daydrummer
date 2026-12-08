// Drum 90: Play along (optional). The app listens through the microphone while you play a bar and marks every hit:
// right drum, on time / early / late, wrong drum, missed, extra. A one-off kit setup teaches it what each drum sounds like.
import * as Listen from './listen.js';
import { DRUMS, DRUM_NAMES, classify, expectedHits, learnTemplate, noiseFrom, Scorer, setupAccept, tendency, timingOffset } from './listen-dsp.js';

let D = null; // helpers from main.js: esc, ICON, VIS, getS, commit, L, Audio, shell, topbar, toast, go
const $ = (id) => document.getElementById(id);

const ROW_ORDER = ['crash', 'ride', 'hh', 't1', 't2', 'sn', 'ft', 'kick', 'any'];
const ROW_NAME = { ...DRUM_NAMES, any: 'Any drum' };
const SETUP_STEPS = {
  kick: 'Press the kick (bass drum) pedal',
  sn: 'Hit the snare, in the middle',
  hh: 'Hit the hi-hat, closed (foot down)',
  t1: 'Hit tom 1 (high tom)',
  t2: 'Hit tom 2 (middle tom)',
  ft: 'Hit the floor tom',
  ride: 'Hit the ride cymbal, on the bow (the flat part)',
  crash: 'Hit the crash cymbal, on its edge',
};
const HITS_NEEDED = 5;

export function init(deps) {
  D = deps;
  document.getElementById('app').addEventListener('click', onClick);
}

export function isRoute(hash) { return /^#\/(along|ear)(\/|$)/.test(hash); }

// Leaving a screen always switches the microphone off. route = the screen being opened.
export function leave(route) {
  if (route !== 'along') stopAlong(false);
  if (route !== 'ear') stopSetup();
}

const kitTips = () => {
  const k = D.getS().settings.kit;
  return k === 'acoustic'
    ? 'Put your phone on a stand or table 1–2 m from the kit, microphone towards the drums. Use the phone speaker for the click, or headphones if the drums drown it out.'
    : 'Play the kit through a speaker or amp, not headphones, so the phone can hear it. Put the phone 1–2 m away, microphone towards the speaker. Turn the kit\'s own metronome off: follow the app\'s click.';
};

// ---------------------------------------------------------------- kit setup (#/ear)

const setup = { step: 'intro', di: 0, hits: [], kit: null, ret: null, frames: [], clicks: [], heard: [], timer: 0, msg: '' };

export function setReturn(hash) { setup.ret = hash; }

function stopSetup() {
  clearTimeout(setup.timer);
  if (setup.step !== 'intro') { Listen.stop(); setup.step = 'intro'; setup.msg = ''; }
}

export function viewSetup() {
  const { esc, shell, topbar } = D;
  const back = setup.ret || '#/settings';
  let body = '';
  const s = setup.step;
  if (s === 'intro') {
    const k = Listen.loadKit();
    body = `<p class="eyebrow">Play along · optional</p><h1 class="h1">Teach the app your kit</h1>
      <p>Play along listens through your microphone and marks each hit: right drum, on time, early or late. First it needs to hear what each of your drums sounds like. This takes about 2 minutes and you only do it once.</p>
      <ol class="plain"><li>Stay quiet for 2 seconds while it measures the room.</li><li>Hit each drum 5 times when asked. Skip any your kit doesn't have.</li><li>Hit the snare along with 8 clicks, so it can learn your phone's delay.</li></ol>
      <p class="muted small">${esc(kitTips())}</p>
      <p class="muted small">Sound is analysed on this device as you play. Nothing is recorded or sent anywhere.</p>
      ${k ? `<p class="muted small">Already set up on this device (${esc(kitList(k))}). Doing it again replaces it.</p>` : ''}
      <button class="btn primary" data-act="ear-go">${k ? 'Set up again' : 'Start'}</button>`;
  } else if (s === 'quiet') {
    body = `<p class="eyebrow">Step 1 of 3</p><h1 class="h1">Stay quiet</h1><p class="big-prompt">Measuring the room…</p>${meter()}`;
  } else if (s === 'click') {
    body = `<p class="eyebrow">Step 1 of 3</p><h1 class="h1">Listening to the click</h1><p class="big-prompt">Stay quiet: you'll hear 4 clicks.</p>${meter()}`;
  } else if (s === 'drum') {
    const d = DRUMS[setup.di];
    body = `<p class="eyebrow">Step 2 of 3 · drum ${setup.di + 1} of ${DRUMS.length}</p><h1 class="h1">${ROW_NAME[d]}</h1>
      <p class="big-prompt">${SETUP_STEPS[d]} ${HITS_NEEDED} times.</p><p class="muted">Medium volume, about one hit a second.</p>
      <div class="dots" id="ear-dots">${dots(setup.hits.length)}</div>${meter()}
      <p class="ear-msg" id="ear-msg" aria-live="polite">${esc(setup.msg)}</p>
      <div class="row-btns"><button class="btn secondary" data-act="ear-redo">Start this drum again</button><button class="btn secondary" data-act="ear-skip">My kit has no ${ROW_NAME[d].toLowerCase()}</button></div>`;
  } else if (s === 'timing' || s === 'timing-run') {
    body = `<p class="eyebrow">Step 3 of 3</p><h1 class="h1">Your phone's delay</h1>
      <p class="big-prompt">${s === 'timing' ? 'You\'ll hear 4 clicks to get ready, then hit the snare on each of the next 8 clicks.' : 'Hit the snare on each click.'}</p>
      <div class="dots" id="ear-dots">${dots(0, 8)}</div>${meter()}
      <p class="ear-msg" id="ear-msg" aria-live="polite">${esc(setup.msg)}</p>
      ${s === 'timing' ? `<div class="row-btns"><button class="btn primary" data-act="ear-timing">Start the clicks</button>${setup.msg ? '<button class="btn secondary" data-act="ear-timing-skip">Skip this step</button>' : ''}</div>` : ''}`;
  } else if (s === 'saved') {
    body = `<p class="eyebrow">Done</p><h1 class="h1">Your kit is set up</h1>
      <p>Try it: hit any drum and check the name that comes up. If a drum is often named wrongly, set up again with the phone in the same spot you'll use to play.</p>
      <div class="heard" id="ear-heard" aria-live="polite"><span class="muted">Hit a drum…</span></div>${meter()}
      <a class="btn primary" href="${back}" data-act="ear-done">Done</a>`;
  }
  return shell('', `<section class="ear">${body}</section>`, { header: topbar('Play along', { back }) });
}

const dots = (n, total = HITS_NEEDED) => Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
const meter = () => '<div class="meter" aria-hidden="true"><span id="mic-meter"></span></div>';
const kitList = (k) => (Object.keys(k.drums || {}).length ? Object.keys(k.drums).map((d) => ROW_NAME[d]).join(', ') : 'timing only');

function showLevel(rms) {
  const el = $('mic-meter');
  if (el) el.style.width = `${Math.min(100, Math.max(0, (20 * Math.log10(rms + 1e-9) + 70) * 1.6))}%`;
}

function rerender() { D.go(location.hash); }

async function setupStart() {
  setup.kit = { drums: {}, click: null, noise: null, offset: null, sr: 0 };
  setup.frames = []; setup.msg = '';
  let det;
  try {
    det = await Listen.start({ onOnset: setupOnset, onFrame: (f, r, b) => { if (setup.step === 'quiet') setup.frames.push([f, r, b]); }, onLevel: showLevel });
  } catch (e) { D.toast(e.message); return; }
  setup.kit.sr = D.Audio.context().sampleRate;
  setup.step = 'quiet'; rerender();
  setup.timer = setTimeout(() => {
    setup.kit.noise = noiseFrom(setup.frames);
    det.setNoise(setup.kit.noise);
    // learn the app's own click (if the mic hears it) so it is never mistaken for a drum
    setup.step = 'click'; setup.heard = []; rerender();
    const t0 = Listen.now() + 0.4;
    setup.clicks = [0, 1, 2, 3].map((i) => t0 + i * 0.6);
    setup.clicks.forEach((t, i) => D.Audio.clickAt(t, i === 0));
    setup.timer = setTimeout(() => {
      const near = setup.heard.filter((o) => setup.clicks.some((c) => o.t - c > -0.05 && o.t - c < 0.35));
      if (near.length >= 2) setup.kit.click = learnTemplate(near);
      setup.step = 'drum'; setup.di = 0; setup.hits = []; rerender();
    }, (setup.clicks[3] - Listen.now() + 0.8) * 1000);
  }, 2200);
}

function setupOnset(o) {
  if (setup.step === 'click' || setup.step === 'timing-run') { setup.heard.push(o); if (setup.step === 'timing-run') timingHeard(o); return; }
  if (setup.step === 'saved') { showHeard(o); return; }
  if (setup.step !== 'drum' || setup.hits.length >= HITS_NEEDED) return;
  setup.hits = setupAccept(setup.hits, o);
  const el = $('ear-dots'); if (el) el.innerHTML = dots(setup.hits.length);
  if (setup.hits.length >= HITS_NEEDED) {
    const d = DRUMS[setup.di];
    setup.kit.drums[d] = learnTemplate(setup.hits);
    const m = $('ear-msg'); if (m) m.textContent = 'Got it.';
    setup.timer = setTimeout(nextDrum, 700);
  }
}

function nextDrum() {
  setup.hits = []; setup.msg = '';
  if (++setup.di >= DRUMS.length) { setup.step = 'timing'; setup.msg = ''; }
  rerender();
}

function timingHeard(o) {
  if (isClick(o, setup.kit)) return;
  const n = setup.heard.filter((h) => !isClick(h, setup.kit) && h.t > setup.clicks[4] - 0.3).length;
  const el = $('ear-dots'); if (el) el.innerHTML = dots(Math.min(n, 8), 8);
}

function timingRun() {
  setup.step = 'timing-run'; setup.heard = []; setup.msg = ''; rerender();
  const beat = 0.75, t0 = Listen.now() + 0.5;
  setup.clicks = Array.from({ length: 12 }, (_, i) => t0 + i * beat);
  setup.clicks.forEach((t, i) => D.Audio.clickAt(t, i % 4 === 0));
  setup.timer = setTimeout(() => {
    const play = setup.clicks.slice(4);
    const hits = setup.heard.filter((o) => !isClick(o, setup.kit) && o.t > play[0] - 0.3).map((o) => o.t);
    const off = timingOffset(hits, play, beat);
    if (off === null) { setup.step = 'timing'; setup.msg = "Didn't hear enough snare hits on the clicks. Try again a little louder, or skip this step."; rerender(); return; }
    setup.kit.offset = off; finishSetup();
  }, (setup.clicks[11] - Listen.now() + 0.6) * 1000);
}

// Without the delay step: the browser's own latency figures, if any, as a best guess.
function guessOffset() {
  const c = D.Audio.context();
  return c ? (c.baseLatency || 0) + (c.outputLatency || 0) + 0.02 : 0.05;
}

function finishSetup() {
  if (setup.kit.offset === null) setup.kit.offset = guessOffset();
  setup.kit.at = Date.now();
  if (!Listen.saveKit(setup.kit)) D.toast("Couldn't save the kit on this device.");
  setup.step = 'saved'; rerender();
}

function showHeard(o) {
  const el = $('ear-heard'); if (!el) return;
  const kit = setup.kit || Listen.loadKit();
  if (isClick(o, kit)) return;
  const names = Object.keys(kit.drums).length ? classify(o.feat, kit, [], o.mask).drums.map((d) => ROW_NAME[d]).join(' + ') : 'A hit (timing only)';
  el.innerHTML = `<b>${D.esc(names)}</b>`;
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}

// The app's own click coming back through the microphone.
function isClick(o, kit) {
  if (!kit || !kit.click) return false;
  const c = classify(o.feat, { drums: kit.drums || {}, click: kit.click }, [], o.mask);
  if (Object.keys(kit.drums || {}).length) return c.drums[0] === 'click';
  return c.score < 25; // timing only: click profile fits within ~5 dB
}

// ---------------------------------------------------------------- play along (#/along/vNNN)

const along = { vid: null, run: null, ret: null };

export function setAlongReturn(hash) { along.ret = hash; }

function visFor(vid) { return D.VIS.get(`vis/${vid}.svg`); }

function patternOf(v) {
  return D.Audio.patternFor(v);
}

export function viewAlong(vid) {
  const { esc, shell, topbar, ICON, L } = D;
  const v = visFor(vid);
  const back = along.ret || '#/today';
  if (!v || !v.audio) return shell('', '<h1 class="h1">Not found</h1>', { header: topbar('Play along', { back }) });
  along.vid = vid;
  const kit = Listen.loadKit();
  if (!Listen.supported()) {
    return shell('', `<h1 class="h1">Play along</h1><p>This browser can't use the microphone. Try Safari on iPhone or Chrome on Android or a computer.</p>`, { header: topbar('Play along', { back }) });
  }
  if (!kit) {
    return shell('', `<section class="ear"><p class="eyebrow">Play along · optional</p><h1 class="h1">Play along with ${esc(v.cap)}</h1>
      <p>The app listens through your microphone while you play this bar and marks every hit: right drum, on time, early or late.</p>
      <p>First, teach it what your kit sounds like. This takes about 2 minutes and you only do it once.</p>
      <a class="btn primary" href="#/ear" data-act="ear-from-along">Teach it my kit</a>
      <p class="muted small">Optional. The course works the same without it.</p></section>`, { header: topbar('Play along', { back }) });
  }
  const pat = patternOf(v);
  const exp = expectedHits(pat);
  const rows = ROW_ORDER.filter((r) => exp.some((e) => e.voice === r));
  const labels = D.Audio.countLabels(pat.sub, pat.steps);
  const key = L.exerciseKey(v), bpm = L.tempoFor(D.getS(), key);
  const learned = Object.keys(kit.drums || {});
  const lanes = `<div class="lanes" style="--n:${pat.steps}">
    <span class="lane-name"></span>${labels.map((x, i) => `<span class="lane-count" data-col="${i}">${x}</span>`).join('')}
    ${rows.map((r) => `<span class="lane-name">${ROW_NAME[r]}</span>${labels.map((_, i) => `<span class="cell${exp.some((e) => e.voice === r && e.step === i) ? ' due' : ''}" id="al-${r}-${i}" data-col="${i}"></span>`).join('')}`).join('')}
  </div>`;
  return shell('', `<section class="along">
    <h1 class="h2">${esc(v.cap)}</h1>
    <figure class="vis ${v.kind}"><div class="paper"><img src="content/${v.src}" alt="${esc(v.cap)}" style="aspect-ratio:${(1 / v.aspect).toFixed(4)}"></div></figure>
    ${lanes}
    <p class="along-msg" id="al-msg" aria-live="polite">${learned.length ? 'Tap Start. You\'ll hear 4 clicks, then play along.' : 'Timing only: your kit\'s drums haven\'t been taught, so any drum counts.'}</p>
    <div class="along-stats"><span>Clean bars <b id="al-clean">0</b></span><span>In a row <b id="al-streak">0</b></span><span>Best <b id="al-best">0</b></span></div>
    <div class="player">
      <button class="play-btn" id="al-go" data-act="al-go" aria-label="Start playing along">${ICON.mic}<span>Start</span></button>
      <span class="tempo" role="group" aria-label="Tempo">
        <button class="step-btn" data-act="al-bpm" data-d="-5" aria-label="5 BPM slower">−</button>
        <span class="bpm"><b id="al-bpm">${bpm}</b> BPM<small>click speed</small></span>
        <button class="step-btn" data-act="al-bpm" data-d="5" aria-label="5 BPM faster">+</button>
      </span></div>
    ${meter()}
    <p class="along-sum" id="al-sum"></p>
    <p class="muted small">${esc(kitTips())} A clean bar = every hit on the right drum within 80 ms, nothing extra. <a href="#/ear" data-act="ear-from-along">Set up your kit again</a></p>
  </section>`, { header: topbar('Play along', { back }) });
}

function stopAlong(showSummary = true) {
  const r = along.run;
  if (!r) return;
  along.run = null;
  clearInterval(r.timer); cancelAnimationFrame(r.raf);
  Listen.stop();
  const btn = $('al-go');
  if (btn) { btn.classList.remove('on'); btn.innerHTML = `${D.ICON.mic}<span>Start</span>`; btn.setAttribute('aria-label', 'Start playing along'); }
  if (showSummary) {
    const s = r.scorer.summary();
    const el = $('al-sum');
    if (el && s.bars) el.textContent = `${s.bars} bar${s.bars === 1 ? '' : 's'} played · ${s.clean} clean · best run ${s.best} · ${Math.round(s.accuracy * 100)}% of hits right. ${tendency(s)}`;
  }
}

async function startAlong() {
  const v = visFor(along.vid), kit = Listen.loadKit();
  if (!v || !kit) return;
  stopAlong(false);
  const pat = patternOf(v);
  const bpm = Number($('al-bpm').textContent);
  const learned = Object.keys(kit.drums || {});
  const model = { drums: kit.drums || {}, click: null };
  const r = { kit, model, learned, onsets: 0 };
  try { await Listen.start({ noise: kit.noise, onOnset: (o) => alongOnset(r, o), onLevel: showLevel }); } catch (e) { D.toast(e.message); return; }
  along.run = r;
  const beat = 60 / bpm, stepDur = beat / pat.sub, t0 = Listen.now() + 0.4;
  r.start = t0 + 4 * beat; r.stepDur = stepDur; r.steps = pat.steps; r.beat = beat;
  r.scorer = new Scorer({ pattern: pat, stepDur, start: r.start, learned: learned.length ? learned : null });
  r.nextClick = 0; // index of the next beat to schedule (0-3 = count-in)
  r.shownBar = -1; r.col = -1;
  const sched = () => {
    while (t0 + r.nextClick * beat < Listen.now() + 0.15) {
      const i = r.nextClick++;
      D.Audio.clickAt(t0 + i * beat, i % 4 === 0);
    }
  };
  sched();
  r.timer = setInterval(() => {
    sched();
    // judge misses once the microphone has caught up (hits are reported ~80 ms after they happen)
    const heardUpTo = Listen.micTime() - kit.offset - 0.1;
    for (const b of r.scorer.tick(heardUpTo)) barDone(r, b);
    markMisses(r);
  }, 25);
  const frame = () => {
    if (along.run !== r) return;
    const now = Listen.now();
    const msg = $('al-msg');
    if (now < r.start) { if (msg) msg.textContent = `Get ready… ${Math.min(4, Math.floor((now - t0) / beat) + 1)}`; }
    else if (r.col === -1 && msg) msg.textContent = 'Play!';
    const pos = (now - r.start) / stepDur;
    const bar = Math.floor(pos / r.steps), col = pos >= 0 ? Math.floor(pos) % r.steps : -1;
    if (bar !== r.shownBar && pos >= 0) { r.shownBar = bar; clearCells(); }
    if (col !== r.col) {
      document.querySelectorAll('.lanes [data-col].now').forEach((e) => e.classList.remove('now'));
      if (col >= 0) document.querySelectorAll(`.lanes [data-col="${col}"]`).forEach((e) => e.classList.add('now'));
      r.col = col;
    }
    r.raf = requestAnimationFrame(frame);
  };
  r.raf = requestAnimationFrame(frame);
  const btn = $('al-go');
  btn.classList.add('on'); btn.innerHTML = `${D.ICON.stop}<span>Stop</span>`; btn.setAttribute('aria-label', 'Stop');
  $('al-sum').textContent = '';
}

function clearCells() {
  document.querySelectorAll('.lanes .cell').forEach((e) => { e.className = e.className.replace(/ (good|early|late|wrong|miss)/g, ''); e.textContent = ''; });
}

function alongOnset(r, o) {
  if (along.run !== r || isClick(o, r.kit)) return;
  const t = o.t - r.kit.offset;
  let drums = null;
  if (r.learned.length) drums = classify(o.feat, r.model, r.scorer.dueAt(t), o.mask).drums.filter((d) => d !== 'click');
  const fb = r.scorer.hit({ t, drums });
  if (!fb) return;
  const msg = $('al-msg');
  for (const f of fb) {
    if (f.inst) {
      const cell = $(`al-${f.inst.voice}-${f.inst.step}`);
      if (cell && f.inst.bar === r.shownBar) { cell.classList.add(f.kind); cell.textContent = { good: '✓', early: '‹', late: '›', wrong: '✗' }[f.kind] || ''; }
    }
  }
  const main = fb.find((f) => f.kind === 'wrong') || fb.find((f) => f.kind === 'extra') || fb[0];
  if (!msg || !main) return;
  const nm = (d) => ROW_NAME[d] || 'Drum';
  const ms = (f) => Math.round(Math.abs(f.inst.err) * 1000);
  msg.className = `along-msg ${main.kind}`;
  msg.textContent = main.kind === 'good' ? `${nm(main.inst.voice)}: on time`
    : main.kind === 'early' ? `${nm(main.inst.voice)}: ${ms(main)} ms early`
    : main.kind === 'late' ? `${nm(main.inst.voice)}: ${ms(main)} ms late`
    : main.kind === 'wrong' ? `Heard ${nm(main.inst.heard)}, expected ${nm(main.inst.voice)}`
    : `Extra hit${main.heard ? ` (${nm(main.heard)})` : ''}: nothing was due then`;
}

// Hits that never came: shown as soon as their moment has passed.
function markMisses(r) {
  for (const i of r.scorer.inst) {
    if (i.bar !== r.shownBar || i.res !== 'miss' || i.shown) continue;
    i.shown = true;
    const c = $(`al-${i.voice}-${i.step}`);
    if (c) { c.classList.add('miss'); c.textContent = '•'; }
  }
}

function barDone(r) {
  const s = r.scorer.summary();
  const set = (id, x) => { const e = $(id); if (e) e.textContent = String(x); };
  set('al-clean', s.clean); set('al-streak', s.streak); set('al-best', s.best);
}

// ---------------------------------------------------------------- actions

function onClick(e) {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  switch (el.dataset.act) {
    case 'ear-go': setupStart(); break;
    case 'ear-skip': clearTimeout(setup.timer); nextDrum(); break;
    case 'ear-redo': setup.hits = []; setup.msg = ''; rerender(); break;
    case 'ear-timing': timingRun(); break;
    case 'ear-timing-skip': finishSetup(); break;
    case 'ear-done': Listen.stop(); setup.step = 'intro'; break;
    case 'ear-from-along': setup.ret = location.hash; setup.step = 'intro'; break;
    case 'al-go': if (along.run) stopAlong(); else startAlong(); break;
    case 'along-open': along.ret = location.hash; break;
    case 'al-bpm': {
      const v = visFor(along.vid); if (!v) break;
      const key = D.L.exerciseKey(v);
      const next = Math.min(D.L.BPM_RANGE[1], Math.max(D.L.BPM_RANGE[0], Number($('al-bpm').textContent) + Number(el.dataset.d)));
      D.commit(D.L.setTempo(D.getS(), key, next));
      $('al-bpm').textContent = String(next);
      if (along.run) startAlong();
      break;
    }
  }
}
