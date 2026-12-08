// Drum 90: hearing the kit through the microphone. Pure maths only (no browser APIs) so it can be unit-tested in Node.
// 1. OnsetDetector finds each hit (spectral flux) and measures its sound as 16 frequency bands.
// 2. A kit model (one learned band profile per drum) names the drum(s) in each hit, including two at once (kick + hi-hat).
// 3. Scorer compares the hits with the bar: right drum, on time / early / late, wrong drum, missed, extra.

export const SIZE = 1024;           // FFT window (about 21 ms at 48 kHz)
export const HOP = 256;             // one analysis frame every ~5 ms
export const NB = 16;               // frequency bands, log-spaced 40 Hz - 14 kHz
const FEAT_FRAMES = 14;             // a hit's sound = the ~75 ms after it starts (longer than MIN_GAP, so a stronger peak can still take over)
const MIN_GAP = 0.06;               // two hits closer than 60 ms count as one (a flam is one hit)
const FLUX_MIN = 12;
const NOISE_X = 12;                 // a band counts as new sound at 12x the room's noise in it                // ignore tiny changes

export const DRUMS = ['kick', 'sn', 'hh', 't1', 't2', 'ft', 'ride', 'crash'];
export const DRUM_NAMES = { kick: 'Kick', sn: 'Snare', hh: 'Hi-hat', t1: 'Tom 1', t2: 'Tom 2', ft: 'Floor tom', ride: 'Ride', crash: 'Crash', click: 'Click' };

// ---------- FFT (radix 2, in place)
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const p = i + k, q = p + len / 2;
        const tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

function bandEdges(sr) {
  const lo = 40, hi = Math.min(14000, sr / 2 - 100), out = [];
  for (let b = 0; b <= NB; b++) out.push(Math.round(lo * Math.pow(hi / lo, b / NB) * SIZE / sr));
  for (let b = 1; b <= NB; b++) if (out[b] <= out[b - 1]) out[b] = out[b - 1] + 1;
  return out;
}

