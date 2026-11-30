// Drum 90: app shell, router and screens.
import * as L from './logic.js';
import * as Store from './store.js';
import * as Audio from './audio.js';
import { GUIDE, REFRESHER } from './guide.js';
import * as Sync from './sync.js';

export const VERSION = '0.1.0';

let S = Store.load();
let DATA = null, KIT = {}, VIS = new Map();
const quiz = { step: 0, answers: [] };
const $app = document.getElementById('app');

// ---------- utilities

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
function commit(next) {
  S = next; S.updatedAt = Date.now();
  if (!Store.save(S)) toast("Couldn't save on this device. Export your progress to keep it.");
  Sync.scheduleSync(getS, applyRemote);
}
const getS = () => S;
// Progress arriving from another device: save it, and redraw unless the person is typing or mid-quiz.
function applyRemote(next) {
  S = next; Store.save(S);
  const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (!typing && !location.hash.startsWith('#/start')) render();
}
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.tm); toast.tm = setTimeout(() => (t.hidden = true), 4000);
}

const ICON = {
  today: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2" class="fill"/></svg>',
  plan: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" class="fill"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" class="fill"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',
  guide: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3 5.5 5.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M8 5.5v13l11-6.5z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="fill" x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
};

// ---------- content

async function loadContent() {
  const [d, k] = await Promise.all([fetch('content/lessons.json').then((r) => r.json()), fetch('content/kit_general.json').then((r) => r.json())]);
  DATA = d; KIT = k;
  for (const l of DATA.lessons) for (const v of L.lessonVisuals(l)) if (!VIS.has(v.src)) VIS.set(v.src, v);
  for (const v of DATA.rhythms) VIS.set(v.src, v);
}

// Lesson text adjusted for the person's kit (TD-1 users see the Coach and button steps).
function lesson(day) {
  const raw = DATA.lessons[day - 1];
  if (!raw) return null;
  if (S.settings.kit === 'td1' || !S.settings.kit) return raw;
  const l = { ...raw, learn: [...raw.learn], play: [...raw.play], check: [...raw.check] };
  for (const [key, val] of Object.entries(KIT)) {
    const [d, sec, i] = key.split(':');
    if (Number(d) !== day) continue;
    if (sec === 'learn' || sec === 'play') l[sec][Number(i)] = val;
    else l[sec] = val;
  }
  return l;
}

// ---------- shared pieces

function shell(tab, inner, { header = '' } = {}) {
  const t = (id, label, href) => `<a href="${href}" class="tab${tab === id ? ' on' : ''}" ${tab === id ? 'aria-current="page"' : ''}>${ICON[id]}<span>${label}</span></a>`;
  return `${header}<main class="page" id="main" tabindex="-1">${inner}</main>
  <nav class="tabs" aria-label="Main">${t('today', 'Today', '#/today')}${t('plan', 'Plan', '#/plan')}${t('guide', 'Guide', '#/guide')}</nav>`;
}

function topbar(title, { back = null, gear = false } = {}) {
  return `<header class="top">${back ? `<a class="icon-btn" href="${back}" aria-label="Back">${ICON.back}</a>` : '<span class="brand">DRUM<b>90</b></span>'}
  <h1 class="top-title">${title}</h1>${gear ? `<a class="icon-btn" href="#/settings" aria-label="Settings">${ICON.gear}</a>` : '<span class="icon-btn ghost"></span>'}</header>`;
}

function statusOf(day) {
  const r = L.dayRec(S, day);
  if (day === S.current && !L.isDone(r)) return 'current ' + r.status;
  return r.status;
}

const STATUS_TEXT = { todo: 'not started', passed: 'passed', flagged: 'moved on, flagged for Day 86', repeat: 'repeat', split: 'part 2 to do', in_progress: 'in progress', skipped: 'skipped' };

function pads(from = 1, to = 90, compact = false) {
  let out = `<div class="pads${compact ? ' compact' : ''}">`;
  for (let d = from; d <= to; d++) {
    const l = DATA.lessons[d - 1];
    const r = L.dayRec(S, d);
    const st = statusOf(d);
    const label = `Day ${d}, ${l.type === 'Full' ? 'full' : l.type.toLowerCase()} day, ${STATUS_TEXT[r.status] || r.status}${st.startsWith('current') ? ', today' : ''}`;
    out += `<a class="pad t-${l.type.toLowerCase()} ${st}${r.tooHard ? ' hard' : ''}" href="#/lesson/${d}" aria-label="${label}"><span class="led"></span><span class="n">${d}</span></a>`;
  }
  return out + '</div>';
}

function legend() {
  return `<ul class="legend" aria-label="Key">
  <li><span class="pad mini passed t-full"></span>Full day passed</li>
  <li><span class="pad mini passed t-light"></span>Review day passed</li>
  <li><span class="pad mini passed t-test"></span>Test passed</li>
  <li><span class="pad mini current todo t-full"></span>Today</li>
  <li><span class="pad mini repeat t-full"></span>Repeat / part 2</li>
  <li><span class="pad mini flagged t-full"></span>Flagged for Day 86</li>
  <li><span class="pad mini skipped t-full"></span>Skipped</li></ul>`;
}

