// Drum 90: app shell, router and screens.
import * as L from './logic.js';
import * as Store from './store.js';
import * as Audio from './audio.js';
import { GUIDE, REFRESHER } from './guide.js';
import * as Sync from './sync.js';
import * as Listen from './listen.js';
import * as Along from './along.js';

export const VERSION = '0.1.0';

let S = Store.load();
let DATA = null, KIT = {}, VIS = new Map(), SEC = {};
const quiz = { step: 0 }; // onboarding: 0 = welcome, 1 = kit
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
  if (!typing && !location.hash.startsWith('#/start') && !Along.isRoute(location.hash)) render();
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
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',  // cog shape after Lucide "settings" (ISC licence)
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M8 5.5v13l11-6.5z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="fill" x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg>',
  lesson: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path class="fill" d="M10 8.3v7.4l6.2-3.7z"/></svg>', // play
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
};

// ---------- content

async function loadContent() {
  const [d, k, sec] = await Promise.all(['content/lessons.json', 'content/kit_general.json', 'content/sections.json'].map((u) => fetch(u).then((r) => r.json())));
  DATA = d; KIT = k; SEC = sec;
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

// The middle tab holds the lesson you were last in (or today's lesson), so you can hop between it and the course.
let lessonTabDay = null;
function lessonTab() {
  let d = lessonTabDay || (S.lastOpen && S.lastOpen.day) || S.current;
  // Once that lesson is finished, the tab moves on to today's lesson.
  if (d !== S.current && L.isDone(L.dayRec(S, d)) && S.current <= 90) d = S.current;
  return Math.min(Math.max(d, 1), 90);
}

function shell(tab, inner, { header = '' } = {}) {
  if (tab === 'today') tab = 'plan';
  const ld = lessonTab();
  const t = (id, label, href) => `<a href="${href}" class="tab${tab === id ? ' on' : ''}" ${tab === id ? 'aria-current="page"' : ''}>${ICON[id]}<span>${label}</span></a>`;
  return `${header}<main class="page" id="main" tabindex="-1">${inner}</main>
  <nav class="tabs" aria-label="Main">${t('plan', 'Course', '#/today')}${t('lesson', 'Lesson', `#/lesson/${ld}`)}${t('guide', 'Guide', '#/guide')}</nav>`;
}

function topbar(title, { back = null, gear = false, search = false } = {}) {
  const right = (search ? `<button class="icon-btn${planSearchOpen ? ' on' : ''}" data-act="search-toggle" aria-label="Search lessons" aria-expanded="${planSearchOpen}">${ICON.search}</button>` : '')
    + (gear ? `<a class="icon-btn" href="#/settings" aria-label="Settings">${ICON.gear}</a>` : '');
  return `<header class="top">${back ? `<a class="icon-btn" href="${back}" aria-label="Back">${ICON.back}</a>` : '<span class="brand">DRUM<b>90</b></span>'}
  <h1 class="top-title">${title}</h1><span class="top-right">${right || '<span class="icon-btn ghost"></span>'}</span></header>`;
}

function statusOf(day) {
  const r = L.dayRec(S, day);
  if (day === S.current && !L.isDone(r)) return 'current ' + r.status;
  return r.status;
}

const STATUS_TEXT = { todo: 'not started', passed: 'passed', flagged: 'moved on, flagged for Day 86', repeat: 'repeat', split: 'part 2 to do', in_progress: 'in progress', skipped: 'skipped' };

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
      <span class="tempo" role="group" aria-label="Tempo">
        <button class="step-btn" data-act="bpm" data-d="-5" data-id="${id}" data-key="${esc(L.exerciseKey(v))}" aria-label="5 BPM slower">−</button>
        <span class="bpm"><b id="${id}-bpm">${t}</b> BPM<small>set your metronome</small></span>
        <button class="step-btn" data-act="bpm" data-d="5" data-id="${id}" data-key="${esc(L.exerciseKey(v))}" aria-label="5 BPM faster">+</button>
      </span>${Listen.supported() ? `<a class="play-btn along-btn" href="#/along/${v.src.replace(/^vis\/|\.svg$/g, '')}" data-act="along-open">${ICON.mic}<span>Play along</span></a>` : ''}</div>${counts}` : ''}
  </figure>`;
}

// ---------- screens: onboarding