const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export class OnsetDetector {
  constructor(sampleRate) {
    this.sr = sampleRate;
    this.edges = bandEdges(sampleRate);
    this.maxBin = Math.min(SIZE / 2, Math.round(16000 * SIZE / sampleRate));
    this.win = new Float32Array(SIZE).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / SIZE));
    this.hist = new Float32Array(16384); this.n = 0;   // ring of recent samples; n = samples received
    this.t0 = null;                                     // stream time of sample 0
    this.pending = 0;
    this.prevLog = new Float32Array(SIZE / 2);
    this.frames = [];                                   // recent frames {end, flux, bands, rms}
    this.fluxHist = [];
    this.open = [];                                     // onsets still collecting their sound
    this.lastOnset = -1;
    this.noise = { flux: 0, rms: 0, power: 0 };
    this.onFrame = null;                                // optional (flux, rms) callback for calibration
    this.re = new Float64Array(SIZE); this.im = new Float64Array(SIZE);
  }

  // From ~2 s of silence: typical flux, loudness and band power of the room, so only real hits count.
  setNoise(noise) { this.noise = { flux: noise.flux || 0, rms: noise.rms || 0, power: noise.power || 0, bands: noise.bands || null }; }

  timeOf(idx) { return this.t0 + idx / this.sr; }

  // samples: Float32Array; t: stream time of samples[0]. Returns finished onsets [{t, feat, level}].
  push(samples, t) {
    if (this.t0 === null) this.t0 = t - this.n / this.sr;
    const out = [];
    for (let i = 0; i < samples.length; i++) {
      this.hist[this.n & 16383] = samples[i]; this.n++;
      if (++this.pending >= HOP && this.n >= SIZE) { this.pending = 0; this.frame(out); }
    }
    return out;
  }

  frame(out) {
    const end = this.n, re = this.re, im = this.im;
    let pow = 0;
    for (let i = 0; i < SIZE; i++) { const x = this.hist[(end - SIZE + i) & 16383]; pow += x * x; re[i] = x * this.win[i]; im[i] = 0; }
    fft(re, im);
    const bands = new Float64Array(NB);
    let flux = 0;
    for (let k = 1; k < this.maxBin; k++) {
      const p = re[k] * re[k] + im[k] * im[k];
      const lg = Math.log(1 + 100 * Math.sqrt(p));
      const d = lg - this.prevLog[k]; if (d > 0) flux += d;
      this.prevLog[k] = lg;
    }
    for (let b = 0; b < NB; b++) { let s = 0; for (let k = this.edges[b]; k < this.edges[b + 1]; k++) s += re[k] * re[k] + im[k] * im[k]; bands[b] = s; }
    const rms = Math.sqrt(pow / SIZE);
    const f = { end, flux, bands, rms };
    this.frames.push(f); if (this.frames.length > 40) this.frames.shift();
    if (this.onFrame) this.onFrame(flux, rms, bands);

    // sound of hits found earlier
    for (const o of this.open) o.frames.push(f);
    while (this.open.length && this.open[0].frames.length >= FEAT_FRAMES) this.emit(out, this.finish(this.open.shift()));

    // peak-pick the previous frame (one frame of look-ahead)
    const F = this.frames, m = F.length - 2;
    if (m >= 2 && this.n > SIZE + 6 * HOP) {
      const c = F[m];
      const recent = this.fluxHist.slice(-30);
      const med = median(recent), mad = median(recent.map((x) => Math.abs(x - med)));
      const thr = Math.max(med + Math.max(3 * mad, 0.2 * med) + 4, 1.4 * this.noise.flux, FLUX_MIN);
      const loud = c.rms > Math.max(3 * this.noise.rms, 1e-4) || F[m + 1].rms > Math.max(3 * this.noise.rms, 1e-4);
      const gap = (c.end - this.lastOnset) / this.sr;
      const peak = c.flux > thr && c.flux >= F[m - 1].flux && c.flux >= F[m + 1].flux && loud;
      const pending = this.open.length && this.open[this.open.length - 1];
      if (peak && (this.lastOnset < 0 || gap > MIN_GAP)) {
        this.lastOnset = c.end;
        // a new hit cuts the previous one's sound short
        for (const o of this.open) this.emit(out, this.finish(o));
        this.open = [{ start: c, pre: F.slice(Math.max(0, m - 4), m - 1), frames: [c, F[m + 1]] }];
      } else if (peak && pending && pending.start.end === this.lastOnset && c.flux > pending.start.flux) {
        // a stronger peak just after: the first one was ringing noise, the real hit starts here
        this.lastOnset = c.end;
        this.open[this.open.length - 1] = { start: c, pre: pending.pre, frames: [c, F[m + 1]] };
      }
      this.fluxHist.push(c.flux); if (this.fluxHist.length > 60) this.fluxHist.shift();
    }
  }

  // Drop false hits from a drum or cymbal that is still ringing: most of a real hit's sound is in bands where it adds
  // at least 25% to what is already sounding. A hi-hat on top of a ringing kick passes (its high bands are new).
  emit(out, o) {
    const nb = this.noise.bands || new Array(NB).fill(this.noise.power / NB);
    let fresh = 0;
    o.feat.forEach((x, b) => { if (x >= 0.25 * o.pre[b] && x >= NOISE_X * nb[b]) fresh += x; });
    const ring = fresh < 0.3 * o.level;
    if (o.level <= 2 * this.noise.power || ring) return;
    delete o.pre;
    out.push(o);
  }

  finish(o) {
    const feat = new Float64Array(NB);
    const fr = o.frames;
    for (const f of fr) for (let b = 0; b < NB; b++) feat[b] += f.bands[b] / fr.length;
    const pre = new Array(NB).fill(0);
    for (const f of o.pre) for (let b = 0; b < NB; b++) pre[b] += f.bands[b] / o.pre.length;
    // remove what was already ringing; where the ringing is most of what we hear, that band can't be trusted
    const mask = Array.from(feat, (x, b) => pre[b] < 0.8 * x);
    for (let b = 0; b < NB; b++) feat[b] = Math.max(0, feat[b] - pre[b]);
    let level = 0; for (let b = 0; b < NB; b++) level += feat[b];
    return { t: this.timeOf(this.attackIndex(o.start.end)), feat, level, pre, mask };
  }

  // The exact start of a hit: the 32-sample block with the biggest jump in energy, near the frame that triggered.
  attackIndex(end) {
    const B = 32, from = Math.max(end - 2 * HOP - 2 * B, this.n - 16000), to = end;
    let best = end - HOP, bestR = 0, e1 = 1e-12, e2 = 1e-12;
    for (let s = from; s + B <= to; s += B) {
      let e = 0; for (let i = s; i < s + B; i++) { const x = this.hist[i & 16383]; e += x * x; }
      const r = e / (e1 + e2 + 1e-9);
      if (s >= from + 2 * B && r > bestR) { bestR = r; best = s; }
      e2 = e1; e1 = e;
    }
    return best;
  }
}

