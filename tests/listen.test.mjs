// Listening maths (Play along): onset timing, drum naming from a learned kit, and bar scoring.
// Uses crude synthetic drums, so it proves the maths, not accuracy on a real kit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupAccept, noiseFrom, OnsetDetector, learnTemplate, classify, Scorer, expectedHits, timingOffset, tendency, DRUMS } from '../app/listen-dsp.js';
import { makeSynth, render, run, SR } from './synth-drums.mjs';

// Measure the room like the app's "stay quiet" step.
function detector(quiet) {
  const d = new OnsetDetector(SR); const f = [];
  d.onFrame = (flux, rms, bands) => f.push([flux, rms, bands]);
  run(d, quiet);
  const det = new OnsetDetector(SR); det.setNoise(noiseFrom(f));
  return det;
}
const quiet = render([], 2);

function learnKit(seed) {
  const S = makeSynth(seed), drums = {};
  for (const n of DRUMS) {
    const hits = []; let t = 0.3;
    for (let k = 0; k < 5; k++) { hits.push({ t, sound: S[n](0.6 + 0.4 * S.rand()) }); t += 0.9; }
    const os = run(detector(quiet), render(hits, t + 0.5, { seed: seed + 11 })).reduce(setupAccept, []);
    assert.equal(os.length, 5, `setup heard 5 ${n} hits`);
    drums[n] = learnTemplate(os);
  }
  return { drums, click: null };
}

test('finds each hit within 5 ms and no extra hits', () => {
  const S = makeSynth(3), hits = []; let t = 0.4;
  for (const n of DRUMS) for (let k = 0; k < 3; k++) { hits.push({ t, n, sound: S[n](0.5 + 0.5 * S.rand()) }); t += 0.4; }
  const os = run(detector(quiet), render(hits, t + 1));
  assert.equal(os.length, hits.length);
  os.forEach((o, i) => assert.ok(Math.abs(o.t - hits[i].t) < 0.005, `${hits[i].n} at ${hits[i].t}: ${o.t}`));
});

test('silence and room noise give no hits', () => {
  assert.equal(run(detector(quiet), render([], 3, { seed: 99 })).length, 0);
});

test('names single drums from a learned kit (synthetic: at least 95%)', () => {
  const model = learnKit(5);
  const S = makeSynth(21), hits = []; let t = 0.4;
  for (let k = 0; k < 64; k++) { const n = DRUMS[Math.floor(S.rand() * DRUMS.length)]; hits.push({ t, n, sound: S[n](0.4 + 0.6 * S.rand()) }); t += 0.35 + 0.3 * S.rand(); }
  const os = run(detector(quiet), render(hits, t + 1, { seed: 4 }));
  assert.equal(os.length, hits.length);
  const right = os.filter((o, i) => { const c = classify(o.feat, model, [], o.mask); return c.drums.length === 1 && c.drums[0] === hits[i].n; }).length;
  assert.ok(right / hits.length >= 0.95, `named ${right}/${hits.length}`);
});

test('hears two drums at once when they are due (snare + hi-hat is the hardest: at least 85%)', () => {
  const model = learnKit(5);
  const S = makeSynth(33), hits = []; let t = 0.4;
  const pairs = [['kick', 'hh'], ['kick', 'crash'], ['sn', 'hh']];
  for (let k = 0; k < 18; k++) { const p = pairs[k % 3]; const a = S[p[0]](0.8), b = S[p[1]](0.8); const m = new Float32Array(Math.max(a.length, b.length)); a.forEach((x, i) => (m[i] += x)); b.forEach((x, i) => (m[i] += x)); hits.push({ t, p, sound: m }); t += 0.6; }
  const os = run(detector(quiet), render(hits, t + 1));
  assert.equal(os.length, hits.length);
  const right = os.filter((o, i) => classify(o.feat, model, hits[i].p, o.mask).drums.sort().join() === [...hits[i].p].sort().join()).length;
  assert.ok(right / hits.length >= 0.85, `pairs ${right}/${hits.length}`);
});