function figure(v, i, { bpm = null, playable = true } = {}) {
  if (!v) return '';
  const canPlay = playable && v.audio && Audio.audioSupported();
  const id = `p${i}`;
  let counts = '';
  if (canPlay) {
    const pat = Audio.patternFor(v);
    const lab = Audio.countLabels(pat.sub, pat.steps);
    counts = `<div class="counts" id="${id}-c" aria-hidden="true" style="--n:${lab.length}">${lab.map((x, j) => `<span data-s="${j}" class="${/^\d$/.test(x) ? 'b' : x.length > 2 ? 'w' : ''}">${x}</span>`).join('')}</div>`;
  }
  const t = bpm ?? (v.audio ? L.tempoFor(S, L.exerciseKey(v)) : null);
  return `<figure class="vis ${v.kind}">
    <div class="paper">${v.kind === 'diag' ? `<a href="content/${v.src}" target="_blank" rel="noopener" aria-label="Open full size: ${esc(v.cap)}">` : ''}<img src="content/${v.src}" alt="${esc(v.cap)}" style="aspect-ratio:${(1 / v.aspect).toFixed(4)}" loading="lazy">${v.kind === 'diag' ? '</a>' : ''}</div>
    <figcaption>${esc(v.cap)}${v.kind === 'diag' ? ' <span class="zoom">Tap to enlarge</span>' : ''}</figcaption>
    ${canPlay ? `<div class="player">
      <button class="play-btn" data-act="play" data-src="${v.src}" data-bpm="${t}" data-id="${id}" aria-label="Hear it at ${t} BPM">${ICON.play}<span>Hear it</span></button>
      <span class="bpm"><b>${t}</b> BPM<small>set your metronome</small></span></div>${counts}` : ''}
  </figure>`;
}

function stepList(items, day, sec) {
  const r = L.dayRec(S, day);
  return `<ol class="steps">${items.map((t, i) => {
    const on = !!r.steps[sec + i];
    return `<li><button class="step${on ? ' on' : ''}" data-act="step" data-sec="${sec}" data-i="${i}" aria-pressed="${on}"><span class="tick">${ICON.check}</span><span class="num">${i + 1}</span><span class="txt">${esc(t)}</span></button></li>`;
  }).join('')}</ol>`;
}

// ---------- screens: onboarding

const QUESTIONS = [
  { q: 'Have you played drums before?', opts: ['Never', 'A little', 'Yes, regularly'] },
  { q: 'Can you play this beat steadily at 70 BPM?', vis: 'vis/v019.svg', bpm: 70, note: 'Rhythm 1: hi-hat on every count, snare on 2 and 4, kick on 1 and 3.', opts: ['No', 'Slowly', 'Yes'] },
  { q: 'Can you read this bar?', vis: 'vis/v033.svg', bpm: 60, note: 'Eighth notes and rests (gaps of silence).', opts: ['No', 'Some of it', 'Yes'] },
  { q: 'Can you play a fill that lands on the crash on 1, and sixteenth notes?', vis: 'vis/v054.svg', bpm: 60, note: 'A sixteenth-note fill around the drums, landing on crash + kick.', opts: ['Neither', 'Fills only', 'Both'] },
];