// ---------- kit model

export function normalize(v) {
  let s = 0; for (const x of v) s += x;
  return Array.from(v, (x) => (s > 0 ? x / s : 0));
}

// feats: band vectors from ~5 hits of one drum -> its profile (a normalised average) + typical loudness.
export function learnTemplate(hits) {
  const prof = new Array(NB).fill(0);
  for (const h of hits) { const n = normalize(h.feat); for (let b = 0; b < NB; b++) prof[b] += n[b] / hits.length; }
  return { prof: normalize(prof), level: median(hits.map((h) => h.level)) };
}

// Matching works in decibels per band, so a quiet hi-hat on top of a loud kick still counts: when two drums sound
// together, each band is roughly as loud as the louder of the two ("log-max" mixing).
const DB_RANGE = 50;                 // look at the top 50 dB of a sound; anything quieter is treated as silence
const PAIR_PENALTY = 6;              // dB² a two-drum answer must win by
const EXPECT_BONUS = 0.75;           // what's due at this moment is a little more likely
const db = (x) => 10 * Math.log10(x + 1e-12);

function toDb(v) {
  const d = Array.from(v, db), top = Math.max(...d);
  return d.map((x) => Math.max(x - top, -DB_RANGE));
}

function fitDb(o, ts, use) {
  // gains g (dB) for each profile; model[b] = max_i(t_i[b] + g_i), floored like the observation
  let g = ts.map((t) => { let s = 0, n = 0; for (let b = 0; b < NB; b++) if (use[b] && t[b] > -30) { s += o[b] - t[b]; n++; } return n ? s / n : 0; });
  const model = () => o.map((_, b) => Math.max(-DB_RANGE, ...ts.map((t, i) => t[b] + g[i])));
  const owner = () => o.map((_, b) => { let k = 0; for (let i = 1; i < ts.length; i++) if (ts[i][b] + g[i] > ts[k][b] + g[k]) k = i; return k; });
  for (let it = 0; it < 6; it++) {
    // each profile is fitted to the bands where it is loud (within 30 dB of its peak) and wins
    const own = owner();
    g = ts.map((t, i) => {
      let s = 0, n = 0;
      for (let b = 0; b < NB; b++) if (use[b] && own[b] === i && t[b] > -30) { s += o[b] - t[b]; n++; }
      return n ? s / n : g[i];
    });
  }
  const m = model();
  let r = 0, n = 0; for (let b = 0; b < NB; b++) if (use[b]) { r += (o[b] - m[b]) ** 2; n++; }
  const own = owner(), owned = ts.map((t, i) => own.filter((k, b) => use[b] && k === i && t[b] + g[i] > -40).length);
  return { r: n ? r / n : Infinity, owned };
}

// model = { drums: {sn: {prof, level}, ...}, click: {prof}|null }. expected = drums due at this moment (optional).
// mask = bands that can be trusted (false where an earlier hit was still ringing loudly).
// Returns { drums: ['kick','hh'] | ['click'], score, margin } with the best explanation first.
export function classify(feat, model, expected = [], mask = null) {
  const o = toDb(feat);
  // trust every band if too few are clear (at least 4 loud ones needed)
  const use = mask && mask.filter((x, b) => x && o[b] > -40).length >= 4 ? mask : new Array(NB).fill(true);
  const keys = Object.keys(model.drums || {});
  const prof = (k) => toDb(k === 'click' ? model.click.prof : model.drums[k].prof);
  const P = Object.fromEntries([...keys, ...(model.click ? ['click'] : [])].map((k) => [k, prof(k)]));
  const cands = keys.map((k) => [k]);
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) cands.push([keys[i], keys[j]]);
  if (model.click) cands.push(['click']);
  const exp = [...new Set(expected)].filter((k) => keys.includes(k)).sort().join('+');
  const scored = cands.map((c) => {
    let { r, owned } = fitDb(o, c.map((k) => P[k]), use);
    const isExp = exp && [...c].sort().join('+') === exp;
    // both drums must really be heard; a pair that is due right now needs no extra proof
    if (c.length === 2) { if (Math.min(...owned) < (isExp ? 1 : 2)) r = Infinity; else if (!isExp) r += PAIR_PENALTY; }
    if (isExp) r *= EXPECT_BONUS;
    return { drums: c, score: r };
  }).sort((a, b) => a.score - b.score);
  if (!scored.length) return { drums: [], score: Infinity, margin: 0 };
  const best = scored[0];
  return { drums: best.drums, score: best.score, margin: scored[1] ? scored[1].score - best.score : 1 };
}

