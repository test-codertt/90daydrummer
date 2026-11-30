// Drum 90: progress rules. Pure functions only (no DOM, no storage) so they can be unit-tested in Node.
// Every function that changes progress returns a NEW state object; the input is never mutated.

export const TOTAL_DAYS = 90;
export const SCHEMA = 1;
export const START_BPM = 60;
export const STEP_BPM = 5;      // +5 BPM only after a pass
export const SLOWER_BPM = 10;   // "Too hard": repeat 10 BPM slower
export const MIN_BPM = 40;
export const MAX_REPEATS = 2;   // "Not yet": repeat at most twice, then move on
export const STAGES = [1, 8, 15, 29]; // stage starts, used to suggest moving back a stage
export const WEAK_SPOT_DAY = 86;

export const PHASES = [
  { id: 1, title: 'Month 1: Foundations', from: 1, to: 28 },
  { id: 2, title: 'Month 2: Sixteenths, ghosts and flams', from: 29, to: 56 },
  { id: 3, title: 'Month 3: Triplets, songs and exams', from: 57, to: 90 },
];

// ---------- helpers

const clone = (x) => JSON.parse(JSON.stringify(x));

export function isoDate(now) {
  const d = new Date(now);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function weekOf(day) { return Math.ceil(day / 7); }

// What each week covers (from the lesson titles). Week 13 is Days 85-90.
export const WEEK_THEMES = [
  'Setup, sticks and your first beat',
  'Eighth notes, fills and doubles',
  'Strokes, accents and off-beats',
  'Open hi-hat, song charts and the paradiddle',
  'Sixteenth notes',
  'Dotted notes, ghosts and flams',
  'Paradiddles and your first song',
  'Grooves, playing by ear and improvising',
  'Triplets and the shuffle',
  'Ghost-note grooves, flam fills and dynamics',
  'Your exam piece and Grade 1 technique',
  'Musicianship, Song 4 and speed',
  'Mock exams and your final performance',
];

export function weekRange(week) { return [week * 7 - 6, Math.min(week * 7, TOTAL_DAYS)]; }

export function phaseOf(day) { return PHASES.find((p) => day >= p.from && day <= p.to); }

// Full days in Weeks 1-4 are capped at 60/75/90/105 min, then 120. Light = 60, Test = 45.
export function dayMinutes(day, type) {
  if (type === 'Light') return 60;
  if (type === 'Test') return 45;
  const w = weekOf(day);
  return w <= 4 ? [60, 75, 90, 105][w - 1] : 120;
}

// How a lesson day runs: Theory first, then a warm-up (from Day 3, once strokes are learned), then Practical,
// which ends with a 1-minute check-in survey. Minutes are for a full 2-hour day; shorter days shrink Practical.
export const FULL_DAY_BLOCKS = [
  ['Theory', 15, "Today's sections: read them, look at the pictures, answer the check question."],
  ['Warm-up', 10, '20 full strokes per hand, then singles at 60 BPM (from Day 3).'],
  ['Practical', 95, "Today's practical sections, one limb at a time, then the quick check-in. Take a 5-minute break every 25–30 minutes."],
];
export const SHORT_DAY_BLOCKS = [['Theory', 10, ''], ['Warm-up', 5, ''], ['Practical', 15, '']];

export function warmUpMinutes(day, short) { return day >= 3 ? (short ? 5 : 10) : 0; }

// Today's plan for one lesson: its real stages and minutes (adds up to the day's length).
export function dayPlan(day, type, short) {
  const minutes = short ? 30 : dayMinutes(day, type);
  const learn = short ? 10 : type === 'Test' ? 10 : 15;
  const warm = warmUpMinutes(day, short);
  const blocks = [
    { id: 'learn', name: 'Theory', min: learn },
    ...(warm ? [{ id: 'warm', name: 'Warm-up', min: warm }] : []),
    { id: 'play', name: 'Practical', min: minutes - learn - warm },
  ];
  return { minutes, blocks };
}

// ---------- exercises and tempo

// A stable key for a playable bar or reading line, so the same pattern keeps its tempo across days.
export function exerciseKey(vis) {
  const a = vis && vis.audio;
  if (!a) return null;
  if (vis.kind === 'read') return 'read:' + a.length + ':' + a.beats.join(',');
  const hits = Object.keys(a.hits).sort().map((k) => k + '=' + a.hits[k].join('.')).join('|');
  const ex = ['accent', 'ghost', 'flam', 'open'].map((k) => (a[k] || []).join('.')).join('/');
  return `bar:${a.sub}:${hits}:${ex}:${a.crash_next ? 1 : 0}`;
}

export function lessonVisuals(lesson) {
  const v = lesson.vis || {};
  return [...(v.learn || []), ...(v.play || [])];
}

export function exerciseKeys(lesson) {
  const out = [];
  for (const v of lessonVisuals(lesson)) {
    const k = exerciseKey(v);
    if (k && !out.includes(k)) out.push(k);
  }
  return out;
}

export const BPM_RANGE = [30, 200];

// Set an exercise's practice tempo by hand (the − / + buttons). Keeps its best; pass/too-hard rules carry on from here.
export function setTempo(state, key, bpm, now = Date.now()) {
  const v = Math.min(BPM_RANGE[1], Math.max(BPM_RANGE[0], Math.round(bpm)));
  const t = state.tempos[key] || { bpm: START_BPM, best: 0 };
  return { ...state, tempos: { ...state.tempos, [key]: { ...t, bpm: v, at: now } }, updatedAt: now };
}

export function tempoFor(state, key) {
  const t = state.tempos[key];
  return t ? t.bpm : START_BPM;
}

// ---------- state

export function newState(now = Date.now()) {
  return {
    schema: SCHEMA,
    app: 'drum90',
    createdAt: now,
    updatedAt: now,
    settings: { kit: null, theme: 'system', short: false },
    placement: null, // {startDay, at}: set when the course is started
    refresherDone: false,
    current: 1,
    days: {},        // day -> {status, repeats, splits, slowdowns, block, steps, checkShown, tooHard, best, notes[], attempts}
    tempos: {},      // exerciseKey -> {bpm, best, cap, day}
    sessions: [],    // [{day, at, date, outcome, fb}]
    moveBackOffered: false,
    lastExport: null,
  };
}

export function dayRec(state, day) {
  return state.days[day] || { status: 'todo', repeats: 0, splits: 0, slowdowns: 0, block: null, steps: {}, checkShown: false, tooHard: false, notes: [], attempts: 0 };
}

function withDay(state, day, patch) {
  const s = clone(state);
  s.days[day] = { ...dayRec(state, day), ...patch };
  return s;
}

export const DONE = new Set(['passed', 'flagged']);
export function isDone(rec) { return DONE.has(rec.status); }

// ---------- placement

export function needsRefresher(startDay) { return startDay > 2; }

export function applyPlacement(state, startDay, answers = null, now = Date.now()) {
  let s = clone(state);
  s.placement = { answers, startDay, at: now };
  s = setStart(s, startDay);
  s.refresherDone = !needsRefresher(startDay);
  s.updatedAt = now;
  return s;
}

// Mark every untouched day before `startDay` as skipped and point Today at `startDay`.
// Skipped days that come back into range become 'todo' again. Nothing is ever deleted.
export function setStart(state, startDay) {
  const s = clone(state);
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const r = dayRec(s, d);
    if (d < startDay && r.status === 'todo') s.days[d] = { ...r, status: 'skipped' };
    if (d >= startDay && r.status === 'skipped') s.days[d] = { ...r, status: 'todo' };
  }
  s.current = startDay;
  return s;
}