function viewStart() {
  const step = quiz.step;
  if (step === 0) {
    return `<main class="page onboard" id="main" tabindex="-1">
      <div class="hero-mark" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<span class="${[0, 4, 6, 8, 12, 13, 14].includes(i) ? 'lit' : ''}"></span>`).join('')}</div>
      <h1 class="display">Drum 90</h1>
      <p class="lead">90 days of short, complete lessons that take you from never having played to roughly a first drum exam (RSL Debut / Trinity Initial).</p>
      <ul class="bullets"><li>One lesson a day: learn it, play it, tick how it went.</li><li>Tap any bar to hear it.</li><li>Works offline.${Sync.configured ? ' Sign in with Google to keep your progress on every device.' : ''}</li></ul>
      <button class="btn primary big" data-act="quiz-next">Get started</button>
      ${Sync.configured ? '<a class="btn secondary big" href="#/signin">I already use Drum 90: sign in</a>' : ''}
    </main>`;
  }
  if (step === 1) {
    const k = S.settings.kit;
    const opt = (v, t, d) => `<button class="choice${k === v ? ' on' : ''}" data-act="kit" data-v="${v}" aria-pressed="${k === v}"><b>${t}</b><small>${d}</small></button>`;
    return `<main class="page onboard" id="main" tabindex="-1">
      <h1 class="h1">Which kit do you play?</h1>
      <p class="muted">Some steps use the Roland TD-1's Coach games and buttons. Other kits get general steps.</p>
      <div class="choices">${opt('td1', 'Roland TD-1', 'Electronic kit with Coach mode')}${opt('ekit', 'Another electronic kit', 'Any brand')}${opt('acoustic', 'Acoustic kit or practice pad', 'No module')}</div>
      <p class="muted small">You'll start at Day 1. Played before? Open any lesson in Plan and choose "Start the course from here".</p>
    </main>`;
  }
}

function viewRefresher() {
  const start = S.current;
  return shell('today', `
    <p class="eyebrow">5-minute refresher</p>
    <h1 class="h1">Setup, grip and safety</h1>
    <p class="muted">You skipped Days 1–2. Check these before Day ${start}.</p>
    ${REFRESHER.map((sec, si) => `<section class="block"><h2 class="h2">${sec.title}</h2>${sec.vis && shown(VIS.get(sec.vis)) ? figure(VIS.get(sec.vis), 'r' + si, { playable: false }) : ''}<ul class="bullets">${sec.lines.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}
    <button class="btn primary big" data-act="refresher-done">Done: go to Day ${start}</button>
    <p class="muted small center">Want the full version? <a href="#/lesson/1">Day 1</a> and <a href="#/lesson/2">Day 2</a> are always open.</p>`, { header: topbar('Refresher', { back: '#/today' }) });
}

// ---------- Today

// Today's lesson card: the first thing on the Course screen.
function todayCard() {
  const sm = L.summary(S, DATA.lessons);
  const tally = `<p class="tally">${sm.passed} day${sm.passed === 1 ? '' : 's'} passed · ${sm.testsPassed}/${sm.tests} tests passed</p>`;
  if (L.isComplete(S)) {
    return `<section class="hero done"><p class="eyebrow">Day 90 of 90</p><h1 class="display">You did it.</h1>
      <p class="lead">All 90 days complete. Compare your Day 7 and Day 90 videos, then book that exam.</p>${tally}</section>`;
  }
  const d = S.current, l = lesson(d), r = L.dayRec(S, d);
  const plan = L.dayPlan(d, l.type, S.settings.short);
  const inProg = r.status === 'in_progress' && r.block;
  const done = L.doneToday(S) && !inProg;
  const tag = L.dayLabel(r);
  const typeName = { Full: 'Full day', Light: 'Review day', Test: 'Test day' }[l.type];
  const short = S.settings.short;
  return `<section class="hero">
      <p class="eyebrow">Today · Day <b>${d}</b> of 90${tag ? ` · <span class="tag">${tag}</span>` : ''}</p>
      <div class="meta"><span class="chip t-${l.type.toLowerCase()}">${typeName}</span><span class="chip">${plan.minutes} min</span></div>
      <div class="titles">
        <p class="label">Theory</p><p class="title">${esc(l.learn_title)}</p>
        <p class="label">Practical</p><p class="title">${esc(l.play_title)}</p>
      </div>
      ${done ? `<p class="done-note">${ICON.check} Done for today. Rest is part of practice.</p>` : ''}
      ${!S.refresherDone ? '<a class="btn primary big" href="#/refresher">Start with the 5-minute refresher</a>'
        : `<button class="btn ${done ? 'secondary' : 'primary'} big" data-act="start" data-day="${d}">${inProg ? `Continue (${r.block === 'learn' ? 'Theory' : 'Practical'})` : done ? `Start Day ${d} early` : 'Start'}</button>`}
      <label class="switch"><input type="checkbox" data-act="short" ${short ? 'checked' : ''}><span class="track"></span><span>Only 30 minutes?<small>${short ? 'Theory 10 · Warm-up 5 · Practical 15' : 'Use the short version of today'}</small></span></label>
      ${tally}
    </section>`;
}

// ---------- Lesson

// A lesson = two stages (Theory, Practical), each a row of slides you move through with the arrows.
// The check-in survey pops up when you finish the last Practical slide.
// Drawn diagrams (kit layout, posture, grip, pedals...) are hidden until proper images replace them (Tim, 30 Nov 2026).
// Music notation bars always show. Set to true to bring the diagrams back.
const SHOW_DIAGRAMS = false;
const shown = (v) => v && (SHOW_DIAGRAMS || v.kind !== 'diag');

