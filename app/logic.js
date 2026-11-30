// Drum 90: progress rules. Pure functions only (no DOM, no storage) so they can be unit-tested in Node.
// Every function that changes progress returns a NEW state object; the input is never mutated.

export const TOTAL_DAYS = 90;
export const SCHEMA = 1;
export const START_BPM = 60;
export const STEP_BPM = 5;      // +5 BPM only after a pass
export const SLOWER_BPM = 10;   // "Too hard": repeat 10 BPM slower
export const MIN_BPM = 40;
export const MAX_REPEATS = 2;   // "Not yet": repeat at most twice, then move on
export const STAGES = [1, 8, 15, 29]; // placement entry points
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

export function phaseOf(day) { return PHASES.find((p) => day >= p.from && day <= p.to); }

// Full days in Weeks 1-4 are capped at 60/75/90/105 min, then 120. Light = 60, Test = 45.
export function dayMinutes(day, type) {
  if (type === 'Light') return 60;
  if (type === 'Test') return 45;
  const w = weekOf(day);
  return w <= 4 ? [60, 75, 90, 105][w - 1] : 120;
}

// Blocks of a full 2-hour day (from the lessons PDF intro), scaled to today's length.
export const FULL_DAY_BLOCKS = [
  ['Warm-up', 10, '20 full strokes per hand, then singles at 60 BPM.'],
  ['Learn', 15, "Read today's Learn steps, count or clap it, answer the check question."],
  ['Hands', 25, "Today's stroke or hand pattern on the snare, 20 times without stopping."],
  ['Feet', 10, 'Kick and hi-hat pedal drills with the metronome.'],
  ['Play', 25, "Today's Play steps, built one limb at a time."],
  ['Fills and reading', 15, ''],
  ['Music', 15, 'Play along to songs, record yourself.'],
  ['Log', 5, 'Tempo reached, passed or not, any tension.'],
];
export const SHORT_DAY_BLOCKS = [
  ['Warm-up', 5, ''], ['Learn', 10, ''], ['Play', 10, ''], ['Log', 5, ''],
];

export function dayPlan(day, type, short) {
  if (short) return { minutes: 30, blocks: SHORT_DAY_BLOCKS.map(([n, m, t]) => ({ name: n, min: m, text: t })) };
  const minutes = dayMinutes(day, type);
  const f = minutes / 120;
  const blocks = FULL_DAY_BLOCKS.map(([n, m, t]) => ({ name: n, min: Math.max(5, Math.round((m * f) / 5) * 5), text: t }));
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
    placement: null, // {answers, startDay, at}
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

// answers: [q1, q2, q3, q4], each 0/1/2 (No / A little / Yes). q2..q4 may be missing if q1 = Never.
//  q1 Played drums before?          Never / A little / Yes regularly
//  q2 Rhythm 1 steadily at 70 BPM?   No / Slowly / Yes
//  q3 Read a bar (eighths + rest)?   No / Some / Yes
//  q4 Fill to crash on 1, 16ths?     Neither / Fills only / Both
export function placementDay(answers) {
  const [q1 = 0, q2 = 0, q3 = 0, q4 = 0] = answers || [];
  if (q1 === 0) return 1;                                   // never played: Day 1
  if (q2 === 2 && q3 === 2 && q4 >= 1) return 29;           // beat + reading + fills
  if (q2 === 2 && q3 >= 1) return 15;                       // beat yes + reads some
  if (q2 >= 1) return 8;                                    // a little + slow beat
  return 1;                                                 // mostly no
}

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

// ---------- export / import

export function exportState(state, now = Date.now()) {
  const s = { ...clone(state), lastExport: now };
  return JSON.stringify({ app: 'drum90', kind: 'progress', schema: SCHEMA, exportedAt: new Date(now).toISOString(), state: s }, null, 1);
}

export function migrate(raw) {
  const base = newState(raw && raw.createdAt ? raw.createdAt : Date.now());
  const s = { ...base, ...raw, settings: { ...base.settings, ...(raw.settings || {}) } };
  s.schema = SCHEMA;
  return s;
}

export function importState(text) {
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error("That file isn't a Drum 90 backup (it isn't valid JSON)."); }
  if (!obj || obj.app !== 'drum90' || obj.kind !== 'progress' || !obj.state) throw new Error("That file isn't a Drum 90 progress backup.");
  if (typeof obj.schema !== 'number' || obj.schema > SCHEMA) throw new Error('This backup comes from a newer version of Drum 90. Update the app, then import again.');
  const st = obj.state;
  if (typeof st.current !== 'number' || st.current < 1 || st.current > TOTAL_DAYS + 1) throw new Error('The backup is damaged (bad current day).');
  if (typeof st.days !== 'object' || st.days === null || Array.isArray(st.days)) throw new Error('The backup is damaged (days).');
  for (const k of Object.keys(st.days)) {
    const d = Number(k);
    if (!Number.isInteger(d) || d < 1 || d > TOTAL_DAYS) throw new Error(`The backup is damaged (day ${k}).`);
  }
  if (typeof st.tempos !== 'object' || st.tempos === null) throw new Error('The backup is damaged (tempos).');
  if (!Array.isArray(st.sessions)) throw new Error('The backup is damaged (sessions).');
  return migrate(st);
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