function viewStart() {
  const step = quiz.step;
  if (step === 0) {
    return `<main class="page onboard" id="main" tabindex="-1">
      <div class="hero-mark" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<span class="${[0, 4, 6, 8, 12, 13, 14].includes(i) ? 'lit' : ''}"></span>`).join('')}</div>
      <h1 class="display">Drum 90</h1>
      <p class="lead">90 days of short, complete lessons that take you from never having played to roughly a first drum exam (RSL Debut / Trinity Initial).</p>
      <ul class="bullets"><li>One lesson a day: learn it, play it, tick how it went.</li><li>Tap any bar to hear it.</li><li>Works offline. Your progress stays on this device.</li></ul>
      <button class="btn primary big" data-act="quiz-next">Get started</button>
      ${Sync.configured ? '<a class="btn secondary big" href="#/signin">I already use Drum 90: sign in</a>' : ''}
      <label class="btn quiet file">Restore a backup<input type="file" accept="application/json,.json" data-act="import" hidden></label>
    </main>`;
  }
  if (step === 1) {
    const k = S.settings.kit;
    const opt = (v, t, d) => `<button class="choice${k === v ? ' on' : ''}" data-act="kit" data-v="${v}" aria-pressed="${k === v}"><b>${t}</b><small>${d}</small></button>`;
    return `<main class="page onboard" id="main" tabindex="-1">${dots(step)}
      <h1 class="h1">Which kit do you play?</h1>
      <p class="muted">Some steps use the Roland TD-1's Coach games and buttons. Other kits get general steps.</p>
      <div class="choices">${opt('td1', 'Roland TD-1', 'Electronic kit with Coach mode')}${opt('ekit', 'Another electronic kit', 'Any brand')}${opt('acoustic', 'Acoustic kit or practice pad', 'No module')}</div>
    </main>`;
  }
  if (step >= 2 && step <= 5) {
    const qi = step - 2, Q = QUESTIONS[qi];
    const v = Q.vis ? VIS.get(Q.vis) : null;
    return `<main class="page onboard" id="main" tabindex="-1">${dots(step)}
      <p class="eyebrow">Question ${qi + 1} of 4</p>
      <h1 class="h1">${esc(Q.q)}</h1>
      ${v ? figure(v, 'q', { bpm: Q.bpm }) : ''}${Q.note ? `<p class="muted small">${esc(Q.note)}</p>` : ''}
      <div class="choices row">${Q.opts.map((o, i) => `<button class="choice" data-act="answer" data-v="${i}"><b>${o}</b></button>`).join('')}</div>
      <button class="btn quiet" data-act="quiz-back">Back</button>
    </main>`;
  }
  // result
  const start = L.placementDay(quiz.answers);
  const l = DATA.lessons[start - 1];
  const why = { 1: 'We\'ll start from the very beginning: setting up the kit and holding the sticks.', 8: 'You can already keep a slow beat, so you start with eighth notes.', 15: 'You can play a beat and read some notation, so you start with the four strokes.', 29: 'You can play beats, read and play fills, so you start with sixteenth notes.' }[start];
  return `<main class="page onboard" id="main" tabindex="-1">${dots(6)}
    <p class="eyebrow">Your starting point</p>
    <h1 class="display">Day ${start}</h1>
    <p class="lead">${why}</p>
    <div class="card"><p class="label">Learn</p><p class="strong">${esc(l.learn_title)}</p><p class="label">Play</p><p class="strong">${esc(l.play_title)}</p></div>
    ${start > 1 ? `<p class="muted small">Days 1–${start - 1} are marked skipped. You can open any of them at any time.${L.needsRefresher(start) ? ' First, a 5-minute refresher on setup, grip and safety.' : ''}</p>` : ''}
    <button class="btn primary big" data-act="place" data-v="${start}">Start at Day ${start}</button>
    ${start > 1 ? '<button class="btn quiet" data-act="place" data-v="1">Start at Day 1 instead</button>' : ''}
  </main>`;
}

function dots(step) {
  return `<div class="dots" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map((i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}</div>`;
}

function viewRefresher() {
  const start = S.current;
  return shell('today', `
    <p class="eyebrow">5-minute refresher</p>
    <h1 class="h1">Setup, grip and safety</h1>
    <p class="muted">You skipped Days 1–2. Check these before Day ${start}.</p>
    ${REFRESHER.map((sec, si) => `<section class="block"><h2 class="h2">${sec.title}</h2>${sec.vis ? figure(VIS.get(sec.vis), 'r' + si, { playable: false }) : ''}<ul class="bullets">${sec.lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}
    <button class="btn primary big" data-act="refresher-done">Done: go to Day ${start}</button>
    <p class="muted small center">Want the full version? <a href="#/lesson/1">Day 1</a> and <a href="#/lesson/2">Day 2</a> are always open.</p>`, { header: topbar('Refresher', { back: '#/today' }) });
}

// ---------- Today

function viewToday() {
  if (L.isComplete(S)) {
    return shell('today', `<section class="hero done"><p class="eyebrow">Day 90 of 90</p><h1 class="display">You did it.</h1>
      <p class="lead">All 90 days complete. Compare your Day 7 and Day 90 videos, then book that exam.</p>
      <a class="btn primary big" href="#/plan">See your plan</a></section>${pads(1, 90, true)}`, { header: topbar('Today', { gear: true }) });
  }
  const d = S.current, l = lesson(d), r = L.dayRec(S, d);
  const plan = L.dayPlan(d, l.type, S.settings.short);
  const inProg = r.status === 'in_progress' && r.block;
  const done = L.doneToday(S) && !inProg;
  const tag = L.dayLabel(r);
  const typeName = { Full: 'Full day', Light: 'Review day', Test: 'Test day' }[l.type];
  const refresher = !S.refresherDone;
  const short = S.settings.short;
  return shell('today', `
    <section class="hero">
      <p class="eyebrow">Day <b>${d}</b> of 90${tag ? ` · <span class="tag">${tag}</span>` : ''}</p>
      <div class="meta"><span class="chip t-${l.type.toLowerCase()}">${typeName}</span><span class="chip">${plan.minutes} min</span></div>
      <div class="titles">
        <p class="label">Learn</p><p class="title">${esc(l.learn_title)}</p>
        <p class="label">Play</p><p class="title">${esc(l.play_title)}</p>
      </div>
      ${done ? `<p class="done-note">${ICON.check} Done for today. Rest is part of practice.</p>` : ''}
      ${refresher ? '<a class="btn primary big" href="#/refresher">Start with the 5-minute refresher</a>'
        : `<button class="btn ${done ? 'secondary' : 'primary'} big" data-act="start" data-day="${d}">${inProg ? `Continue (${r.block === 'learn' ? 'Learn' : r.block === 'play' ? 'Play' : 'Check-in'})` : done ? `Start Day ${d} early` : 'Start'}</button>`}
      <label class="switch"><input type="checkbox" data-act="short" ${short ? 'checked' : ''}><span class="track"></span><span>Only 30 minutes?<small>${short ? 'Warm-up 5 · Learn 10 · Play 10 · Log 5' : 'Use the short version of today'}</small></span></label>
    </section>
    <section class="block">
      <div class="row-head"><h2 class="h2">Your 90 days</h2><a class="link" href="#/plan">Plan ${ICON.chev}</a></div>
      ${pads(1, 90, true)}
    </section>`, { header: topbar('Today', { gear: true }) });
}

// ---------- Lesson

function viewLesson(day) {
  const l = lesson(day);
  if (!l) return viewNotFound();
  const r = L.dayRec(S, day);
  const block = r.block && r.status !== 'todo' && r.status !== 'skipped' ? r.block : 'learn';
  const plan = L.dayPlan(day, l.type, S.settings.short);
  const seg = (b, t, n) => `<button class="seg${block === b ? ' on' : ''}" data-act="block" data-b="${b}" ${block === b ? 'aria-current="step"' : ''}><span>${n}</span>${t}</button>`;
  const head = `<div class="lesson-head">
    <p class="eyebrow">Day ${day} · ${{ Full: 'Full day', Light: 'Review day', Test: 'Test day' }[l.type]} · ${plan.minutes} min${L.dayLabel(r) ? ` · <span class="tag">${L.dayLabel(r)}</span>` : ''}</p>
    ${block !== 'result' ? `<nav class="segs" aria-label="Lesson steps">${seg('learn', 'Learn', 1)}${seg('play', 'Play', 2)}${seg('feedback', 'Check-in', 3)}</nav>` : ''}
  </div>`;
  let body = '';
  if (block === 'learn') body = learnBlock(l, r, plan);
  else if (block === 'play') body = playBlock(l);
  else if (block === 'feedback') body = feedbackBlock(l, r);
  else body = resultBlock(l, r);
  return shell('today', head + body, { header: topbar(`Day ${day}`, { back: '#/today' }) });
}

function learnBlock(l, r, plan) {
  const vis = (l.vis.learn || []).map((v, i) => figure(v, 'l' + i)).join('');
  const weak = (l.day === 86 || l.day === 88) ? weakCard() : '';
  return `
    <details class="plan-card"><summary>Today's plan: ${plan.minutes} min <small>Take a 5-minute break every 25–30 min</small></summary>
      <ol class="blocks">${plan.blocks.map((b) => `<li><b>${b.name}</b><span>${b.min} min</span>${b.text ? `<small>${esc(b.text)}</small>` : ''}</li>`).join('')}</ol></details>
    <p class="warm">Warm-up first (${plan.blocks[0].min} min): 20 full strokes per hand, then singles at 60 BPM.</p>
    <h2 class="h1">${esc(l.learn_title)}</h2>
    ${weak}
    ${stepList(l.learn, l.day, 'learn')}
    ${vis}
    <section class="check-q"><p class="label">Check</p><p class="strong">${esc(l.check[0])}</p>
      ${r.checkShown ? `<p class="answer">${esc(l.check[1])}</p>` : '<button class="btn secondary" data-act="reveal">Show answer</button>'}</section>
    <button class="btn primary big" data-act="block" data-b="play">Next: Play</button>`;
}

function weakCard() {
  const w = L.weakSpots(S);
  return `<section class="card weak"><p class="label">Your weak spots</p>${w.length ? `<ul class="links">${w.map((x) => `<li><a href="#/lesson/${x.day}">Day ${x.day}: ${esc(DATA.lessons[x.day - 1].learn_title)}</a><small>${[x.flagged ? 'not passed' : '', x.tooHard ? 'too hard' : ''].filter(Boolean).join(', ')}</small></li>`).join('')}</ul>` : '<p class="muted small">Nothing flagged so far. Use your mock exam video to pick the 3 weakest items.</p>'}</section>`;
}

function playBlock(l) {
  const vis = (l.vis.play || []).map((v, i) => figure(v, 'y' + i)).join('');
  return `
    <h2 class="h1">${esc(l.play_title)}</h2>
    ${l.type === 'Test' ? '<p class="note">Test day: record a video of yourself. You\'ll compare it later.</p>' : ''}
    ${vis}
    ${stepList(l.play, l.day, 'play')}
    <section class="card pass"><p class="label">Pass</p><p>${esc(l.pass_)}</p></section>
    <section class="card mistake"><p class="label">Common mistake</p><p>${esc(l.mistake)}</p></section>
    <button class="btn primary big" data-act="block" data-b="feedback">Done: how did it go?</button>
    <p class="src">Sources: ${esc(l.src)}</p>`;
}

const FB_ROWS = [
  ['difficulty', 'Difficulty', [['easy', 'Too easy'], ['right', 'Just right'], ['hard', 'Too hard']]],
  ['instructions', 'Instructions', [['clear', 'Clear'], ['more', 'Needed more']]],
  ['time', 'Time', [['enough', 'Enough'], ['more', 'Needed more time']]],
];

function feedbackBlock(l, r) {
  const fb = r.draftFb || {};
  const complete = FB_ROWS.every(([k]) => fb[k]);
  return `
    <h2 class="h1">How did it go?</h2>
    <p class="muted">Tick one in each row.</p>
    <form class="fb" data-form="fb">
      ${FB_ROWS.map(([k, t, opts]) => `<fieldset><legend>${t}</legend><div class="opts">${opts.map(([v, lab]) => `<label class="opt"><input type="radio" name="${k}" value="${v}" ${fb[k] === v ? 'checked' : ''}><span>${lab}</span></label>`).join('')}</div></fieldset>`).join('')}
      ${fb.instructions === 'more' ? `<label class="field"><span>Which step was unclear? (optional)</span><input type="text" name="note" maxlength="200" value="${esc(fb.note || '')}" placeholder="e.g. Play step 3"></label>` : ''}
    </form>
    <section class="card pass"><p class="label">Did you pass?</p><p>${esc(l.pass_)}</p></section>
    <div class="two">
      <button class="btn primary big" data-act="finish" data-v="passed" ${complete ? '' : 'disabled'}>Passed</button>
      <button class="btn secondary big" data-act="finish" data-v="notyet" ${complete ? '' : 'disabled'}>Not yet</button>
    </div>
    ${complete ? '' : '<p class="muted small center">Answer all three rows first.</p>'}`;
}

let lastAdvice = null;

function resultBlock(l, r) {
  const adv = lastAdvice && lastAdvice.day === l.day ? lastAdvice.list : null;
  const passed = r.status === 'passed';
  const next = S.current <= 90 ? DATA.lessons[S.current - 1] : null;
  const msg = {
    passed: () => `<p>Passed. Next time this exercise starts 5 BPM faster.</p>`,
    easy: (a) => `<p>Too easy: the tempo goes up 5 BPM next time. Want to start Day ${a.next} now?</p><a class="btn secondary" data-act="start" data-day="${a.next}" href="#">Start Day ${a.next} now</a>`,
    hardPassed: () => `<p>Passed, but it felt hard, so the tempo stays the same next time. Raise it once it feels comfortable.</p>`,
    repeat: (a) => `<p>Not yet. Repeat this lesson tomorrow (repeat ${a.repeat} of ${a.of}).</p>`,
    slower: (a) => `<p>Too hard: repeat it tomorrow 10 BPM slower (repeat ${a.repeat} of ${a.of}).</p>`,
    split: () => `<p>Needed more time: finish this lesson tomorrow as part 2. This doesn't count as a repeat.</p>`,
    flagged: () => `<p>Moving on. This lesson is flagged for Day 86, the weak-spot day.</p>`,
    guide: (a) => `<p>${a.note ? `You noted: "${esc(a.note)}". ` : ''}Reread the Guide, then watch a free video on that topic.</p><a class="btn secondary" href="#/guide">Open the Guide</a>`,
    thirty: () => `<p>Three sessions running you needed more time. Try 30-minute days for a while?</p><button class="btn secondary" data-act="thirty-on">Use 30-minute days</button>`,
    moveBack: (a) => `<p>Two lessons this week felt too hard. Move back to Day ${a.to}? Nothing you've passed is lost.</p><button class="btn secondary" data-act="move-back">Move back to Day ${a.to}</button>`,
  };
  return `<section class="result ${passed ? 'ok' : 'again'}">
      <div class="big-mark" aria-hidden="true">${passed ? ICON.check : '↻'}</div>
      <h2 class="display">${passed ? 'Passed' : r.status === 'flagged' ? 'Moving on' : 'Not yet'}</h2>
      ${adv ? adv.map((a) => `<div class="advice">${msg[a.kind] ? msg[a.kind](a) : ''}</div>`).join('') : `<p class="muted">${passed ? 'You passed this lesson.' : 'Saved.'}</p>`}
    </section>
    ${next ? `<section class="card"><p class="label">Next: Day ${S.current}</p><p class="strong">${esc(next.learn_title)}</p></section>` : ''}
    <a class="btn primary big" href="#/today">Back to Today</a>
    <button class="btn quiet" data-act="block" data-b="learn">Go through this lesson again</button>`;
}

// ---------- Plan

function viewPlan() {
  const sm = L.summary(S, DATA.lessons);
  const tempos = Object.entries(S.tempos).filter(([, t]) => t.best > 0).map(([k, t]) => ({ k, ...t }))
    .sort((a, b) => (b.day || 0) - (a.day || 0));
  const capFor = (k) => { for (const v of VIS.values()) if (L.exerciseKey(v) === k) return v.cap; return 'Exercise'; };
  return shell('plan', `
    <div class="stats">
      <div><b>${sm.passed}</b><span>days passed</span></div>
      <div><b>${sm.testsPassed}/${sm.tests}</b><span>tests passed</span></div>
      <div><b>${Math.min(S.current, 90)}</b><span>today</span></div>
    </div>
    ${L.PHASES.map((p) => `<section class="block"><h2 class="h2">${p.title}</h2><p class="muted small">Days ${p.from}–${p.to}</p>${pads(p.from, p.to)}</section>`).join('')}
    ${legend()}
    <section class="block"><h2 class="h2">Marked too hard or not passed</h2>
      ${sm.weak.length ? `<ul class="links">${sm.weak.map((x) => `<li><a href="#/lesson/${x.day}">Day ${x.day}: ${esc(DATA.lessons[x.day - 1].learn_title)}</a><small>${[x.flagged ? 'flagged for Day 86' : '', x.tooHard ? 'too hard' : ''].filter(Boolean).join(', ')}</small></li>`).join('')}</ul>` : '<p class="muted small">None yet.</p>'}
    </section>
    <section class="block"><h2 class="h2">Best tempos</h2>
      ${tempos.length ? tempoList(tempos.slice(0, 8), capFor) + (tempos.length > 8 ? `<details class="plan-card"><summary>Show all ${tempos.length}</summary>${tempoList(tempos.slice(8), capFor)}</details>` : '') : '<p class="muted small">Pass an exercise to record its tempo.</p>'}
    </section>`, { header: topbar('Plan', { gear: true }) });
}

function tempoList(list, capFor) {
  return `<ul class="tempos">${list.map((t) => `<li><span>${esc(capFor(t.k))}${t.day ? `<small>Day ${t.day}</small>` : ''}</span><b>${t.best}<small> BPM</small></b></li>`).join('')}</ul>`;
}

// ---------- Guide

function viewGuide(id) {
  if (!id) {
    return shell('guide', `<ul class="menu">${GUIDE.map((g) => `<li><a href="#/guide/${g.id}"><span><b>${g.title}</b><small>${g.sub}</small></span>${ICON.chev}</a></li>`).join('')}</ul>`, { header: topbar('Guide', { gear: true }) });
  }
  const g = GUIDE.find((x) => x.id === id);
  if (!g) return viewNotFound();
  let n = 0;
  const part = ([kind, a, b]) => {
    switch (kind) {
      case 'p': return `<p>${esc(a)}</p>`;
      case 'h': return `<h2 class="h2">${esc(a)}</h2>`;
      case 'list': return `<ul class="bullets">${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      case 'steps': return `<ol class="plain">${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
      case 'vis': { const v = VIS.get(a); return v ? figure({ ...v, cap: b || v.cap }, 'g' + n++) : ''; }
      case 'grid': return `<div class="grid-wrap"><table class="grid"><thead><tr><th></th>${a.count.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${a.rows.map(([name, steps, ch]) => `<tr><th>${name}</th>${a.count.map((_, i) => `<td>${steps.includes(i) ? ch : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      case 'count': return `<div class="count-chart">${a.map(([name, sub, note]) => `<div class="crow"><p><b>${name}</b><small>${note}</small></p><div class="cells" style="--n:${4 * sub}">${Audio.countLabels(sub, 4 * sub).map((x) => `<span class="${/^\d$/.test(x) ? 'b' : x.length > 2 ? 'w' : ''}">${x}</span>`).join('')}</div></div>`).join('')}</div>`;
      case 'sticks': return `<div class="sticks">${a.map(([name, s]) => `<div><b>${name}</b><span>${s.split(' ').map((x) => `<i class="${x === 'R' ? 'r' : 'l'}">${x}</i>`).join('')}</span></div>`).join('')}</div>`;
      case 'rhythms': return DATA.rhythms.map((v) => figure(v, 'g' + n++, { bpm: L.tempoFor(S, L.exerciseKey(v)) })).join('');
      case 'blocks': return `<ol class="blocks">${L.FULL_DAY_BLOCKS.map(([nm, m, t]) => `<li><b>${nm}</b><span>${m} min</span>${t ? `<small>${esc(t)}</small>` : ''}</li>`).join('')}</ol>`;
      case 'sources': {
        const all = new Set();
        for (const l of DATA.lessons) for (const s of l.src.split(';')) all.add(s.trim());
        return `<details class="plan-card"><summary>All sources cited in the lessons (${all.size})</summary><ul class="bullets small">${[...all].sort().map((s) => `<li>${esc(s)}</li>`).join('')}</ul></details>`;
      }
      case 'links': return `<ul class="links">${a.map(([href, t]) => `<li><a href="${href}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul>`;
      default: return '';
    }
  };
  return shell('guide', `<h1 class="h1">${g.title}</h1>${g.body.map(part).join('')}`, { header: topbar('Guide', { back: '#/guide' }) });
}

// ---------- Sign in / sync

const auth = { email: '', sent: false, busy: false, error: '' };
const G_LOGO = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

function signInBlock() {
  return `<div class="signin">
    <button class="btn google big" data-act="google">${G_LOGO}<span>Continue with Google</span></button>
    ${Sync.EMAIL_MODE === 'off' ? '' : `<details class="code-signin" ${auth.sent || auth.email ? 'open' : ''}><summary>Or sign in with ${Sync.EMAIL_MODE === 'code' ? 'a code' : 'a link'} sent to your email</summary>
      ${!auth.sent
        ? `<label class="field"><span>Email</span><input id="auth-email" type="email" autocomplete="email" inputmode="email" value="${esc(auth.email)}" placeholder="you@example.com"></label>
           <button class="btn secondary" data-act="send-code" ${auth.busy ? 'disabled' : ''}>Send me ${Sync.EMAIL_MODE === 'code' ? 'a code' : 'a sign-in link'}</button>`
        : Sync.EMAIL_MODE === 'link'
        ? `<p class="muted small">We sent a sign-in link to <b>${esc(auth.email)}</b>. Open it on this device; it can take a minute, so check spam too.</p>
           <button class="btn quiet" data-act="code-reset">Use another email</button>`
        : `<p class="muted small">We sent a code to <b>${esc(auth.email)}</b>. It can take a minute; check spam too.</p>
           <label class="field"><span>Code</span><input id="auth-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456"></label>
           <div class="two"><button class="btn primary" data-act="verify-code" ${auth.busy ? 'disabled' : ''}>Sign in</button><button class="btn quiet" data-act="code-reset">Use another email</button></div>`}
    </details>`}
    ${auth.error ? `<p class="error" role="alert">${esc(auth.error)}</p>` : ''}
    <p class="muted small">We store only your email and your drum progress, so it can follow you between devices. Your Google password never reaches us. <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></p>
  </div>`;
}

function viewSignIn() {
  if (!Sync.configured) return viewNotFound();
  if (Sync.signedIn()) { location.replace(S.placement ? '#/today' : '#/start'); return ''; }
  const back = S.placement ? '#/settings' : '#/start';
  return shell('', `<h1 class="h1">Sign in</h1><p class="lead">Pick up where you left off on any phone, tablet or computer.</p>${signInBlock()}`,
    { header: topbar('Sign in', { back }) });
}

function syncSection() {
  if (!Sync.configured) return '';
  if (!Sync.signedIn()) {
    return `<section class="block"><h2 class="h2">Sync across devices</h2>
      <p class="muted small">Sign in to keep your progress in step on your phone, tablet and computer. Optional: the app works fully without it.</p>${signInBlock()}</section>`;
  }
  const s = Sync.session(), info = Sync.syncInfo();
  const when = info.at ? new Date(info.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'not yet';
  return `<section class="block"><h2 class="h2">Sync across devices</h2>
    <p class="small">Signed in${s.email ? ` as <b>${esc(s.email)}</b>` : ''}. Last synced: <b>${when}</b>.</p>
    ${info.status === 'error' || info.status === 'offline' ? `<p class="error small" role="alert">${esc(info.message)}</p>` : ''}
    <div class="two"><button class="btn secondary" data-act="sync-now">Sync now</button><button class="btn quiet" data-act="sign-out">Sign out</button></div>
    <p class="muted small">Your progress syncs automatically after each change. <a href="privacy.html" target="_blank" rel="noopener">Privacy</a> · <button class="linkish" data-act="delete-account">Delete my account</button></p></section>`;
}

async function afterSignIn() {
  auth.sent = false; auth.error = ''; auth.busy = false;
  toast('Signed in. Syncing your progress…');
  const info = await Sync.syncNow(getS, applyRemote);
  if (info && info.status === 'error') toast(info.message);
  if (S.placement) go(location.hash.startsWith('#/settings') ? '#/settings' : '#/today');
  else { quiz.step = S.settings.kit ? 2 : 1; quiz.answers = []; go('#/start'); }
}

// ---------- Settings

function viewSettings() {
  const k = S.settings.kit, th = S.settings.theme;
  const radio = (name, v, t, cur) => `<label class="opt"><input type="radio" name="${name}" value="${v}" ${cur === v ? 'checked' : ''} data-act="${name}"><span>${t}</span></label>`;
  const last = S.lastExport ? new Date(S.lastExport).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'never';
  return shell('', `
    ${syncSection()}
    <section class="block"><h2 class="h2">Your kit</h2><div class="opts stack">${radio('kitset', 'td1', 'Roland TD-1', k)}${radio('kitset', 'ekit', 'Another electronic kit', k)}${radio('kitset', 'acoustic', 'Acoustic kit or practice pad', k)}</div>
      <p class="muted small">TD-1 users see the Coach-mode and button steps. Other kits get general steps.</p></section>
    <section class="block"><h2 class="h2">Look</h2><div class="opts">${radio('theme', 'system', 'System', th)}${radio('theme', 'light', 'Light', th)}${radio('theme', 'dark', 'Dark', th)}</div></section>
    <section class="block"><h2 class="h2">Backup</h2>
      <p class="muted small">${Sync.signedIn() ? 'Your progress is saved on this device and in your account.' : 'Your progress is saved on this device only.'} A backup file is a safe extra copy. Last backup: <b>${last}</b>.</p>
      <div class="two"><button class="btn secondary" data-act="export">Export progress</button>
      <label class="btn secondary file">Import progress<input type="file" accept="application/json,.json" data-act="import" hidden></label></div></section>
    <section class="block"><h2 class="h2">Start again</h2>
      <div class="two"><button class="btn quiet" data-act="redo-quiz">Retake placement quiz</button><button class="btn danger" data-act="reset">Reset all progress</button></div></section>
    <section class="block"><h2 class="h2">Sound</h2><p class="muted small">"Hear it" plays each bar with built-in drum sounds and a soft click on each beat. No sound on iPhone? Check the silent switch and the volume. For practice, use your kit's own metronome at the BPM shown.</p></section>
    <section class="block"><h2 class="h2">About</h2><p class="muted small">Drum 90 v${VERSION}. Free, works offline, account optional. App code: MIT licence. Lesson content: © the author.</p>
      <ul class="links"><li><a href="docs/Drum_90_Lessons.pdf" target="_blank" rel="noopener">All 90 lessons (PDF)</a></li><li><a href="docs/Drum_Starter_Worksheets.pdf" target="_blank" rel="noopener">Starter worksheets (PDF)</a></li><li><a href="privacy.html" target="_blank" rel="noopener">Privacy</a></li></ul></section>`,
  { header: topbar('Settings', { back: '#/today' }) });
}

function viewNotFound() {
  return shell('', '<h1 class="h1">Not found</h1><a class="btn primary" href="#/today">Go to Today</a>', { header: topbar('Drum 90', { back: '#/today' }) });
}

// ---------- router

function needsOnboarding() { return !S.placement; }

function render() {
  Audio.stop();
  applyTheme();
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  let route = parts[0] || 'today';
  if (needsOnboarding() && route !== 'start' && route !== 'signin') { location.replace('#/start'); return; }
  let html;
  if (route === 'start') html = viewStart();
  else if (route === 'today') html = viewToday();
  else if (route === 'lesson') html = viewLesson(Number(parts[1]));
  else if (route === 'plan') html = viewPlan();
  else if (route === 'guide') html = viewGuide(parts[1]);
  else if (route === 'settings') html = viewSettings();
  else if (route === 'signin') html = viewSignIn();
  else if (route === 'refresher') html = viewRefresher();
  else html = viewNotFound();
  $app.innerHTML = html;
  document.title = route === 'lesson' ? `Day ${parts[1]} · Drum 90` : 'Drum 90';
  if (render.lastRoute !== location.hash) { window.scrollTo(0, 0); render.lastRoute = location.hash; }
}

function applyTheme() {
  const t = S.settings.theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  const dark = t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]').content = dark ? '#151412' : '#f5f2ec';
}

function currentDay() { const p = location.hash.split('/'); return p[1] === 'lesson' ? Number(p[2]) : null; }

// ---------- actions

function startDay(day) {
  commit(L.openLesson(S, day));
  go(`#/lesson/${day}`);
}

function setBlock(b) {
  const day = currentDay();
  if (!L.dayRec(S, day).block || L.dayRec(S, day).status === 'todo' || L.dayRec(S, day).status === 'skipped') commit(L.openLesson(S, day));
  commit(L.setBlock(S, day, b));
  window.scrollTo(0, 0);
  render();
}

async function doImport(file) {
  try {
    const text = await file.text();
    const next = L.importState(text);
    if (S.placement && !confirm('Replace the progress on this device with the backup?')) return;
    commit(next);
    toast('Progress restored.');
    go('#/today');
  } catch (e) { alert(e.message); }
}

function doExport() {
  const now = Date.now();
  const text = L.exportState(S, now);
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `drum90-progress-${L.isoDate(now)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  commit({ ...S, lastExport: now });
  render();
}

$app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT') return;
  const act = el.dataset.act;
  const day = currentDay();
  switch (act) {
    case 'quiz-next': quiz.step = 1; render(); break;
    case 'quiz-back': quiz.step = Math.max(1, quiz.step - 1); quiz.answers.pop(); render(); break;
    case 'kit': commit({ ...S, settings: { ...S.settings, kit: el.dataset.v } }); quiz.step = 2; quiz.answers = []; render(); break;
    case 'answer': {
      const v = Number(el.dataset.v);
      quiz.answers.push(v);
      // Never played drums: no need for the other questions.
      quiz.step = quiz.step === 2 && v === 0 ? 6 : quiz.step + 1;
      render(); break;
    }
    case 'place': {
      const start = Number(el.dataset.v);
      commit(L.applyPlacement(S, start, quiz.answers.slice()));
      quiz.step = 0; quiz.answers = [];
      go(L.needsRefresher(start) ? '#/refresher' : '#/today'); break;
    }
    case 'refresher-done': commit({ ...S, refresherDone: true }); go('#/today'); break;
    case 'start': e.preventDefault(); startDay(Number(el.dataset.day)); break;
    case 'block': setBlock(el.dataset.b); break;
    case 'step': commit(L.toggleStep(S, day, el.dataset.sec, Number(el.dataset.i))); {
      const on = !!L.dayRec(S, day).steps[el.dataset.sec + el.dataset.i];
      el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on));
    } break;
    case 'reveal': commit(L.revealCheck(S, day)); render(); break;
    case 'finish': {
      const r = L.dayRec(S, day);
      const res = L.finishLesson(S, lesson(day), el.dataset.v, r.draftFb, Date.now());
      lastAdvice = { day, list: res.advice };
      commit(res.state); window.scrollTo(0, 0); render(); break;
    }
    case 'thirty-on': commit({ ...S, settings: { ...S.settings, short: true } }); toast('30-minute days are on. Turn them off from Today.'); el.disabled = true; break;
    case 'move-back': commit(L.moveBack(S)); go('#/today'); break;
    case 'play': {
      const v = VIS.get(el.dataset.src), id = el.dataset.id;
      if (Audio.isPlaying(id)) { Audio.stop(); break; }
      const cells = document.querySelectorAll(`#${id}-c span`);
      let prev = null;
      const ok = Audio.play(v, {
        bpm: Number(el.dataset.bpm), id,
        onStep: (s) => { if (prev) prev.classList.remove('hit'); prev = cells[s]; if (prev) prev.classList.add('hit'); },
        onStop: () => { el.classList.remove('on'); el.innerHTML = `${ICON.play}<span>Hear it</span>`; if (prev) prev.classList.remove('hit'); },
      });
      if (ok) { el.classList.add('on'); el.innerHTML = `${ICON.stop}<span>Stop</span>`; } else toast('Sound is not available in this browser.');
      break;
    }
    case 'export': doExport(); break;
    case 'redo-quiz':
      if (confirm('Retake the placement quiz? Lessons you have passed stay passed.')) { commit({ ...S, placement: null }); quiz.step = 1; quiz.answers = []; go('#/start'); }
      break;
    case 'reset': {
      const msg = Sync.signedIn() ? 'Delete all progress on this device AND in your account? Export a backup first if you might want it.' : 'Delete all progress on this device? Export a backup first if you might want it.';
      if (confirm(msg)) {
        Store.clear(); S = Store.load(); quiz.step = 0;
        if (Sync.signedIn()) Sync.replaceRemote(S).catch((err) => toast(err.message));
        go('#/start');
      }
      break;
    }
    case 'google':
      if (!navigator.onLine) { toast('You are offline. Connect to sign in.'); break; }
      location.href = Sync.googleSignInUrl();
      break;
    case 'send-code': {
      const email = (document.getElementById('auth-email')?.value || '').trim();
      auth.email = email;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { auth.error = 'Enter a valid email address.'; render(); break; }
      auth.busy = true; auth.error = ''; render();
      Sync.sendCode(email).then(() => { auth.sent = true; }, (err) => { auth.error = err.message; })
        .finally(() => { auth.busy = false; render(); document.getElementById('auth-code')?.focus(); });
      break;
    }
    case 'verify-code': {
      const code = (document.getElementById('auth-code')?.value || '').trim();
      if (!/^\d{6,10}$/.test(code.replace(/\s+/g, ''))) { auth.error = 'Enter the code from the email (numbers only).'; render(); break; }
      auth.busy = true; auth.error = ''; render();
      Sync.verifyCode(auth.email, code).then(afterSignIn, (err) => { auth.busy = false; auth.error = err.message; render(); });
      break;
    }
    case 'code-reset': auth.sent = false; auth.error = ''; render(); break;
    case 'sync-now':
      el.disabled = true;
      Sync.syncNow(getS, applyRemote).then((info) => { toast(info && info.status === 'ok' ? 'Synced.' : (info?.message || 'Sync failed.')); render(); });
      break;
    case 'sign-out':
      if (confirm('Sign out? Your progress stays on this device.')) Sync.signOut().then(() => { toast('Signed out.'); render(); });
      break;
    case 'delete-account':
      if (confirm('Delete your account and the progress stored in it? Progress on this device is kept. This cannot be undone.')) {
        Sync.deleteAccount().then(() => { toast('Account deleted.'); render(); }, (err) => toast(err.message));
      }
      break;
  }
});

$app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.act === 'import' && el.files && el.files[0]) { doImport(el.files[0]); el.value = ''; return; }
  if (el.dataset.act === 'short') { commit({ ...S, settings: { ...S.settings, short: el.checked } }); render(); return; }
  if (el.dataset.act === 'kitset') { commit({ ...S, settings: { ...S.settings, kit: el.value } }); toast('Kit saved.'); return; }
  if (el.dataset.act === 'theme') { commit({ ...S, settings: { ...S.settings, theme: el.value } }); applyTheme(); return; }
  const form = el.closest('[data-form=fb]');
  if (form) {
    const day = currentDay();
    const fd = new FormData(form);
    const fb = { difficulty: fd.get('difficulty'), instructions: fd.get('instructions'), time: fd.get('time'), note: fd.get('note') || L.dayRec(S, day).draftFb?.note || '' };
    commit(L.saveDraftFeedback(S, day, fb));
    if (el.type === 'radio') render();
  }
});
$app.addEventListener('input', (e) => {
  if (e.target.name === 'note') {
    const day = currentDay();
    commit(L.saveDraftFeedback(S, day, { ...L.dayRec(S, day).draftFb, note: e.target.value }));
  }
});

window.addEventListener('hashchange', render);
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
document.addEventListener('visibilitychange', () => { if (document.hidden) Audio.stop(); else Sync.scheduleSync(getS, applyRemote, 300); });
window.addEventListener('online', () => Sync.scheduleSync(getS, applyRemote, 300));

// ---------- service worker (offline) with a gentle update prompt

function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const ask = (w) => {
      const bar = document.getElementById('update');
      bar.hidden = false;
      bar.querySelector('button').onclick = () => w.postMessage('skipWaiting');
    };
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w); });
    });
  }).catch(() => { /* offline support unavailable */ });
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}

// ---------- boot

(async function boot() {
  try { await loadContent(); } catch {
    $app.innerHTML = '<main class="page"><h1 class="h1">Couldn\'t load the lessons</h1><p>Check your connection and reload. After the first visit, Drum 90 works offline.</p></main>';
    return;
  }
  Store.persist();
  const back = await Sync.captureRedirect().catch(() => null);
  if (back && back.ok) { render(); await afterSignIn(); }
  else {
    if (back && back.error) { auth.error = back.error; location.replace(S.placement ? '#/settings' : '#/signin'); }
    render();
    Sync.syncNow(getS, applyRemote);
  }
  registerSW();
})();
