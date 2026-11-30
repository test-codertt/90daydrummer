// Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../app/logic.js';

const DATA = JSON.parse(readFileSync(new URL('../content/lessons.json', import.meta.url)));
const lesson = (d) => DATA.lessons[d - 1];
const T0 = new Date('2026-12-01T09:00:00').getTime();
const DAY = 86400000;
const fb = (o = {}) => ({ difficulty: 'right', instructions: 'clear', time: 'enough', ...o });

function fresh(start = 1) { return L.applyPlacement(L.newState(T0), start, null, T0); }
function finish(s, d, outcome, f, t = T0) { return L.finishLesson(s, lesson(d), outcome, fb(f), t); }

// ---------- content sanity
test('lessons.json has 90 days in order and 10 rhythms', () => {
  assert.equal(DATA.lessons.length, 90);
  DATA.lessons.forEach((l, i) => assert.equal(l.day, i + 1));
  assert.equal(DATA.rhythms.length, 10);
});

test('every bar audio step is inside its bar', () => {
  for (const l of DATA.lessons) for (const v of L.lessonVisuals(l)) {
    if (v.kind !== 'bar' || !v.audio) continue;
    const n = 4 * v.audio.sub;
    for (const steps of Object.values(v.audio.hits)) for (const s of steps) assert.ok(s >= 0 && s < n, `day ${l.day} ${v.src}`);
  }
});

// ---------- day lengths
test('day minutes follow the caps', () => {
  assert.equal(L.dayMinutes(1, 'Full'), 60);
  assert.equal(L.dayMinutes(8, 'Full'), 75);
  assert.equal(L.dayMinutes(15, 'Full'), 90);
  assert.equal(L.dayMinutes(22, 'Full'), 105);
  assert.equal(L.dayMinutes(29, 'Full'), 120);
  assert.equal(L.dayMinutes(4, 'Light'), 60);
  assert.equal(L.dayMinutes(7, 'Test'), 45);
  assert.equal(L.dayPlan(40, 'Full', true).minutes, 30);
  assert.equal(L.dayPlan(40, 'Full', true).blocks.reduce((a, b) => a + b.min, 0), 30);
  assert.equal(L.dayPlan(40, 'Full', false).blocks.reduce((a, b) => a + b.min, 0), 120);
  // theory first, warm-up only once strokes are learned (Day 3+), every day adds up
  assert.deepEqual(L.dayPlan(1, 'Full', false).blocks.map((b) => b.id), ['learn', 'play']);
  assert.deepEqual(L.dayPlan(3, 'Full', false).blocks.map((b) => b.id), ['learn', 'warm', 'play']);
  for (const l of DATA.lessons) for (const short of [false, true]) {
    const p = L.dayPlan(l.day, l.type, short);
    assert.equal(p.blocks.reduce((a, b) => a + b.min, 0), p.minutes, `day ${l.day}`);
    assert.ok(p.blocks.every((b) => b.min > 0));
  }
});

// ---------- start / skip ahead
test('placement marks earlier days skipped, never deletes, refresher only past Day 2', () => {
  const s = fresh(15);
  assert.equal(s.current, 15);
  for (let d = 1; d < 15; d++) assert.equal(L.dayRec(s, d).status, 'skipped');
  assert.equal(L.dayRec(s, 15).status, 'todo');
  assert.equal(s.refresherDone, false);
  assert.equal(fresh(1).refresherDone, true);
  // a skipped day can still be opened and passed without moving Today
  const o = L.openLesson(s, 3);
  const r = L.finishLesson(o, lesson(3), 'passed', fb(), T0);
  assert.equal(L.dayRec(r.state, 3).status, 'passed');
  assert.equal(r.state.current, 15);
});

// ---------- tempo
test('new exercise starts at 60, +5 only after a pass', () => {
  let s = fresh();
  const k = L.exerciseKeys(lesson(8))[0];
  assert.equal(L.tempoFor(s, k), 60);
  s = finish(s, 8, 'notyet').state;
  assert.equal(L.tempoFor(s, k), 60);
  s = finish(s, 8, 'passed').state;
  assert.equal(L.tempoFor(s, k), 65);
  assert.equal(s.tempos[k].best, 60);
});

