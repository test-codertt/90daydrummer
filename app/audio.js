// Drum 90: synthesized drum sounds + a tiny loop sequencer (Web Audio). No sample files needed, so it works offline.

let ctx = null, master = null, noiseBuf = null, openHat = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    // iPhone: let the sound play even when the ring/silent switch is on (Safari 17+).
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ }
    ctx = new AC();
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -10; master.ratio.value = 4;
    const out = ctx.createGain(); out.gain.value = 0.9;
    master.connect(out).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function context() { return ensure(); }
// A metronome click at audio-clock time t (used by Play along).
export function clickAt(t, accent = false) { if (ensure()) VOICES.click(t, 0.9, accent); }

export function audioSupported() { return !!(window.AudioContext || window.webkitAudioContext); }

function env(g, t, peak, decay, attack = 0.001) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function noise(t, dur) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  return s;
}

function filt(type, f, q = 0.7) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

function tone(t, type, f0, f1, dur, vol) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
  const g = ctx.createGain(); env(g, t, vol, dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}

// 808-style metallic partials for cymbals
function metal(t, dur, vol, hp) {
  const g = ctx.createGain(); env(g, t, vol, dur);
  const h = filt('highpass', hp); const b = filt('bandpass', 10000, 0.6);
  for (const r of [2, 3, 4.16, 5.43, 6.79, 8.21]) {
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 40 * r;
    o.connect(b); o.start(t); o.stop(t + dur + 0.05);
  }
  b.connect(h).connect(g).connect(master);
  return g;
}

const VOICES = {
  kick(t, v) { tone(t, 'sine', 140, 42, 0.45, 1.1 * v); tone(t, 'triangle', 600, 100, 0.02, 0.25 * v); },
  sn(t, v) {
    const n = noise(t, 0.22); const g = ctx.createGain(); env(g, t, 0.75 * v, 0.18);
    n.connect(filt('highpass', 1200)).connect(g).connect(master);
    tone(t, 'triangle', 220, 160, 0.1, 0.5 * v);
  },
  hh(t, v, open) {
    if (openHat) { try { openHat.gain.cancelScheduledValues(t); openHat.gain.setTargetAtTime(0.0001, t, 0.01); } catch { /* ok */ } openHat = null; }
    const dur = open ? 0.45 : 0.05;
    const g = metal(t, dur, (open ? 0.35 : 0.3) * v, 7000);
    const n = noise(t, dur); const ng = ctx.createGain(); env(ng, t, (open ? 0.18 : 0.22) * v, dur);
    n.connect(filt('highpass', 8000)).connect(ng).connect(master);
    if (open) openHat = g;
  },
  hf(t, v) { // hi-hat foot "chick"
    if (openHat) { try { openHat.gain.setTargetAtTime(0.0001, t, 0.01); } catch { /* ok */ } openHat = null; }
    const n = noise(t, 0.04); const g = ctx.createGain(); env(g, t, 0.25 * v, 0.035);
    n.connect(filt('bandpass', 4500, 1.2)).connect(g).connect(master);
  },
  ride(t, v) { metal(t, 0.9, 0.22 * v, 5000); tone(t, 'sine', 2400, 2350, 0.5, 0.06 * v); },
  crash(t, v) {
    metal(t, 1.6, 0.3 * v, 4000);
    const n = noise(t, 1.6); const g = ctx.createGain(); env(g, t, 0.35 * v, 1.5, 0.003);
    n.connect(filt('highpass', 5000)).connect(g).connect(master);
  },
  t1(t, v) { tone(t, 'sine', 240, 170, 0.35, 0.9 * v); },
  t2(t, v) { tone(t, 'sine', 185, 130, 0.38, 0.9 * v); },
  ft(t, v) { tone(t, 'sine', 125, 85, 0.45, 1.0 * v); },
  click(t, v, accent) { tone(t, 'sine', accent ? 1600 : 1100, accent ? 1600 : 1100, 0.03, 0.22 * v); },
  wood(t, v) { // neutral "clap" for reading lines
    const n = noise(t, 0.08); const g = ctx.createGain(); env(g, t, 0.6 * v, 0.07);
    n.connect(filt('bandpass', 1800, 2)).connect(g).connect(master);
    tone(t, 'triangle', 700, 650, 0.05, 0.3 * v);
  },
};