// "Already know this? Start the course from Day N": earlier untouched days become skipped (never deleted).
export function skipTo(state, day, now = Date.now()) {
  let s = setStart(state, day);
  s.placement = { ...(state.placement || {}), startDay: day, at: now };
  const basicsDone = isDone(dayRec(state, 1)) && isDone(dayRec(state, 2));
  s.refresherDone = !!state.refresherSeen || !needsRefresher(day) || basicsDone;
  s.moveBackOffered = false;
  s.updatedAt = now;
  return s;
}

export function previousStage(day) {
  const lower = STAGES.filter((x) => x < day);
  return lower.length ? lower[lower.length - 1] : null;
}

export function moveBack(state, now = Date.now()) {
  const target = previousStage(state.placement ? state.placement.startDay : state.current);
  if (!target) return state;
  let s = setStart(state, target);
  s.placement = { ...(s.placement || {}), startDay: target, movedBackAt: now };
  s.refresherDone = s.refresherDone || !needsRefresher(target);
  return s;
}

// ---------- lesson flow (resumable after any block)

export const BLOCKS = ['learn', 'play', 'feedback', 'result'];

export function openLesson(state, day, now = Date.now()) {
  const r = dayRec(state, day);
  const patch = { block: !r.block || r.block === 'result' ? 'learn' : r.block };
  if (['todo', 'skipped', 'repeat', 'split'].includes(r.status)) { patch.status = 'in_progress'; patch.prevStatus = r.status; }
  const s = withDay(state, day, patch);
  s.lastOpen = { day, at: now };
  return s;
}

