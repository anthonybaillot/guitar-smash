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

  // Similarity between the sound and a delayed copy of itself, for each delay. Matches for every
  // delay at once come from a Fourier transform, which is many times quicker than one at a time.
  const matches = autocorrelate(samples, longest);
  const similarity = new Float32Array(longest + 1);
  let energy = 0;
  for (const s of samples) energy += 2 * s * s;
  for (let lag = 0; lag <= longest; lag++) {
    if (lag > 0) energy -= samples[lag - 1]! ** 2 + samples[size - lag]! ** 2;
    similarity[lag] = energy > 0 ? (2 * matches[lag]!) / energy : 0;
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

const fourier = new Map<number, { cos: Float64Array; sin: Float64Array; order: Uint32Array }>();

/** Prepares a transform of `n` points, a power of two, once. */
function tables(n: number) {
  let t = fourier.get(n);
  if (t) return t;
  const bits = Math.log2(n);
  const order = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
    order[i] = r;
  }
  const angles = Array.from({ length: n / 2 }, (_, i) => (-2 * Math.PI * i) / n);
  t = { cos: Float64Array.from(angles, Math.cos), sin: Float64Array.from(angles, Math.sin), order };
  fourier.set(n, t);
  return t;
}

/** Fast Fourier transform in place. `inverse` leaves out the division by n. */
function transform(re: Float64Array, im: Float64Array, inverse: boolean) {
  const n = re.length;
  const { cos, sin, order } = tables(n);
  for (let i = 0; i < n; i++) {
    const j = order[i]!;
    if (j > i) {
      const r = re[i]!;
      re[i] = re[j]!;
      re[j] = r;
      const m = im[i]!;
      im[i] = im[j]!;
      im[j] = m;
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const step = n / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < half; k++) {
        const c = cos[k * step]!;
        const s = inverse ? -sin[k * step]! : sin[k * step]!;
        const a = start + k;
        const b = a + half;
        const tr = re[b]! * c - im[b]! * s;
        const ti = re[b]! * s + im[b]! * c;
        re[b] = re[a]! - tr;
        im[b] = im[a]! - ti;
        re[a] = re[a]! + tr;
        im[a] = im[a]! + ti;
      }
    }
  }
}

/** For each delay up to `longest`, the sum of each sample times the one that many samples later. */
function autocorrelate(samples: Float32Array, longest: number): Float64Array {
  // Padding stops the end wrapping round onto the start, for the delays we need.
  const n = 2 ** Math.ceil(Math.log2(samples.length + longest + 1));
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  re.set(samples);
  transform(re, im, false);
  for (let i = 0; i < n; i++) {
    re[i] = re[i]! ** 2 + im[i]! ** 2;
    im[i] = 0;
  }
  transform(re, im, true);
  for (let i = 0; i <= longest; i++) re[i] = re[i]! / n;
  return re;
}

/** Nearest note, and how far from it in hundredths of a semitone. */
export function nearestNote(frequency: number): { midi: number; cents: number } {
  const exact = 69 + 12 * Math.log2(frequency / 440);
  const midi = Math.round(exact);
  return { midi, cents: (exact - midi) * 100 };
}