const HANDS = ['sn', 't1', 't2', 'ft'];

// Turn a bar's audio data into a list of {step, voice, vol, open, flam}
export function barEvents(a) {
  const ev = [];
  const has = (k, s) => (a[k] || []).includes(s);
  for (const [voice, steps] of Object.entries(a.hits)) {
    for (const s of steps) {
      let vol = 0.7;
      if (has('accent', s) && HANDS.includes(voice)) vol = 1.0;
      if (has('ghost', s) && voice === 'sn') vol = 0.16;
      ev.push({ step: s, voice, vol, open: voice === 'hh' && has('open', s), flam: has('flam', s) && HANDS.includes(voice) });
    }
  }
  return ev;
}

// Reading lines: beats are in quarter notes; we play them on an 8th-note grid (or 16th if needed).
export function readPattern(a) {
  const sub = a.beats.every((b) => Number.isInteger(b * 2)) ? 2 : 4;
  const steps = Math.round(a.length * sub);
  return { sub, steps, events: a.beats.map((b) => ({ step: Math.round(b * sub), voice: 'wood', vol: 0.9 })) };
}

export function patternFor(vis) {
  const a = vis.audio;
  if (vis.kind === 'read') return { ...readPattern(a), crash: false };
  return { sub: a.sub, steps: 4 * a.sub, events: barEvents(a), crash: !!a.crash_next };
}

// ---------- player (one at a time)

let player = null;

export function stop() {
  if (!player) return;
  clearInterval(player.timer); cancelAnimationFrame(player.raf);
  const p = player; player = null;
  p.onStop && p.onStop();
}

export function isPlaying(id) { return !!player && player.id === id; }

// play(vis, {bpm, id, onStep(step), onStop()}) loops the bar until stop() is called.
export function play(vis, { bpm = 60, id = vis.src, click = true, onStep, onStop } = {}) {
  stop();
  if (!ensure()) return false;
  const pat = patternFor(vis);
  const stepDur = 60 / bpm / pat.sub;
  const perBeat = pat.sub;
  const queue = [];
  const p = { id, onStop, onStep, timer: 0, raf: 0, next: ctx.currentTime + 0.08, step: 0, loop: 0 };
  player = p;
  const byStep = new Map();
  for (const e of pat.events) { if (!byStep.has(e.step)) byStep.set(e.step, []); byStep.get(e.step).push(e); }

  function schedule() {
    while (p.next < ctx.currentTime + 0.12) {
      const t = p.next, s = p.step;
      if (click && s % perBeat === 0) VOICES.click(t, 0.8, s === 0);
      if (s === 0 && p.loop > 0 && pat.crash) { VOICES.crash(t, 0.8); VOICES.kick(t, 0.8); }
      for (const e of byStep.get(s) || []) {
        if (e.flam) VOICES[e.voice](t - 0.03, 0.22);
        VOICES[e.voice](t, e.vol, e.open);
      }
      queue.push({ t, s });
      p.step++;
      if (p.step >= pat.steps) { p.step = 0; p.loop++; }
      p.next += stepDur;
    }
  }
  function frame() {
    if (player !== p) return;
    while (queue.length && queue[0].t <= ctx.currentTime) { const q = queue.shift(); p.onStep && p.onStep(q.s); }
    p.raf = requestAnimationFrame(frame);
  }
  schedule();
  p.timer = setInterval(schedule, 25);
  p.raf = requestAnimationFrame(frame);
  return true;
}

// Count syllables shown under the player, one per step.
export function countLabels(sub, steps) {
  const per = { 1: ['#'], 2: ['#', '+'], 3: ['#', 'trip', 'let'], 4: ['#', 'e', '+', 'a'] }[sub] || ['#'];
  const out = [];
  for (let i = 0; i < steps; i++) {
    const beat = Math.floor(i / sub) % 4 + 1;
    const syl = per[i % sub];
    out.push(syl === '#' ? String(beat) : syl);
  }
  return out;
}