export function setBlock(state, day, block) {
  if (!BLOCKS.includes(block)) throw new Error('bad block ' + block);
  return withDay(state, day, { block });
}

export function toggleStep(state, day, section, idx) {
  const r = dayRec(state, day);
  const key = section + idx;
  const steps = { ...r.steps, [key]: !r.steps[key] };
  return withDay(state, day, { steps });
}

export function revealCheck(state, day) { return withDay(state, day, { checkShown: true }); }

export function saveDraftFeedback(state, day, fb) { return withDay(state, day, { draftFb: fb }); }

// Which slide of the Learn / Play stage you're on (so a lesson reopens where you left it).
export function setSlide(state, day, section, index) {
  const r = dayRec(state, day);
  return withDay(state, day, { slide: { ...(r.slide || {}), [section]: Math.max(0, index | 0) } });
}

// ---------- finishing a lesson: the feedback rules

// fb = {difficulty: 'easy'|'right'|'hard', instructions: 'clear'|'more', time: 'enough'|'more', note?: string}
// outcome = 'passed' | 'notyet'
// Returns {state, advice: [{kind, ...}]}
export function finishLesson(state, lesson, outcome, fb, now = Date.now()) {
  if (outcome !== 'passed' && outcome !== 'notyet') throw new Error('bad outcome');
  fb = { difficulty: 'right', instructions: 'clear', time: 'enough', ...(fb || {}) };
  const day = lesson.day;
  let s = clone(state);
  const r = { ...dayRec(s, day) };
  const advice = [];
  const keys = exerciseKeys(lesson);
  const wasCurrent = s.current === day;
  const hard = fb.difficulty === 'hard';

  r.attempts = (r.attempts || 0) + 1;
  r.block = 'result';
  r.steps = {};
  r.checkShown = false;
  delete r.draftFb;
  if (hard) r.tooHard = true;
  if (fb.instructions === 'more') r.notes = [...(r.notes || []), { at: now, text: (fb.note || '').trim() }];

  if (outcome === 'passed') {
    r.status = 'passed';
    r.passedAt = r.passedAt || now;
    for (const k of keys) {
      const t = s.tempos[k] || { bpm: START_BPM, best: 0 };
      const played = t.bpm;
      // Pass = +5 next time. A pass that felt too hard keeps the same tempo.
      s.tempos[k] = { ...t, best: Math.max(t.best || 0, played), bpm: hard ? played : played + STEP_BPM, day, at: now };
    }
    if (hard) advice.push({ kind: 'hardPassed' });
    else if (fb.difficulty === 'easy' && day < TOTAL_DAYS) advice.push({ kind: 'easy', next: day + 1 });
    else advice.push({ kind: 'passed', next: day < TOTAL_DAYS ? day + 1 : null });
  } else if (fb.time === 'more' && !hard && (r.splits || 0) < 1) {
    // Needed more time: split across two days (does not use up a repeat).
    r.status = 'split';
    r.splits = (r.splits || 0) + 1;
    advice.push({ kind: 'split' });
  } else if ((r.repeats || 0) < MAX_REPEATS) {
    r.repeats = (r.repeats || 0) + 1;
    r.status = 'repeat';
    if (hard && (r.slowdowns || 0) < MAX_REPEATS) {
      r.slowdowns = (r.slowdowns || 0) + 1;
      for (const k of keys) {
        const t = s.tempos[k] || { bpm: START_BPM, best: 0 };
        s.tempos[k] = { ...t, bpm: Math.max(MIN_BPM, t.bpm - SLOWER_BPM), day, at: now };
      }
      advice.push({ kind: 'slower', repeat: r.repeats, of: MAX_REPEATS });
    } else {
      advice.push({ kind: 'repeat', repeat: r.repeats, of: MAX_REPEATS });
    }
  } else {
    r.status = 'flagged'; // moved on; revisit on Day 86
    advice.push({ kind: 'flagged', weakDay: WEAK_SPOT_DAY });
  }

  if (fb.instructions === 'more') advice.push({ kind: 'guide', note: (fb.note || '').trim() });

  s.days[day] = r;
  s.sessions = [...s.sessions, { day, at: now, date: isoDate(now), outcome, fb: { difficulty: fb.difficulty, instructions: fb.instructions, time: fb.time } }];

  if (wasCurrent && isDone(r)) s.current = nextOpenDay(s, day);

  // Same "needed more time" box 3 sessions running: suggest the 30-minute day.
  const last3 = s.sessions.slice(-3);
  if (!s.settings.short && last3.length === 3 && last3.every((x) => x.fb.time === 'more')) advice.push({ kind: 'thirty' });

  // Two "too hard" ticks in the first week after a placement past Day 1: suggest moving back a stage.
  const start = s.placement ? s.placement.startDay : 1;
  const back = previousStage(start);
  if (back && !s.moveBackOffered) {
    const firstWeekHard = s.sessions.filter((x) => x.day >= start && x.day < start + 7 && x.fb.difficulty === 'hard').length;
    if (firstWeekHard >= 2) { advice.push({ kind: 'moveBack', to: back }); s.moveBackOffered = true; }
  }

  s.updatedAt = now;
  return { state: s, advice };
}