function sectionsFor(l, part) {
  const authored = SEC[l.day] && SEC[l.day][part];
  if (authored) return authored.map((x) => ({ title: x.title, outcome: x.outcome, points: x.steps.map((i) => l[part][i]), vis: (x.vis || []).map((i) => (l.vis[part] || [])[i]).filter(shown) }));
  return [{ title: part === 'learn' ? l.learn_title : l.play_title, outcome: null, points: l[part], vis: (l.vis[part] || []).filter(shown) }];
}

function lessonSlides(l) {
  const plan = L.dayPlan(l.day, l.type, S.settings.short);
  const theory = [{ kind: 'overview', plan }, ...sectionsFor(l, 'learn').map((x) => ({ kind: 'section', ...x })), { kind: 'check' }];
  const warm = plan.blocks.find((b) => b.id === 'warm');
  const practical = [...(warm ? [{ kind: 'warm', min: warm.min }] : []), ...sectionsFor(l, 'play').map((x) => ({ kind: 'section', ...x })), { kind: 'finish' }];
  return { learn: theory, play: practical };
}

function viewLesson(day) {
  const l = lesson(day);
  if (!l) return viewNotFound();
  const r = L.dayRec(S, day);
  const block = r.block && r.status !== 'todo' && r.status !== 'skipped' ? r.block : 'learn';
  const slides = lessonSlides(l);
  const plan = L.dayPlan(day, l.type, S.settings.short);
  const stage = block === 'learn' ? 'learn' : 'play';
  const idxOf = (part) => Math.min((r.slide && r.slide[part]) || 0, slides[part].length - 1);
  const total = slides.learn.length + slides.play.length;
  const pos = block === 'result' || block === 'feedback' ? total : stage === 'learn' ? idxOf('learn') + 1 : slides.learn.length + idxOf('play') + 1;
  const seg = (b, t, n) => `<button class="seg${stage === b ? ' on' : ''}" data-act="block" data-b="${b}" ${stage === b ? 'aria-current="step"' : ''}><span>${n}</span>${t}</button>`;
  const head = `<div class="lesson-head">
    <p class="eyebrow">Day ${day} · ${{ Full: 'Full day', Light: 'Review day', Test: 'Test day' }[l.type]} · ${plan.minutes} min${L.dayLabel(r) ? ` · <span class="tag">${L.dayLabel(r)}</span>` : ''}</p>
    <div class="lesson-progress" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${pos}"><i style="width:${Math.round((100 * pos) / total)}%"></i></div>
    ${block !== 'result' ? `<nav class="segs two-seg" aria-label="Lesson stages">${seg('learn', 'Theory', 1)}${seg('play', 'Practical', 2)}</nav>` : ''}
  </div>`;
  const body = block === 'result' ? resultBlock(l, r)
    : stageView(l, r, stage, slides[stage], idxOf(stage)) + (block === 'feedback' ? feedbackModal(l, r) : '');
  return shell('lesson', head + body, { header: topbar(`Day ${day}`, { back: '#/today' }) });
}

