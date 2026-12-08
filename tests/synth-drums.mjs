// Test helper: crude synthetic drum hits (not real recordings) so the listening maths can be checked in Node.
export const SR = 48000;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function makeSynth(seed = 1) {
  const r = rng(seed);
  const noise = () => r() * 2 - 1;
  const hp = (x, a) => { const y = new Float32Array(x.length); let px = 0, py = 0; for (let i = 0; i < x.length; i++) { py = a * (py + x[i] - px); px = x[i]; y[i] = py; } return y; };
  const len = (s) => new Float32Array(Math.round(s * SR));
  const vary = (x, amt = 0.06) => x * (1 + (r() * 2 - 1) * amt);
  const sweep = (f0, f1, dur, decay, amp) => { const y = len(dur); let ph = 0; for (let i = 0; i < y.length; i++) { const t = i / SR; const f = f1 + (f0 - f1) * Math.exp(-t * 30); ph += 2 * Math.PI * f / SR; y[i] = amp * Math.sin(ph) * Math.exp(-t / decay); } return y; };
  const noiseHit = (dur, decay, amp, a) => { const n = len(dur).map(noise); const h = hp(hp(n, a), a); return h.map((x, i) => amp * x * Math.exp(-i / SR / decay)); };
  const metal = (dur, decay, amp, base) => { const y = len(dur); const rs = [2, 3, 4.16, 5.43, 6.79, 8.21]; const ph = rs.map(() => r() * 6); for (let i = 0; i < y.length; i++) { let s = 0; rs.forEach((k, j) => { s += Math.sign(Math.sin(2 * Math.PI * base * k * i / SR + ph[j])); }); y[i] = s; } return hp(hp(y, 0.6), 0.6).map((x, i) => amp * 0.15 * x * Math.exp(-i / SR / decay)); };
  const fade = (y) => { const n = Math.min(y.length, Math.round(0.02 * SR)); for (let i = 0; i < n; i++) y[y.length - 1 - i] *= i / n; return y; };
  const mix = (...xs) => { const n = Math.max(...xs.map((x) => x.length)); const y = new Float32Array(n); for (const x of xs) for (let i = 0; i < x.length; i++) y[i] += x[i]; return fade(y); };
  return {
    kick: (v = 1) => mix(sweep(vary(140), vary(48), 0.5, 0.15, 0.8 * v), noiseHit(0.01, 0.002, 0.2 * v, 0.7)),
    sn: (v = 1) => mix(noiseHit(0.3, 0.07, 0.5 * v, 0.85), sweep(vary(230), vary(180), 0.2, 0.04, 0.35 * v)),
    hh: (v = 1) => mix(noiseHit(0.12, 0.025, 1.6 * v, 0.2)), // closed hi-hat ~10-15 dB under the snare, like a real kit
    t1: (v = 1) => mix(sweep(vary(260), vary(200), 0.4, 0.12, 0.6 * v)),
    t2: (v = 1) => mix(sweep(vary(190), vary(140), 0.45, 0.14, 0.6 * v)),
    ft: (v = 1) => mix(sweep(vary(130), vary(90), 0.5, 0.16, 0.7 * v)),
    ride: (v = 1) => mix(metal(0.8, 0.5, 0.3 * v, vary(330, 0.02)), sweep(2400, 2400, 0.4, 0.15, 0.05 * v)),
    crash: (v = 1) => mix(noiseHit(1.2, 0.5, 0.35 * v, 0.5), metal(1.2, 0.5, 0.2 * v, vary(420, 0.02))),
    click: (v = 1) => mix(sweep(1100, 1100, 0.04, 0.01, 0.3 * v)),
    rand: r,
  };
}

// Place hits [{t, sound}] into a buffer with a little room noise.
export function render(hits, seconds, { noise = 0.002, seed = 7 } = {}) {
  const r = rng(seed);
  const y = new Float32Array(Math.round(seconds * SR));
  for (let i = 0; i < y.length; i++) y[i] = (r() * 2 - 1) * noise;
  for (const h of hits) { const at = Math.round(h.t * SR); for (let i = 0; i < h.sound.length && at + i < y.length; i++) y[at + i] += h.sound[i]; }
  return y;
}

// Feed a buffer through a detector in 512-sample chunks, like the browser does.
export function run(det, y, t0 = 0) {
  const out = [];
  for (let i = 0; i < y.length; i += 512) out.push(...det.push(y.subarray(i, i + 512), t0 + i / SR));
  out.push(...det.push(new Float32Array(SR * 0.2), t0 + y.length / SR)); // flush the last hit
  return out;
}