export function nextOpenDay(state, after) {
  for (let d = after + 1; d <= TOTAL_DAYS; d++) {
    if (!isDone(dayRec(state, d)) && dayRec(state, d).status !== 'skipped') return d;
  }
  return Math.min(after + 1, TOTAL_DAYS + 1); // TOTAL_DAYS + 1 = course complete
}

export function isComplete(state) { return state.current > TOTAL_DAYS; }

export function doneToday(state, now = Date.now()) {
  const today = isoDate(now);
  return state.sessions.some((x) => x.date === today);
}

// Label for the current day on Today ("Repeat 1 of 2", "Part 2", ...)
export function dayLabel(rec) {
  if (rec.status === 'repeat' || (rec.status === 'in_progress' && rec.prevStatus === 'repeat')) return `Repeat ${rec.repeats} of ${MAX_REPEATS}`;
  if (rec.status === 'split' || (rec.status === 'in_progress' && rec.prevStatus === 'split')) return 'Part 2';
  if (rec.status === 'skipped') return 'Skipped';
  return '';
}

// ---------- Plan summaries

export function weakSpots(state) {
  const out = [];
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const r = dayRec(state, d);
    if (r.status === 'flagged' || r.tooHard) out.push({ day: d, flagged: r.status === 'flagged', tooHard: !!r.tooHard });
  }
  return out;
}

export function summary(state, lessons) {
  let passed = 0, tests = 0, testsPassed = 0, skipped = 0;
  for (const l of lessons) {
    const r = dayRec(state, l.day);
    if (r.status === 'passed') passed++;
    if (r.status === 'skipped') skipped++;
    if (l.type === 'Test') { tests++; if (r.status === 'passed') testsPassed++; }
  }
  return { passed, tests, testsPassed, skipped, weak: weakSpots(state) };
}

// ---------- stored copies from older versions

export function migrate(raw) {
  const base = newState(raw && raw.createdAt ? raw.createdAt : Date.now());
  const s = { ...base, ...raw, settings: { ...base.settings, ...(raw.settings || {}) } };
  s.schema = SCHEMA;
  return s;
}