// ---------- scoring a bar played in a loop

export const GOOD = 0.035;   // within 35 ms = on time
export const OK = 0.08;      // up to 80 ms = early/late but counted

const VOICE = { hh: 'hh', ride: 'ride', crash: 'crash', sn: 'sn', t1: 't1', t2: 't2', ft: 'ft', kick: 'kick', wood: 'any' };

// pattern = Audio.patternFor(vis); learned = drums the model knows (others are accepted on any drum).
export function expectedHits(pattern) {
  const out = [];
  for (const e of pattern.events) {
    const v = VOICE[e.voice];
    if (!v) continue; // hi-hat foot is too quiet to hear reliably: not scored
    if (!out.some((x) => x.step === e.step && x.voice === v)) out.push({ step: e.step, voice: v });
  }
  return out.sort((a, b) => a.step - b.step);
}

export class Scorer {
  // start = time of step 0 of the first bar; stepDur in seconds.
  constructor({ pattern, stepDur, start, learned = null }) {
    this.hits = expectedHits(pattern);
    this.steps = pattern.steps; this.crash = !!pattern.crash;
    this.stepDur = stepDur; this.start = start; this.barDur = stepDur * pattern.steps;
    this.learned = learned ? new Set(learned) : null;  // null = timing only
    this.win = Math.min(0.12, 0.45 * stepDur);
    this.inst = []; this.made = -1;                     // expected hits, created a bar at a time
    this.extras = [];
    this.bars = []; this.streak = 0; this.best = 0;
    this.errs = [];
  }

  ensure(upTo) {
    while (this.made < upTo) {
      const L = ++this.made, base = this.start + L * this.barDur;
      const list = [...this.hits];
      if (this.crash && L > 0) { list.push({ step: 0, voice: 'crash' }); if (!list.some((h) => h.step === 0 && h.voice === 'kick')) list.push({ step: 0, voice: 'kick' }); }
      for (const h of list) this.inst.push({ bar: L, step: h.step, voice: h.voice, t: base + h.step * this.stepDur, res: null, err: 0, heard: null });
    }
  }

  // Drums still due near time t (helps tell two drums at once from one).
  dueAt(t) {
    this.ensure(this.barOf(t) + 1);
    const open = this.inst.filter((i) => !i.res && Math.abs(i.t - t) <= this.win);
    if (!open.length) return [];
    const first = open.sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
    return open.filter((i) => Math.abs(i.t - first.t) < 1e-6).map((i) => i.voice);
  }

  barOf(t) { return Math.floor((t - this.start + this.win) / this.barDur); }

  accepts(inst, drum) {
    if (inst.voice === 'any' || drum === inst.voice) return true;
    return !!this.learned && !this.learned.has(inst.voice); // a drum the model never learned: any drum counts
  }

  grade(inst, t) {
    inst.err = t - inst.t;
    inst.res = Math.abs(inst.err) <= GOOD ? 'good' : inst.err < 0 ? 'early' : 'late';
  }

