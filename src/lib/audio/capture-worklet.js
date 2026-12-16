// Runs on the browser's audio thread. Passes sound to the page in pieces of 512 samples.
const HOP = 512;

class Capture extends AudioWorkletProcessor {
  #hop = new Float32Array(HOP);
  #filled = 0;

  process([input]) {
    const samples = input?.[0];
    if (!samples) return true;
    this.#hop.set(samples, this.#filled);
    this.#filled += samples.length;
    if (this.#filled === HOP) {
      const end = (currentFrame + samples.length) / sampleRate;
      this.port.postMessage({ samples: this.#hop, end }, [this.#hop.buffer]);
      this.#hop = new Float32Array(HOP);
      this.#filled = 0;
    }
    return true;
  }
}

registerProcessor('capture', Capture);
