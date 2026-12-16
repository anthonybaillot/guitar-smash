// Single-note pitch detection using the McLeod Pitch Method (ADR-0008).

export interface Pitch {
  frequency: number;
  /** How clearly the sound repeats: 1 is a pure tone, and noise is well below 0.8. */
  clarity: number;
}

const LOWEST_HZ = 70; // just below the low E string (82 Hz)
const HIGHEST_HZ = 1400; // just above the last fret of the high E string (1175 Hz)
/** Take the first peak nearly as strong as the best one. Later ones are octaves below. */
const PEAK_CUTOFF = 0.9;

export function detectPitch(samples: Float32Array, sampleRate: number): Pitch | null {
  const size = samples.length;
  const longest = Math.min(Math.ceil(sampleRate / LOWEST_HZ), size >> 1);
  const shortest = Math.floor(sampleRate / HIGHEST_HZ);

  // Similarity between the sound and a delayed copy of itself, for each delay.
  const similarity = new Float32Array(longest + 1);
  for (let lag = 0; lag <= longest; lag++) {
    let match = 0;
    let energy = 0;
    for (let i = 0; i < size - lag; i++) {
      const a = samples[i]!;
      const b = samples[i + lag]!;
      match += a * b;
      energy += a * a + b * b;
    }
    similarity[lag] = energy > 0 ? (2 * match) / energy : 0;
  }

  // The highest point of each positive hump, ignoring the one at zero delay.
  const peaks: number[] = [];
  let lag = 1;
  while (lag < longest && similarity[lag]! > 0) lag++;
  let best = 0;
  for (; lag < longest; lag++) {
    const value = similarity[lag]!;
    if (value > 0) {
      const isPeak = value >= similarity[lag - 1]! && value > similarity[lag + 1]!;
      if (isPeak && lag >= shortest && (!best || value > similarity[best]!)) best = lag;
    } else if (best) {
      peaks.push(best);
      best = 0;
    }
  }
  if (best) peaks.push(best);
  if (!peaks.length) return null;

  const strongest = Math.max(...peaks.map((p) => similarity[p]!));
  const peak = peaks.find((p) => similarity[p]! >= strongest * PEAK_CUTOFF)!;

  // Fit a curve through the neighbours to find the delay more finely than one sample.
  const [left, middle, right] = [similarity[peak - 1]!, similarity[peak]!, similarity[peak + 1]!];
  const bend = left - 2 * middle + right;
  const shift = bend ? (left - right) / (2 * bend) : 0;
  return {
    frequency: sampleRate / (peak + shift),
    clarity: Math.min(1, middle - ((left - right) * shift) / 4),
  };
}

/** Nearest note, and how far from it in hundredths of a semitone. */
export function nearestNote(frequency: number): { midi: number; cents: number } {
  const exact = 69 + 12 * Math.log2(frequency / 440);
  const midi = Math.round(exact);
  return { midi, cents: (exact - midi) * 100 };
}