  // onset: {t (corrected), drums: [...] or null for timing only}. Returns feedback for the screen.
  hit({ t, drums }) {
    if (t < this.start - this.win) return null;
    this.ensure(this.barOf(t) + 1);
    const open = this.inst.filter((i) => !i.res && Math.abs(i.t - t) <= this.win);
    const near = (list) => list.sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
    const fb = [];
    if (!drums || !this.learned) {
      const first = near([...open]);
      if (!first) { this.extras.push({ t, bar: this.barOf(t) }); return [{ kind: 'extra', t }]; }
      for (const i of open.filter((x) => Math.abs(x.t - first.t) < 1e-6)) { this.grade(i, t); fb.push({ kind: i.res, inst: i }); }
      this.errs.push(t - first.t);
      return fb;
    }
    const left = [];
    for (const d of drums) {
      const i = near(open.filter((x) => !x.res && this.accepts(x, d)));
      if (i) { this.grade(i, t); i.heard = d; this.errs.push(i.err); fb.push({ kind: i.res, inst: i }); } else left.push(d);
    }
    for (const d of left) {
      const i = near(open.filter((x) => !x.res));
      if (i) { i.res = 'wrong'; i.err = t - i.t; i.heard = d; fb.push({ kind: 'wrong', inst: i }); }
      else { this.extras.push({ t, bar: this.barOf(t), heard: d }); fb.push({ kind: 'extra', t, heard: d }); }
    }
    return fb;
  }

  // Call often with the current (corrected) time. Marks missed hits; returns bars that just finished.
  tick(now) {
    this.ensure(this.barOf(now) + 1);
    const done = [];
    for (const i of this.inst) if (!i.res && now > i.t + this.win) i.res = 'miss';
    while (this.bars.length <= this.made && now > this.start + (this.bars.length + 1) * this.barDur + this.win) {
      const L = this.bars.length, list = this.inst.filter((i) => i.bar === L);
      const extra = this.extras.filter((e) => e.bar === L).length;
      const right = list.filter((i) => i.res === 'good' || i.res === 'early' || i.res === 'late');
      const clean = extra === 0 && list.length > 0 && list.every((i) => (i.res === 'good' || i.res === 'early' || i.res === 'late') && Math.abs(i.err) <= OK);
      const bar = { bar: L, total: list.length, right: right.length, extra, clean };
      this.bars.push(bar);
      this.streak = clean ? this.streak + 1 : 0; this.best = Math.max(this.best, this.streak);
      done.push(bar);
    }
    return done;
  }

  summary() {
    const n = this.bars.length, clean = this.bars.filter((b) => b.clean).length;
    const total = this.bars.reduce((s, b) => s + b.total, 0), right = this.bars.reduce((s, b) => s + b.right, 0);
    const e = this.errs.slice(-40);
    const mean = e.length ? e.reduce((s, x) => s + x, 0) / e.length : 0;
    return { bars: n, clean, streak: this.streak, best: this.best, accuracy: total ? right / total : 0, meanErr: mean, samples: e.length };
  }
}

// "You're rushing" / "dragging" once there is enough evidence.
export function tendency(sum) {
  if (sum.samples < 8) return '';
  const ms = Math.round(sum.meanErr * 1000);
  if (ms <= -15) return `You're playing about ${-ms} ms early (rushing). Relax and let the click come to you.`;
  if (ms >= 15) return `You're playing about ${ms} ms late (dragging). Listen ahead for the next click.`;
  return 'Your timing is centred on the click. Nice.';
}

// Timing calibration: hits played along with clicks -> the delay between this device's mic and its speaker/ears.
export function timingOffset(onsetTimes, clickTimes, beat) {
  const d = [];
  for (const t of onsetTimes) {
    let best = null;
    for (const c of clickTimes) if (best === null || Math.abs(t - c) < Math.abs(t - best)) best = c;
    if (best !== null && Math.abs(t - best) < Math.min(0.3, beat * 0.45)) d.push(t - best);
  }
  if (d.length < 4) return null;
  return median(d);
}

// frames = [[flux, rms, bands], ...] recorded while the room is quiet -> noise profile for setNoise().
export function noiseFrom(frames) {
  const f = frames.slice(8);
  if (!f.length) return { flux: 0, rms: 0, power: 0, bands: null };
  const avg = (fn) => f.reduce((a, x) => a + fn(x), 0) / f.length;
  const bands = Array.from({ length: NB }, (_, b) => avg((x) => x[2][b]));
  return { flux: avg((x) => x[0]), rms: avg((x) => x[1]), power: bands.reduce((a, x) => a + x, 0), bands };
}

// Kit setup: keep a hit only if it is at least a tenth as loud as the loudest so far for this drum
// (drops the faint tail of a ringing cymbal). Returns the new list of kept hits.
export function setupAccept(kept, o) {
  const max = Math.max(o.level, ...kept.map((h) => h.level));
  return [...kept, o].filter((h) => h.level >= 0.1 * max);
}
