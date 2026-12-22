// A generated electric guitar note: a model of a plucked string (Karplus–Strong), heard
// through a pickup. Nothing to download, and every note is made at its exact pitch.

export const frequencyOf = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Seconds for a note to fade to a thousandth: low strings ring longer. */
const ringTime = (frequency: number) => Math.max(1.2, 7 - 1.6 * Math.log2(frequency / 82));

/**
 * One plucked note. `pick` and `pickup` are how far along the string from the bridge they are,
 * as a share of its length: nearer the bridge sounds thinner and brighter.
 */
export function pluckString(
  midi: number,
  sampleRate: number,
  seconds = 3,
  { pick = 0.18, pickup = 0.12, seed = 7 } = {},
): Float32Array<ArrayBuffer> {
  const frequency = frequencyOf(midi);
  const period = sampleRate / frequency;
  // The loop takes `length` samples, plus half a sample in the smoothing filter, plus a
  // fraction in a tuning filter, so the total is exactly one period.
  const length = Math.floor(period - 0.5 - 0.1);
  const fraction = period - 0.5 - length;
  const tuning = (1 - fraction) / (1 + fraction);
  // The smoothing filter itself loses some loudness each time round, so make up the rest.
  const perLoop = 10 ** (-3 / (frequency * ringTime(frequency)));
  const loss = Math.min(0.99995, perLoop / Math.cos((Math.PI * frequency) / sampleRate));

  // The pluck: a burst of noise, softened, with the notches a pick at that point would make.
  let random = seed;
  const noise = Array.from({ length }, () => {
    random = (random * 16807) % 2147483647;
    return random / 1073741823.5 - 1;
  });
  let soft = 0;
  const burst = noise.map((n) => (soft += 0.6 * (n - soft)));
  const gap = Math.max(1, Math.round(pick * length));
  const line = Float32Array.from(burst, (b, i) => b - burst[(i + length - gap) % length]!);
  const mean = line.reduce((a, b) => a + b, 0) / length;
  for (let i = 0; i < length; i++) line[i]! -= mean;

  const string = new Float32Array(Math.round(seconds * sampleRate));
  let previous = 0;
  let tuneIn = 0;
  let tuneOut = 0;
  for (let n = 0, at = 0; n < string.length; n++) {
    const out = line[at]!;
    string[n] = out;
    const smooth = loss * 0.5 * (out + previous);
    previous = out;
    tuneOut = tuning * smooth + tuneIn - tuning * tuneOut;
    tuneIn = smooth;
    line[at] = tuneOut;
    at = at + 1 === length ? 0 : at + 1;
  }

  // The pickup hears the string at one point, which cancels some overtones.
  const delay = Math.max(1, Math.round(pickup * period));
  const heard = string.map((s, i) => s - (i >= delay ? string[i - delay]! : 0));
  resonate(heard, sampleRate);
  // Equal loudness at the start of every note, unless that would make its peak too loud.
  let energy = 0;
  let peak = 0;
  const early = Math.min(heard.length, Math.round(0.25 * sampleRate));
  for (let i = 0; i < early; i++) {
    energy += heard[i]! ** 2;
    peak = Math.max(peak, Math.abs(heard[i]!));
  }
  const gain = Math.min(0.25 / Math.sqrt(energy / early || 1), 0.9 / (peak || 1));
  const fade = Math.round(0.05 * sampleRate);
  // A short fade at the very end.
  for (let i = 0; i < heard.length; i++) {
    heard[i]! *= gain * Math.min(1, (heard.length - i) / fade);
  }
  return heard;
}

/** A pickup's resonance: a gentle peak around 3.5 kHz, then a roll-off. */
function resonate(samples: Float32Array, sampleRate: number, frequency = 3500, q = 1.6): void {
  const w = (2 * Math.PI * frequency) / sampleRate;
  const alpha = Math.sin(w) / (2 * q);
  const cos = Math.cos(w);
  const a0 = 1 + alpha;
  const b0 = (1 - cos) / 2 / a0;
  const b1 = (1 - cos) / a0;
  const a1 = (-2 * cos) / a0;
  const a2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i]!;
    const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    samples[i] = y;
  }
}