test('same pattern keeps its tempo across days (Rhythm 1 on Day 8 and Day 10)', () => {
  const r1 = L.exerciseKey(DATA.rhythms[0]);
  assert.ok(L.exerciseKeys(lesson(8)).includes(r1));
  assert.ok(L.exerciseKeys(lesson(10)).includes(r1));
});

// ---------- not yet / repeats
test('Not yet: repeat next day, max 2 repeats, then move on and flag for Day 86', () => {
  let s = L.openLesson(fresh(5), 5);
  let r = finish(s, 5, 'notyet');
  assert.equal(L.dayRec(r.state, 5).status, 'repeat');
  assert.equal(r.state.current, 5);
  assert.equal(r.advice[0].kind, 'repeat');
  r = finish(r.state, 5, 'notyet');
  assert.equal(L.dayRec(r.state, 5).repeats, 2);
  assert.equal(r.state.current, 5);
  r = finish(r.state, 5, 'notyet');
  assert.equal(L.dayRec(r.state, 5).status, 'flagged');
  assert.equal(r.advice[0].kind, 'flagged');
  assert.equal(r.state.current, 6);
  assert.deepEqual(L.weakSpots(r.state).map((w) => w.day), [5]);
});

test('Passed moves Today to the next open day', () => {
  let s = fresh();
  s = finish(s, 1, 'passed').state;
  assert.equal(s.current, 2);
  assert.equal(L.dayRec(s, 1).status, 'passed');
});

test('finishing Day 90 completes the course', () => {
  let s = fresh(29);
  s = { ...s, current: 90 };
  s = finish(s, 90, 'passed').state;
  assert.ok(L.isComplete(s));
});

// ---------- feedback rules
test('Too easy + passed: +5 and offer to start the next day early', () => {
  const r = finish(fresh(), 8, 'passed', { difficulty: 'easy' });
  assert.deepEqual(r.advice[0], { kind: 'easy', next: 9 });
  assert.equal(L.tempoFor(r.state, L.exerciseKeys(lesson(8))[0]), 65);
});

test('Too hard + not yet: repeat 10 BPM slower, at most twice, then flag', () => {
  let s = fresh();
  const k = L.exerciseKeys(lesson(8))[0];
  s.tempos[k] = { bpm: 80, best: 75 };
  let r = finish(s, 8, 'notyet', { difficulty: 'hard' });
  assert.equal(r.advice[0].kind, 'slower');
  assert.equal(L.tempoFor(r.state, k), 70);
  r = finish(r.state, 8, 'notyet', { difficulty: 'hard' });
  assert.equal(L.tempoFor(r.state, k), 60);
  r = finish(r.state, 8, 'notyet', { difficulty: 'hard' });
  assert.equal(L.dayRec(r.state, 8).status, 'flagged');
  assert.equal(L.tempoFor(r.state, k), 60);
  assert.ok(L.dayRec(r.state, 8).tooHard);
});

test('slower never goes below 40 BPM', () => {
  let s = fresh();
  const k = L.exerciseKeys(lesson(8))[0];
  s.tempos[k] = { bpm: 45, best: 0 };
  const r = finish(s, 8, 'notyet', { difficulty: 'hard' });
  assert.equal(L.tempoFor(r.state, k), 40);
});

test('Too hard + passed: pass stands, tempo stays the same', () => {
  const r = finish(fresh(), 8, 'passed', { difficulty: 'hard' });
  assert.equal(L.dayRec(r.state, 8).status, 'passed');
  assert.equal(L.tempoFor(r.state, L.exerciseKeys(lesson(8))[0]), 60);
  assert.equal(r.advice[0].kind, 'hardPassed');
});

test('Needed more instructions: note saved, Guide suggested', () => {
  const r = finish(fresh(), 8, 'notyet', { instructions: 'more', note: 'step 3' });
  assert.equal(L.dayRec(r.state, 8).notes[0].text, 'step 3');
  assert.ok(r.advice.some((a) => a.kind === 'guide' && a.note === 'step 3'));
});

