// Drum 90: passes microphone samples to the page in 512-sample chunks, each stamped with its audio-clock time.
class Drum90Mic extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(512); this.n = 0; this.t = 0; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        if (this.n === 0) this.t = currentTime + i / sampleRate;
        this.buf[this.n++] = ch[i];
        if (this.n === 512) { this.port.postMessage({ t: this.t, d: this.buf }, [this.buf.buffer]); this.buf = new Float32Array(512); this.n = 0; }
      }
    }
    return true;
  }
}
registerProcessor('drum90-mic', Drum90Mic);