const bar = { steps: 4, sub: 1, crash: false, events: [{ step: 0, voice: 'kick' }, { step: 0, voice: 'hh' }, { step: 1, voice: 'sn' }, { step: 1, voice: 'hh' }, { step: 2, voice: 'hh' }, { step: 2, voice: 'kick' }, { step: 3, voice: 'sn' }, { step: 3, voice: 'hh' }, { step: 3, voice: 'hf' }] };

test('expected hits skip the hi-hat foot and merge duplicates', () => {
  const e = expectedHits(bar);
  assert.equal(e.length, 8);
  assert.ok(!e.some((x) => x.voice === 'hf'));
});

test('scorer: on time, early, late, wrong drum, missed, extra and clean bars', () => {
  const sc = new Scorer({ pattern: bar, stepDur: 0.5, start: 10, learned: DRUMS });
  // bar 0 played perfectly
  for (const s of [0, 1, 2, 3]) sc.hit({ t: 10 + s * 0.5 + 0.01, drums: s % 2 ? ['sn', 'hh'] : ['kick', 'hh'] });
  // bar 1: early kick+hh, late snare, wrong drum (tom for snare), a miss, and an extra hit
  let fb = sc.hit({ t: 12 - 0.06, drums: ['kick', 'hh'] });
  assert.deepEqual(fb.map((f) => f.kind), ['early', 'early']);
  assert.deepEqual(sc.tick(12.13), [{ bar: 0, total: 8, right: 8, extra: 0, clean: true }]);
  fb = sc.hit({ t: 12.5 + 0.05, drums: ['sn', 'hh'] });
  assert.deepEqual(fb.map((f) => f.kind), ['late', 'late']);
  fb = sc.hit({ t: 13.0, drums: ['hh'] });          // kick missing on step 2
  fb = sc.hit({ t: 13.25, drums: ['sn'] });         // between steps: extra
  assert.equal(fb[0].kind, 'extra');
  fb = sc.hit({ t: 13.5, drums: ['t1', 'hh'] });
  assert.deepEqual(fb.map((f) => f.kind).sort(), ['good', 'wrong']);
  const [b1] = sc.tick(14.2);
  assert.equal(b1.clean, false);
  assert.equal(b1.extra, 1);
  assert.equal(sc.inst.find((i) => i.bar === 1 && i.step === 2 && i.voice === 'kick').res, 'miss');
  assert.equal(sc.summary().best, 1);
});

test('scorer timing-only mode: one hit covers everything due at that moment', () => {
  const sc = new Scorer({ pattern: bar, stepDur: 0.5, start: 0, learned: null });
  const fb = sc.hit({ t: 0.02, drums: null });
  assert.deepEqual(fb.map((f) => f.kind), ['good', 'good']);
  for (const s of [1, 2, 3]) sc.hit({ t: s * 0.5, drums: null });
  assert.equal(sc.tick(2.2)[0].clean, true);
});

test('a drum the kit was not taught is accepted on any drum', () => {
  const sc = new Scorer({ pattern: { steps: 4, sub: 1, events: [{ step: 0, voice: 'ride' }] }, stepDur: 0.5, start: 0, learned: ['kick', 'sn', 'hh'] });
  assert.equal(sc.hit({ t: 0, drums: ['hh'] })[0].kind, 'good');
});

test('timing calibration and rushing/dragging advice', () => {
  const clicks = [0, 0.75, 1.5, 2.25, 3, 3.75, 4.5, 5.25];
  assert.ok(Math.abs(timingOffset(clicks.map((c) => c + 0.09), clicks, 0.75) - 0.09) < 1e-9);
  assert.equal(timingOffset([0.1], clicks, 0.75), null);
  assert.match(tendency({ samples: 10, meanErr: -0.03 }), /early/);
  assert.match(tendency({ samples: 10, meanErr: 0.025 }), /late/);
  assert.match(tendency({ samples: 10, meanErr: 0.004 }), /centred/);
  assert.equal(tendency({ samples: 3, meanErr: 0.1 }), '');
});

test('dueAt lists the drums due at the nearest moment', () => {
  const sc = new Scorer({ pattern: bar, stepDur: 0.5, start: 0, learned: DRUMS });
  assert.deepEqual(sc.dueAt(0.51).sort(), ['hh', 'sn']);
  assert.deepEqual(sc.dueAt(0.25), []);
});
