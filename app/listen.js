// Drum 90: microphone input for Play along (optional). Browser glue around listen-dsp.js.
// Sound is analysed on the device as it arrives and is never recorded, stored or sent anywhere.
import * as Audio from './audio.js';
import { OnsetDetector } from './listen-dsp.js';

const KEY = 'drum90.ear.v1'; // the learned kit: sound profiles for this device's microphone, so kept on this device only

export function supported() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && Audio.audioSupported();
}

export function loadKit() {
  try { const k = JSON.parse(localStorage.getItem(KEY)); return k && k.v === 1 ? k : null; } catch { return null; }
}
export function saveKit(k) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...k, v: 1 })); return true; } catch { return false; }
}
export function forgetKit() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }

let live = null;

export function listening() { return !!live; }
export function now() { const c = Audio.context(); return c ? c.currentTime : 0; }
// Audio-clock time of the newest microphone sample analysed so far.
export function micTime() { return live && live.det.t0 !== null ? live.det.timeOf(live.det.n) : -1; }

// Starts the microphone. Calls onOnset({t, feat, level, mask}) for each hit heard.
export async function start({ onOnset, onFrame = null, onLevel = null, noise = null }) {
  stop();
  const ctx = Audio.context();
  if (!ctx) throw new Error('Sound is not available in this browser.');
  try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* older Safari */ }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) {
    throw new Error(e && e.name === 'NotAllowedError'
      ? 'The microphone is blocked. Allow it for this site in your browser settings, then try again.'
      : 'No microphone was found.');
  }
  if (ctx.state === 'suspended') await ctx.resume();
  const det = new OnsetDetector(ctx.sampleRate);
  if (noise) det.setNoise(noise);
  det.onFrame = onFrame;
  const me = { stream, det, src: ctx.createMediaStreamSource(stream), sink: ctx.createGain(), node: null };
  me.sink.gain.value = 0; me.sink.connect(ctx.destination);
  const handle = (d, t) => {
    if (live !== me) return;
    if (onLevel) { let p = 0; for (let i = 0; i < d.length; i++) p += d[i] * d[i]; onLevel(Math.sqrt(p / d.length)); }
    for (const o of det.push(d, t)) onOnset(o);
  };
  if (ctx.audioWorklet && window.AudioWorkletNode) {
    await ctx.audioWorklet.addModule('app/mic-worklet.js');
    me.node = new AudioWorkletNode(ctx, 'drum90-mic', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
    me.node.port.onmessage = (e) => handle(e.data.d, e.data.t);
  } else {
    me.node = ctx.createScriptProcessor(1024, 1, 1);
    me.node.onaudioprocess = (e) => handle(new Float32Array(e.inputBuffer.getChannelData(0)), e.playbackTime - 1024 / ctx.sampleRate);
  }
  me.src.connect(me.node); me.node.connect(me.sink);
  live = me;
  return det;
}

export function stop() {
  if (!live) return;
  const me = live; live = null;
  try { me.src.disconnect(); me.node.disconnect(); me.sink.disconnect(); } catch { /* already gone */ }
  if (me.node.port) me.node.port.onmessage = null;
  me.stream.getTracks().forEach((t) => t.stop());
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ }
}
