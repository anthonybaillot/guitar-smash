// Artificial guitar sounds for tests.

/** A plucked string whose higher harmonics fade first. Small speakers lose the lowest one. */
export function pluck(midi: number, seconds: number, sampleRate = 48000, level = 0.2): Float32Array {
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const out = new Float32Array(Math.round(seconds * sampleRate));
  const weakBass = Math.min(1, frequency / 200);
  for (let h = 1; h <= 10 && frequency * h < sampleRate / 2.5; h++) {
    const stretched = frequency * h * Math.sqrt(1 + 0.00006 * h * h);
    const strength = (h === 1 ? weakBass : 1) / h;
    for (let i = 0; i < out.length; i++) {
      const t = i / sampleRate;
      out[i]! += level * strength * Math.exp(-t * (2 + h)) * Math.sin(2 * Math.PI * stretched * t + h);
    }
  }
  return out;
}

export const distort = (samples: Float32Array, gain = 25, level = 0.2): Float32Array =>
  samples.map((s) => Math.tanh(s * gain) * level);

/** Hiss and mains hum, from a repeatable random sequence. */
export function addNoise(samples: Float32Array, level: number, sampleRate = 48000): Float32Array {
  let seed = 1;
  return samples.map((s, i) => {
    seed = (seed * 16807) % 2147483647;
    const hiss = (seed / 2147483647 - 0.5) * 2;
    return s + level * (hiss + Math.sin((2 * Math.PI * 50 * i) / sampleRate));
  });
}