// ---------- cross-device sync: merge two copies of progress
// Never loses work: sessions are unioned, each day keeps its furthest-along record,
// each tempo keeps its most recent change. Merging a state with itself returns it unchanged.

const STATUS_RANK = { todo: 0, skipped: 0, in_progress: 1, split: 2, repeat: 2, flagged: 3, passed: 4 };

function pickDay(a, b) {
  if (!a) return b;
  if (!b) return a;
  const pa = a.attempts || 0, pb = b.attempts || 0;
  let win = a, lose = b;
  if (pb > pa || (pb === pa && (STATUS_RANK[b.status] ?? 0) > (STATUS_RANK[a.status] ?? 0))) { win = b; lose = a; }
  const notes = [...(a.notes || [])];
  for (const n of b.notes || []) if (!notes.some((m) => m.at === n.at && m.text === n.text)) notes.push(n);
  notes.sort((x, y) => x.at - y.at);
  return { ...win, tooHard: !!(a.tooHard || b.tooHard), notes, passedAt: win.passedAt || lose.passedAt };
}

function pickTempo(a, b) {
  if (!a) return b;
  if (!b) return a;
  const best = Math.max(a.best || 0, b.best || 0);
  const newer = (b.at || 0) > (a.at || 0) ? b : (a.at || 0) > (b.at || 0) ? a : (b.bpm > a.bpm ? b : a);
  return { ...newer, best };
}

export function mergeStates(a, b) {
  if (!a) return b;
  if (!b) return a;
  // A copy that hasn't been set up yet (no placement) never outranks one that has.
  const newer = !!a.placement !== !!b.placement ? (a.placement ? a : b) : (b.updatedAt || 0) > (a.updatedAt || 0) ? b : a;
  const out = clone(newer);
  out.createdAt = Math.min(a.createdAt || Infinity, b.createdAt || Infinity);
  out.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
  out.placement = newer.placement || a.placement || b.placement || null;
  out.refresherDone = !!(a.refresherDone || b.refresherDone);
  if (a.refresherSeen || b.refresherSeen) out.refresherSeen = true;
  out.moveBackOffered = !!(a.moveBackOffered || b.moveBackOffered);
  out.lastExport = Math.max(a.lastExport || 0, b.lastExport || 0) || null;
  out.settings = { ...(a.settings || {}), ...(b.settings || {}), ...(newer.settings || {}) };

  out.days = {};
  for (const d of new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})])) out.days[d] = clone(pickDay((a.days || {})[d], (b.days || {})[d]));
  out.tempos = {};
  for (const k of new Set([...Object.keys(a.tempos || {}), ...Object.keys(b.tempos || {})])) out.tempos[k] = clone(pickTempo((a.tempos || {})[k], (b.tempos || {})[k]));

  const seen = new Set();
  out.sessions = [...(a.sessions || []), ...(b.sessions || [])]
    .filter((x) => { const key = `${x.day}|${x.at}|${x.outcome}`; if (seen.has(key)) return false; seen.add(key); return true; })
    .sort((x, y) => x.at - y.at);

  // Today = the newer copy's day, moved past anything the other device finished.
  let cur = newer.current;
  if (cur <= TOTAL_DAYS && isDone(dayRec(out, cur))) cur = nextOpenDay(out, cur);
  out.current = Math.max(1, cur);
  return out;
}

// ---------- Plan search
// Every word must appear somewhere in the lesson. Lessons whose Learn/Play headings match come first.
export function searchLessons(lessons, query) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out = [];
  for (const l of lessons) {
    const title = `${l.learn_title} ${l.play_title}`.toLowerCase();
    const body = [l.learn_title, l.play_title, ...l.learn, ...l.play, ...(l.check || []), l.pass_, l.mistake].join(' ').toLowerCase();
    if (!words.every((w) => body.includes(w))) continue;
    out.push({ day: l.day, inTitle: words.every((w) => title.includes(w)) });
  }
  return out.sort((a, b) => (b.inTitle - a.inTitle) || (a.day - b.day));
}