test('Needed more time + not yet: split across two days without using a repeat', () => {
  let r = finish(fresh(8), 8, 'notyet', { time: 'more' });
  assert.equal(L.dayRec(r.state, 8).status, 'split');
  assert.equal(L.dayRec(r.state, 8).repeats, 0);
  assert.equal(r.state.current, 8);
  // second time it becomes a normal repeat
  r = finish(r.state, 8, 'notyet', { time: 'more' });
  assert.equal(L.dayRec(r.state, 8).status, 'repeat');
});

test('Needed more time 3 sessions running: suggest the 30-minute day', () => {
  let s = fresh();
  let r = finish(s, 1, 'passed', { time: 'more' }, T0);
  assert.ok(!r.advice.some((a) => a.kind === 'thirty'));
  r = finish(r.state, 2, 'passed', { time: 'more' }, T0 + DAY);
  assert.ok(!r.advice.some((a) => a.kind === 'thirty'));
  r = finish(r.state, 3, 'passed', { time: 'more' }, T0 + 2 * DAY);
  assert.ok(r.advice.some((a) => a.kind === 'thirty'));
  // not suggested if already on 30-minute days
  const s2 = { ...r.state, settings: { ...r.state.settings, short: true } };
  const r2 = finish(s2, 4, 'passed', { time: 'more' }, T0 + 3 * DAY);
  assert.ok(!r2.advice.some((a) => a.kind === 'thirty'));
});

test('Two too-hard ticks in the first week after placement: suggest moving back a stage, once', () => {
  let s = fresh(15);
  let r = finish(s, 15, 'passed', { difficulty: 'hard' });
  assert.ok(!r.advice.some((a) => a.kind === 'moveBack'));
  r = finish(r.state, 16, 'notyet', { difficulty: 'hard' });
  const mb = r.advice.find((a) => a.kind === 'moveBack');
  assert.deepEqual(mb, { kind: 'moveBack', to: 8 });
  r = finish(r.state, 16, 'notyet', { difficulty: 'hard' });
  assert.ok(!r.advice.some((a) => a.kind === 'moveBack'));
  // accept: days 8-14 come back as todo, Today = 8, passed days kept
  const m = L.moveBack(r.state);
  assert.equal(m.current, 8);
  for (let d = 8; d < 15; d++) assert.equal(L.dayRec(m, d).status, 'todo');
  assert.equal(L.dayRec(m, 7).status, 'skipped');
  assert.equal(L.dayRec(m, 15).status, 'passed');
});

test('no move-back suggestion for people who started on Day 1', () => {
  let r = finish(fresh(1), 1, 'passed', { difficulty: 'hard' });
  r = finish(r.state, 2, 'passed', { difficulty: 'hard' });
  assert.ok(!r.advice.some((a) => a.kind === 'moveBack'));
});

// ---------- resumable
test('lesson resumes at the block where it stopped, with ticked steps', () => {
  let s = L.openLesson(fresh(), 6);
  assert.equal(L.dayRec(s, 6).block, 'learn');
  s = L.toggleStep(s, 6, 'learn', 1);
  s = L.setBlock(s, 6, 'play');
  s = L.saveDraftFeedback(s, 6, { difficulty: 'easy' });
  const reopened = L.openLesson(JSON.parse(JSON.stringify(s)), 6);
  assert.equal(L.dayRec(reopened, 6).block, 'play');
  assert.equal(L.dayRec(reopened, 6).steps.learn1, true);
  assert.equal(L.dayRec(reopened, 6).draftFb.difficulty, 'easy');
  assert.throws(() => L.setBlock(s, 6, 'nope'));
});

test('reopening a passed day starts again at Learn and keeps its status', () => {
  let s = finish(fresh(), 1, 'passed').state;
  s = L.openLesson(s, 1);
  assert.equal(L.dayRec(s, 1).block, 'learn');
  assert.equal(L.dayRec(s, 1).status, 'passed');
});

test('a repeat day reopens at Learn, labelled as a repeat', () => {
  let s = L.openLesson(fresh(5), 5);
  s = finish(s, 5, 'notyet').state;
  assert.equal(L.dayRec(s, 5).block, 'result');
  s = L.openLesson(s, 5);
  assert.equal(L.dayRec(s, 5).block, 'learn');
  assert.equal(L.dayLabel(L.dayRec(s, 5)), 'Repeat 1 of 2');
});