function stageView(l, r, stage, list, i) {
  const sl = list[i], last = i === list.length - 1, first = i === 0;
  const name = stage === 'learn' ? 'Theory' : 'Practical';
  const secs = list.filter((x) => x.kind === 'section');
  const fig = (v, n) => figure(v, `s${stage[0]}${i}_${n}`);
  let html;
  if (sl.kind === 'overview') {
    const p = sl.plan;
    html = `<p class="eyebrow">${name} · Today's plan</p><h2 class="h1">${esc(l.learn_title)}</h2>
      <ol class="blocks today-plan">${p.blocks.map((b) => `<li><b>${b.name}</b><span>${b.min} min</span><small>${b.id === 'learn' ? esc(l.learn_title) : b.id === 'warm' ? 'Loosen up your hands' : esc(l.play_title)}</small></li>`).join('')}</ol>
      <p class="muted small">${p.minutes} min in total, ending with a 1-minute check-in. Take a 5-minute break every 25–30 minutes.</p>
      <section class="card pass"><p class="label">Today's goal</p><p>${esc(l.pass_)}</p></section>
      ${l.type === 'Test' ? '<p class="note">Test day: record a video of yourself. You\'ll compare it later.</p>' : ''}
      ${(l.day === 86 || l.day === 88) ? weakCard() : ''}
      ${l.day > S.current && S.current <= 90 && !L.isDone(r) ? `<section class="card skip-ahead"><p class="label">Already know this?</p><p class="muted small">Make Day ${l.day} your current day. Days ${S.current}–${l.day - 1} are marked skipped and stay open.</p><button class="btn secondary" data-act="skip-to" data-day="${l.day}">Start the course from Day ${l.day}</button></section>` : ''}`;
  } else if (sl.kind === 'section') {
    html = `<p class="eyebrow">${name} · ${secs.indexOf(sl) + 1} of ${secs.length}</p><h2 class="h1">${esc(sl.title)}</h2>
      ${sl.outcome ? `<p class="outcome"><b>You'll be able to:</b> ${esc(sl.outcome)}</p>` : ''}
      <ul class="points">${sl.points.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      ${sl.vis.map(fig).join('')}`;
  } else if (sl.kind === 'check') {
    html = `<p class="eyebrow">${name} · Check</p><h2 class="h1">Quick check</h2>
      <section class="check-q"><p class="strong">${esc(l.check[0])}</p>
      ${r.checkShown ? `<p class="answer">${esc(l.check[1])}</p>` : '<button class="btn secondary" data-act="reveal">Show answer</button>'}</section>`;
  } else if (sl.kind === 'warm') {
    html = `<p class="eyebrow">${name} · Warm-up</p><h2 class="h1">Warm-up</h2>
      <p class="outcome"><b>You'll be able to:</b> start playing with loose, ready hands.</p>
      <ul class="points"><li>20 full strokes with each hand.</li><li>Then singles (R L R L) at 60 BPM.</li><li>About ${sl.min} minutes.</li></ul>`;
  } else {
    html = `<p class="eyebrow">${name} · Finish</p><h2 class="h1">${esc(l.play_title)}</h2>
      <section class="card pass"><p class="label">Pass</p><p>${esc(l.pass_)}</p></section>
      <section class="card mistake"><p class="label">Common mistake</p><p>${esc(l.mistake)}</p></section>
      ${l.type === 'Test' ? '<p class="note">Test day: record a video of yourself. You\'ll compare it later.</p>' : ''}
      <p class="src">Sources: ${esc(l.src)}</p>`;
  }
  const nextBtn = !last ? `<button class="btn primary" data-act="slide" data-d="1">Next ${ICON.chev}</button>`
    : stage === 'learn' ? `<button class="btn primary" data-act="to-stage" data-b="play">Practical ${ICON.chev}</button>`
    : '<button class="btn primary" data-act="block" data-b="feedback">Finish lesson</button>';
  const backBtn = !first ? `<button class="btn secondary" data-act="slide" data-d="-1" aria-label="Previous">${ICON.back}</button>`
    : stage === 'play' ? `<button class="btn secondary" data-act="to-stage" data-b="learn" data-end="1" aria-label="Back to Theory">${ICON.back}</button>`
    : '<span></span>';
  return `<article class="slide" data-stage="${stage}">${html}</article>
    <nav class="slide-nav" aria-label="Slides">${backBtn}<span class="slide-count">${i + 1} / ${list.length}</span>${nextBtn}</nav>`;
}

function weakCard() {

  const w = L.weakSpots(S);
  return `<section class="card weak"><p class="label">Your weak spots</p>${w.length ? `<ul class="links">${w.map((x) => `<li><a href="#/lesson/${x.day}">Day ${x.day}: ${esc(DATA.lessons[x.day - 1].learn_title)}</a><small>${[x.flagged ? 'not passed' : '', x.tooHard ? 'too hard' : ''].filter(Boolean).join(', ')}</small></li>`).join('')}</ul>` : '<p class="muted small">Nothing flagged so far. Use your mock exam video to pick the 3 weakest items.</p>'}</section>`;
}

const FB_ROWS = [
  ['difficulty', 'Difficulty', [['easy', 'Too easy'], ['right', 'Just right'], ['hard', 'Too hard']]],
  ['instructions', 'Instructions', [['clear', 'Clear'], ['more', 'Needed more']]],
  ['time', 'Time', [['enough', 'Enough'], ['more', 'Needed more time']]],
];

// The check-in survey: pops up over the last Practical slide.
function feedbackModal(l, r) {
  const fb = r.draftFb || {};
  const complete = FB_ROWS.every(([k]) => fb[k]);
  return `<div class="modal-back"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="fb-title">
    <div class="modal-head"><h2 class="h1" id="fb-title">How did it go?</h2><button class="icon-btn sm" data-act="block" data-b="play" aria-label="Close">${ICON.close}</button></div>
    <p class="muted small">Tick one in each row.</p>
    <form class="fb" data-form="fb">
      ${FB_ROWS.map(([k, t, opts]) => `<fieldset><legend>${t}</legend><div class="opts">${opts.map(([v, lab]) => `<label class="opt"><input type="radio" name="${k}" value="${v}" ${fb[k] === v ? 'checked' : ''}><span>${lab}</span></label>`).join('')}</div></fieldset>`).join('')}
      ${fb.instructions === 'more' ? `<label class="field"><span>Which part was unclear? (optional)</span><input type="text" name="note" maxlength="200" value="${esc(fb.note || '')}" placeholder="e.g. Practical: Hi-hat + kick"></label>` : ''}
    </form>
    <section class="card pass"><p class="label">Did you pass?</p><p>${esc(l.pass_)}</p></section>
    <div class="two">
      <button class="btn primary big" data-act="finish" data-v="passed" ${complete ? '' : 'disabled'}>Passed</button>
      <button class="btn secondary big" data-act="finish" data-v="notyet" ${complete ? '' : 'disabled'}>Not yet</button>
    </div>
    ${complete ? '' : '<p class="muted small center">Answer all three rows first.</p>'}
  </div></div>`;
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
    <a class="btn primary big" href="#/today">Back to your course</a>
    <button class="btn quiet" data-act="block" data-b="learn">Go through this lesson again</button>`;
}

// ---------- Plan

function viewPlan() {
  const inMonth = planRouteMonth();
  const sm = L.summary(S, DATA.lessons);
  const tempos = Object.entries(S.tempos).filter(([, t]) => t.best > 0).map(([k, t]) => ({ k, ...t }))
    .sort((a, b) => (b.day || 0) - (a.day || 0));
  const capFor = (k) => { for (const v of VIS.values()) if (L.exerciseKey(v) === k) return v.cap; return 'Exercise'; };
  return shell('plan', `
    ${planSearchOpen ? `<div class="search">${ICON.search}
      <input id="plan-q" type="search" placeholder="Search lessons, e.g. paradiddle" value="${esc(planQuery)}" autocomplete="off" enterkeyhint="search" aria-label="Search lessons">
      <button class="icon-btn sm" data-act="search-toggle" aria-label="Close search">${ICON.close}</button></div>` : ''}
    ${inMonth ? '' : todayCard()}

    <div id="plan-body">${planBody()}</div>
    ${inMonth ? '' : `
    <section class="block"><h2 class="h2">Marked too hard or not passed</h2>
      ${sm.weak.length ? `<ul class="links">${sm.weak.map((x) => `<li><a href="#/lesson/${x.day}">Day ${x.day}: ${esc(DATA.lessons[x.day - 1].learn_title)}</a><small>${[x.flagged ? 'flagged for Day 86' : '', x.tooHard ? 'too hard' : ''].filter(Boolean).join(', ')}</small></li>`).join('')}</ul>` : '<p class="muted small">None yet.</p>'}
    </section>
    <section class="block"><h2 class="h2">Best tempos</h2>
      ${tempos.length ? tempoList(tempos.slice(0, 8), capFor) + (tempos.length > 8 ? `<details class="plan-card"><summary>Show all ${tempos.length}</summary>${tempoList(tempos.slice(8), capFor)}</details>` : '') : '<p class="muted small">Pass an exercise to record its tempo.</p>'}
    </section>`}`, { header: inMonth ? topbar(`Month ${inMonth}`, { back: '#/plan' }) : topbar('Your course', { gear: true, search: true }) });
}

// Plan: months, then a collapsible card per week (theme + progress), then a row per day with its lesson headings.
const ROW_STATUS = { passed: 'Passed', flagged: 'Day 86', repeat: 'Repeat', split: 'Part 2', in_progress: 'Started', skipped: 'Skipped' };
const planOpen = new Set(); // weeks the person opened this session
let planQuery = '';            // Plan search text
let planSearchOpen = false;    // search box shown (opened from the magnifying glass)

function currentMonth() { return L.phaseOf(Math.min(Math.max(S.current, 1), 90)).id; }

function planRouteMonth() { const m = Number(location.hash.split('/')[2]); return m >= 1 && m <= 3 ? m : null; }

function monthCards() {
  const cur = currentMonth();
  return `<div class="weeks">${L.PHASES.map((p) => {
    let passed = 0;
    for (let d = p.from; d <= p.to; d++) if (L.dayRec(S, d).status === 'passed') passed++;
    const total = p.to - p.from + 1, isNow = p.id === cur && S.current <= 90;
    return `<a class="weekcard monthcard${isNow ? ' now' : ''}" href="#/plan/${p.id}">
      <span class="wk"><b>Month ${p.id}${isNow ? '<span class="ds s-today">This month</span>' : ''}</b><span class="wt">${p.title.replace(/^Month \d+: /, '')}</span>
        <small>Days ${p.from}–${p.to} · ${passed}/${total} passed</small>
        <span class="bar" aria-hidden="true"><i style="width:${Math.round((100 * passed) / total)}%"></i></span></span>${ICON.chev}</a>`;
  }).join('')}</div>`;
}

function planBody() {
  const q = planQuery.trim();
  if (q) {
    const hits = L.searchLessons(DATA.lessons, q);
    return `<p class="muted small results">${hits.length ? `${hits.length} lesson${hits.length === 1 ? '' : 's'} match "${esc(q)}"` : `No lessons match "${esc(q)}". Try one word, like "fill" or "triplets".`}</p>
      ${hits.length ? dayRows(hits.map((h) => h.day)) : ''}`;
  }
  const m = planRouteMonth();
  if (!m) return monthCards();
  const p = L.PHASES[m - 1];
  let passed = 0;
  for (let d = p.from; d <= p.to; d++) if (L.dayRec(S, d).status === 'passed') passed++;
  const total = p.to - p.from + 1;
  return `<section class="block month"><p class="eyebrow">Month ${m}</p><h2 class="h1">${p.title.replace(/^Month \d+: /, '')}</h2>
      <p class="muted small">Days ${p.from}–${p.to} · ${passed}/${total} passed</p>
      <span class="bar month-bar" role="progressbar" aria-label="Month ${m} progress" aria-valuenow="${passed}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${Math.round((100 * passed) / total)}%"></i></span>
      <div class="weeks">${weekCards(p)}</div></section>`;
}

function dayRows(days) {
  let out = '<ol class="days">';
  for (const d of days) {
    const l = DATA.lessons[d - 1], r = L.dayRec(S, d);
    const isToday = d === S.current && !L.isDone(r);
    const st = isToday ? 'Today' : ROW_STATUS[r.status] || '';
    const type = l.type === 'Test' ? 'Test' : l.type === 'Light' ? 'Review' : '';
    out += `<li id="plan-day-${d}"><a class="dayrow${isToday ? ' today' : ''}" href="#/lesson/${d}">
      <span class="pad mini t-${l.type.toLowerCase()} ${statusOf(d)}" aria-hidden="true"></span>
      <span class="dn">Day ${d}${type ? `<small class="ty t-${l.type.toLowerCase()}">${type}</small>` : ''}</span>
      <span class="dt"><b>${esc(l.learn_title)}</b><small>Practical: ${esc(l.play_title)}</small></span>
      ${st ? `<span class="ds s-${isToday ? 'today' : r.status}">${st}</span>` : ''}${r.tooHard ? '<span class="ds s-hard">Too hard</span>' : ''}
    </a></li>`;
  }
  return out + '</ol>';
}

function weekCards(phase) {
  let out = '';
  for (let w = L.weekOf(phase.from); w <= L.weekOf(phase.to); w++) {
    const [a, b] = L.weekRange(w);
    let passed = 0;
    for (let d = a; d <= b; d++) if (L.dayRec(S, d).status === 'passed') passed++;
    const isNow = S.current >= a && S.current <= b;
    const open = isNow || planOpen.has(w);
    const minis = Array.from({ length: b - a + 1 }, (_, i) => { const d = a + i; return `<span class="pad mini t-${DATA.lessons[d - 1].type.toLowerCase()} ${statusOf(d)}"></span>`; }).join('');
    out += `<details class="weekcard${isNow ? ' now' : ''}" data-week="${w}" ${open ? 'open' : ''}>
      <summary><span class="wk"><b>Week ${w}${isNow ? '<span class="ds s-today">This week</span>' : ''}</b><span class="wt">${L.WEEK_THEMES[w - 1]}</span></span>
        <span class="wright"><small>Days ${a}–${b} · ${passed}/${b - a + 1} passed</small><span class="wminis" aria-hidden="true">${minis}</span></span>${ICON.chev}</summary>
      ${dayRows(Array.from({ length: b - a + 1 }, (_, i) => a + i))}</details>`;
  }
  return out;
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

const auth = { error: '' };
const G_LOGO = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';

function signInBlock() {
  return `<div class="signin">
    <button class="btn google big" data-act="google">${G_LOGO}<span>Continue with Google</span></button>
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
      <p class="muted small">Sign in with Google to sync your progress across your phone, tablet and computer.</p>${signInBlock()}</section>`;
  }
  const s = Sync.session(), info = Sync.syncInfo();
  const when = info.at ? new Date(info.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'not yet';
  return `<section class="block"><h2 class="h2">Sync across devices</h2>
    <p class="small">Signed in${s.email ? ` as <b>${esc(s.email)}</b>` : ''}. Last synced: <b>${when}</b>.</p>
    ${info.status === 'error' || info.status === 'offline' ? `<p class="error small" role="alert">${esc(info.message)}</p>` : ''}
    <p class="muted small">Syncs automatically after each change and whenever you open the app. <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></p></section>`;
}

// Sign out + delete account sit at the very bottom of Settings.
function accountSection() {
  if (!Sync.signedIn()) return '';
  return `<section class="block account"><button class="btn secondary wide" data-act="sign-out">Sign out</button>
    <p class="center small"><button class="linkish" data-act="delete-account">Delete my account</button></p></section>`;
}

async function afterSignIn() {
  auth.error = '';
  toast('Signed in. Syncing your progress…');
  const info = await Sync.syncNow(getS, applyRemote);
  if (info && info.status === 'error') toast(info.message);
  if (S.placement) go(location.hash.startsWith('#/settings') ? '#/settings' : '#/today');
  else { quiz.step = 1; go('#/start'); }
}

// ---------- Settings

function viewSettings() {
  const k = S.settings.kit, th = S.settings.theme;
  const radio = (name, v, t, cur) => `<label class="opt"><input type="radio" name="${name}" value="${v}" ${cur === v ? 'checked' : ''} data-act="${name}"><span>${t}</span></label>`;
  return shell('', `
    <section class="block"><h2 class="h2">Your kit</h2><div class="opts stack">${radio('kitset', 'td1', 'Roland TD-1', k)}${radio('kitset', 'ekit', 'Another electronic kit', k)}${radio('kitset', 'acoustic', 'Acoustic kit or practice pad', k)}</div>
      <p class="muted small">TD-1 users see the Coach-mode and button steps. Other kits get general steps.</p></section>
    <section class="block"><h2 class="h2">Look</h2><div class="opts">${radio('theme', 'system', 'System', th)}${radio('theme', 'light', 'Light', th)}${radio('theme', 'dark', 'Dark', th)}</div></section>
    <section class="block"><h2 class="h2">Start again</h2>
      <button class="btn danger" data-act="reset">Reset all progress</button></section>
    <section class="block"><h2 class="h2">Sound</h2><p class="muted small">"Hear it" plays each bar with built-in drum sounds and a soft click on each beat. No sound on iPhone? Check the silent switch and the volume. For practice, use your kit's own metronome at the BPM shown.</p></section>
    ${alongSection()}
    <section class="block"><h2 class="h2">About</h2><p class="muted small">Drum 90 v${VERSION}. Free, works offline, account optional. App code: MIT licence. Lesson content: © the author.</p></section>
    ${syncSection()}
    ${accountSection()}`,
  { header: topbar('Settings', { back: '#/today' }) });
}

function alongSection() {
  if (!Listen.supported()) return '';
  const k = Listen.loadKit();
  const names = { kick: 'kick', sn: 'snare', hh: 'hi-hat', t1: 'tom 1', t2: 'tom 2', ft: 'floor tom', ride: 'ride', crash: 'crash' };
  const learned = k ? Object.keys(k.drums || {}).map((d) => names[d]).join(', ') : '';
  return `<section class="block"><h2 class="h2">Play along</h2>
    <p class="muted small">Optional. The app listens through your microphone while you play a bar and marks each hit. It first needs to learn your kit's sounds (about 2 minutes, once per device). Sound is analysed on this device and never recorded or sent.</p>
    ${k ? `<p class="small">Set up on this device: ${esc(learned || 'timing only')}.</p>` : ''}
    <div class="row-btns"><a class="btn secondary" href="#/ear" data-act="ear-from-settings">${k ? 'Set up again' : 'Teach it my kit'}</a>${k ? '<button class="btn secondary" data-act="ear-forget">Forget my kit</button>' : ''}</div></section>`;
}

function viewNotFound() {
  return shell('', '<h1 class="h1">Not found</h1><a class="btn primary" href="#/today">Go to your course</a>', { header: topbar('Drum 90', { back: '#/today' }) });
}

// ---------- router

function needsOnboarding() { return !S.placement; }

function render() {
  Audio.stop();
  applyTheme();
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  let route = parts[0] || 'today';
  Along.leave(route);
  if (needsOnboarding() && route !== 'start' && route !== 'signin') { location.replace('#/start'); return; }
  let html;
  if (route === 'start') html = viewStart();
  else if (route === 'today') html = viewPlan();
  else if (route === 'lesson') { const n = Number(parts[1]); if (n >= 1 && n <= 90) lessonTabDay = n; html = viewLesson(n); }
  else if (route === 'plan') html = viewPlan();
  else if (route === 'guide') html = viewGuide(parts[1]);
  else if (route === 'settings') html = viewSettings();
  else if (route === 'signin') html = viewSignIn();
  else if (route === 'refresher') html = viewRefresher();
  else if (route === 'along') html = Along.viewAlong(parts[1]);
  else if (route === 'ear') html = Along.viewSetup();
  else html = viewNotFound();
  $app.innerHTML = html;
  document.title = route === 'lesson' ? `Day ${parts[1]} · Drum 90` : route === 'along' || route === 'ear' ? 'Play along · Drum 90' : 'Drum 90';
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


function moveSlide(d) {
  const day = currentDay(), l = lesson(day), r = L.dayRec(S, day);
  const stage = r.block === 'play' ? 'play' : 'learn';
  const list = lessonSlides(l)[stage];
  const i = Math.min(Math.max(((r.slide && r.slide[stage]) || 0) + d, 0), list.length - 1);
  if (!r.block || r.status === 'todo' || r.status === 'skipped') commit(L.openLesson(S, day));
  commit(L.setSlide(S, day, stage, i));
  render(); window.scrollTo(0, 0);
}

// Swipe left/right on a slide = next/previous.
let touch = null;
$app.addEventListener('touchstart', (e) => { if (e.target.closest('.slide')) touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
$app.addEventListener('touchend', (e) => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y; touch = null;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const btn = document.querySelector(dx < 0 ? '.slide-nav .btn.primary' : '.slide-nav .btn.secondary');
  if (btn) btn.click();
}, { passive: true });

function startPlay(el) {
  const v = VIS.get(el.dataset.src), id = el.dataset.id;
  const cells = document.querySelectorAll(`#${id}-c span`);
  let prev = null;
  const ok = Audio.play(v, {
    bpm: Number(el.dataset.bpm), id,
    onStep: (s) => { if (prev) prev.classList.remove('hit'); prev = cells[s]; if (prev) prev.classList.add('hit'); },
    onStop: () => { el.classList.remove('on'); el.innerHTML = `${ICON.play}<span>Hear it</span>`; if (prev) prev.classList.remove('hit'); },
  });
  if (ok) { el.classList.add('on'); el.innerHTML = `${ICON.stop}<span>Stop</span>`; } else toast('Sound is not available in this browser.');
}

$app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT') return;
  const act = el.dataset.act;
  const day = currentDay();
  switch (act) {
    case 'quiz-next': quiz.step = 1; render(); break;
    case 'kit': {
      // Everyone starts at Day 1; experienced players skip ahead from any lesson.
      commit(L.applyPlacement({ ...S, settings: { ...S.settings, kit: el.dataset.v } }, 1, null));
      quiz.step = 0; go('#/today'); break;
    }
    case 'skip-to': {
      const n = Number(el.dataset.day);
      if (!confirm(`Make Day ${n} your current day? Days ${S.current}–${n - 1} will be marked skipped. You can still open any of them.`)) break;
      commit(L.skipTo(S, n));
      go(S.refresherDone ? '#/today' : '#/refresher'); break;
    }
    case 'search-toggle':
      planSearchOpen = !planSearchOpen;
      if (!planSearchOpen) planQuery = '';
      if (!/^#\/(plan|today)?$/.test(location.hash) && location.hash !== '') { go('#/plan'); break; }
      render();
      if (planSearchOpen) document.getElementById('plan-q')?.focus();
      break;
    case 'refresher-done': commit({ ...S, refresherDone: true, refresherSeen: true }); go('#/today'); break;
    case 'start': e.preventDefault(); startDay(Number(el.dataset.day)); break;
    case 'block': setBlock(el.dataset.b); break;
    case 'slide': moveSlide(Number(el.dataset.d)); break;
    case 'to-stage': {
      const b = el.dataset.b;
      commit(L.setSlide(S, day, b, el.dataset.end ? lessonSlides(lesson(day))[b].length - 1 : 0));
      setBlock(b); break;
    }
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
      if (Audio.isPlaying(el.dataset.id)) { Audio.stop(); break; }
      startPlay(el);
      break;
    }
    case 'bpm': {
      const id = el.dataset.id, key = el.dataset.key;
      const btn = document.querySelector(`.play-btn[data-id="${id}"]`);
      const next = Math.min(L.BPM_RANGE[1], Math.max(L.BPM_RANGE[0], Number(btn.dataset.bpm) + Number(el.dataset.d)));
      commit(L.setTempo(S, key, next));
      btn.dataset.bpm = String(next);
      btn.setAttribute('aria-label', `Hear it at ${next} BPM`);
      document.getElementById(`${id}-bpm`).textContent = String(next);
      if (Audio.isPlaying(id)) startPlay(btn); // switch speed straight away
      break;
    }
    case 'ear-forget': if (confirm('Forget the drum sounds learned on this device?')) { Listen.forgetKit(); render(); } break;
    case 'ear-from-settings': Along.setReturn('#/settings'); break;
    case 'reset': {
      const msg = Sync.signedIn() ? 'Delete all progress on this device AND in your account? This cannot be undone.' : 'Delete all progress on this device? This cannot be undone.';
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
$app.addEventListener('toggle', (e) => {
  const w = e.target.dataset && e.target.dataset.week;
  if (w) { if (e.target.open) planOpen.add(Number(w)); else planOpen.delete(Number(w)); }
}, true);
$app.addEventListener('input', (e) => {
  if (e.target.id === 'plan-q') { planQuery = e.target.value; document.getElementById('plan-body').innerHTML = planBody(); return; }
  if (e.target.name === 'note') {
    const day = currentDay();
    commit(L.saveDraftFeedback(S, day, { ...L.dayRec(S, day).draftFb, note: e.target.value }));
  }
});

window.addEventListener('hashchange', render);
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
document.addEventListener('visibilitychange', () => { if (document.hidden) { Audio.stop(); Along.leave(''); if (Along.isRoute(location.hash)) render(); } else Sync.scheduleSync(getS, applyRemote, 300); });
window.addEventListener('online', () => Sync.scheduleSync(getS, applyRemote, 300));

// ---------- service worker (offline) with a gentle update prompt

function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    // Look for a new version every time the app is opened or brought back.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => { /* offline support unavailable */ });
  // A new version has taken over. Reload now if the app isn't in use; otherwise the next time it's reopened.
  // Progress (including where you are in a lesson) is saved continuously, so nothing is lost.
  // Only a page that was already running an earlier version needs updating (not a first visit).
  const hadVersion = !!navigator.serviceWorker.controller;
  let pending = false, reloaded = false;
  const reload = () => { if (!reloaded) { reloaded = true; location.reload(); } };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadVersion || !navigator.serviceWorker.controller) return;
    if (document.hidden) reload();
    else {
      pending = true;
      const bar = document.getElementById('update');
      bar.hidden = false;
      bar.querySelector('button').onclick = reload;
    }
  });
  document.addEventListener('visibilitychange', () => { if (pending && !document.hidden) reload(); });
}

// ---------- boot

Along.init({ esc, ICON, VIS, getS, commit: (n) => commit(n), L, Audio, shell, topbar, toast, go });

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