test('done today is based on the calendar date', () => {
  const s = finish(fresh(), 1, 'passed', {}, T0).state;
  assert.ok(L.doneToday(s, T0 + 3600000));
  assert.ok(!L.doneToday(s, T0 + DAY));
});

test('functions never mutate their input', () => {
  const s = fresh();
  const snap = JSON.stringify(s);
  L.finishLesson(s, lesson(1), 'passed', fb(), T0);
  L.openLesson(s, 2); L.toggleStep(s, 2, 'learn', 0); L.moveBack(s);
  assert.equal(JSON.stringify(s), snap);
});


// ---------- cross-device merge
test('merge: a state merged with itself is unchanged', () => {
  const s = finish(fresh(8), 8, 'passed').state;
  assert.deepEqual(L.mergeStates(s, structuredClone(s)), s);
});

test('merge: work done on two devices is all kept', () => {
  const base = finish(fresh(1), 1, 'passed', {}, T0).state;           // both devices have Day 1
  const phone = finish(base, 2, 'passed', {}, T0 + DAY).state;        // phone does Day 2
  let laptop = L.openLesson(base, 2, T0 + DAY + 1000);                // laptop opened Day 2 but didn't finish
  laptop = L.toggleStep(laptop, 2, 'learn', 0);
  const m1 = L.mergeStates(phone, laptop), m2 = L.mergeStates(laptop, phone);
  for (const m of [m1, m2]) {
    assert.equal(L.dayRec(m, 1).status, 'passed');
    assert.equal(L.dayRec(m, 2).status, 'passed');
    assert.equal(m.current, 3);
    assert.equal(m.sessions.length, 2);
  }
});

test('merge: sessions are not duplicated and stay in time order', () => {
  const a = finish(fresh(1), 1, 'notyet', {}, T0).state;
  const b = finish(a, 1, 'passed', {}, T0 + DAY).state;
  const m = L.mergeStates(a, b);
  assert.deepEqual(m.sessions.map((x) => x.outcome), ['notyet', 'passed']);
});

test('merge: more attempts wins for a day; too-hard flag and notes are kept from both', () => {
  let a = finish(fresh(8), 8, 'notyet', { difficulty: 'hard' }, T0).state;
  let b = finish(fresh(8), 8, 'notyet', { instructions: 'more', note: 'step 2' }, T0 + 5).state;
  b = finish(b, 8, 'passed', {}, T0 + DAY).state;
  const m = L.mergeStates(a, b);
  assert.equal(L.dayRec(m, 8).status, 'passed');
  assert.ok(L.dayRec(m, 8).tooHard);
  assert.equal(L.dayRec(m, 8).notes[0].text, 'step 2');
});

test('merge: each tempo keeps its most recent change, best is the max', () => {
  const k = 'bar:x';
  const a = { ...fresh(), tempos: { [k]: { bpm: 80, best: 75, at: T0 } } };
  const b = { ...fresh(), tempos: { [k]: { bpm: 70, best: 70, at: T0 + DAY } } }; // too hard later: slowed down
  const m = L.mergeStates(a, b);
  assert.equal(m.tempos[k].bpm, 70);
  assert.equal(m.tempos[k].best, 75);
});

test('merge: a fresh device signing in picks up the existing progress', () => {
  const blank = L.newState(T0 + 2 * DAY);                    // no placement yet
  const used = finish(fresh(15), 15, 'passed', {}, T0).state;
  const m = L.mergeStates(blank, used);
  assert.equal(m.placement.startDay, 15);
  assert.equal(m.current, 16);
  assert.equal(L.dayRec(m, 3).status, 'skipped');
});

test('skip ahead: earlier untouched days skipped, passed days kept, Today moves', () => {
  let s = finish(fresh(1), 1, 'passed', {}, T0).state;
  s = L.skipTo(s, 15, T0 + 1000);
  assert.equal(s.current, 15);
  assert.equal(L.dayRec(s, 1).status, 'passed');
  for (let d = 2; d < 15; d++) assert.equal(L.dayRec(s, d).status, 'skipped');
  assert.equal(s.placement.startDay, 15);
  assert.equal(s.refresherDone, false); // skipped Day 2: gets the setup/grip/safety refresher
});

test('skip ahead: no refresher if Days 1 and 2 were done', () => {
  let s = finish(fresh(1), 1, 'passed', {}, T0).state;
  s = finish(s, 2, 'passed', {}, T0 + DAY).state;
  s = { ...s, refresherDone: false };
  assert.equal(L.skipTo(s, 29).refresherDone, true);
});

test('skip ahead: no second refresher once it has been seen', () => {
  const s = { ...fresh(1), refresherSeen: true };
  assert.equal(L.skipTo(s, 15).refresherDone, true);
});

test('skip ahead re-arms the move-back suggestion for the new start', () => {
  let s = L.skipTo(fresh(1), 15, T0);
  let r = finish(s, 15, 'notyet', { difficulty: 'hard' });
  r = finish(r.state, 15, 'notyet', { difficulty: 'hard' });
  assert.deepEqual(r.advice.find((a) => a.kind === 'moveBack'), { kind: 'moveBack', to: 8 });
  const again = L.skipTo(r.state, 29);
  assert.equal(again.moveBackOffered, false);
});

// ---------- Plan search
test('search: heading matches first, then body matches, all words required', () => {
  const r = L.searchLessons(DATA.lessons, 'paradiddle');
  assert.ok(r.length >= 3);
  assert.equal(r[0].day, 26);              // "The paradiddle"
  assert.ok(r.filter((x) => x.inTitle).every((x, i, a) => i === 0 || a[i - 1].day < x.day));
  const firstBodyOnly = r.findIndex((x) => !x.inTitle);
  if (firstBodyOnly > -1) assert.ok(r.slice(firstBodyOnly).every((x) => !x.inTitle));
  assert.deepEqual(L.searchLessons(DATA.lessons, '  '), []);
  assert.ok(L.searchLessons(DATA.lessons, 'TRIPLET fill').some((x) => x.day === 59));
  assert.deepEqual(L.searchLessons(DATA.lessons, 'zzzz'), []);
});

// ---------- tempo set by hand
test('setTempo: saves, clamps to 30-200, keeps best, and the pass rule carries on from it', () => {
  const k = L.exerciseKeys(lesson(8))[0];
  let s = L.setTempo(fresh(8), k, 72, T0);
  assert.equal(L.tempoFor(s, k), 72);
  assert.equal(L.tempoFor(L.setTempo(s, k, 5), k), 30);
  assert.equal(L.tempoFor(L.setTempo(s, k, 500), k), 200);
  s = finish(s, 8, 'passed').state;
  assert.equal(L.tempoFor(s, k), 77);
  assert.equal(s.tempos[k].best, 72);
});

test('setSlide remembers the slide per stage', () => {
  let s = L.setSlide(fresh(), 5, 'learn', 3);
  s = L.setSlide(s, 5, 'play', 2);
  assert.deepEqual(L.dayRec(s, 5).slide, { learn: 3, play: 2 });
});

// ---------- lesson sections (content/sections.json)
test('sections: every step used exactly once, visuals valid, headings and outcomes present', () => {
  const SEC = JSON.parse(readFileSync(new URL('../content/sections.json', import.meta.url)));
  for (const [day, sec] of Object.entries(SEC)) {
    if (day.startsWith('_')) continue;
    const l = lesson(Number(day));
    for (const part of ['learn', 'play']) {
      const used = sec[part].flatMap((x) => x.steps).sort((a, b) => a - b);
      assert.deepEqual(used, l[part].map((_, i) => i), `day ${day} ${part} steps`);
      for (const x of sec[part]) {
        assert.ok(x.title && x.title.length <= 40, `day ${day} title`);
        assert.ok(x.outcome && x.outcome.length > 10, `day ${day} outcome`);
        for (const v of x.vis || []) assert.ok((l.vis[part] || [])[v], `day ${day} ${part} vis ${v}`);
      }
      const shown = new Set(sec[part].flatMap((x) => x.vis || []));
      (l.vis[part] || []).forEach((_, i) => assert.ok(shown.has(i), `day ${day} ${part} vis ${i} not shown`));
    }
  }
});
