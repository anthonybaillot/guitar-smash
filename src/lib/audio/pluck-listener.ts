// Finds plucked notes in a stream of sound and times how quickly each one is recognised.
// It only deals in arrays of samples, so it can be tested without a microphone.
import { detectPitch, nearestNote } from './pitch';

/** Samples per push, about 11 ms at 48 kHz. */
export const HOP = 512;
const BLOCK = 128;
const CLEAR = 0.88;

export interface Reading {
  /** Time since the pluck. */
  ms: number;
  midi: number | null;
  cents: number;
  clarity: number;
}

export interface Pluck {
  /** The first note two readings in a row agree on: what the app would show. */
  first: Reading | null;
  /** The most common note over the whole capture. */
  settled: number | null;
  /** Loudest sample, where 1 is the microphone's limit. */
  peak: number;
  readings: Reading[];
}

export const rms = (samples: Float32Array): number =>
  Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);

const blocksOf = (hop: Float32Array): number[] =>
  Array.from({ length: hop.length / BLOCK }, (_, i) =>
    rms(hop.subarray(i * BLOCK, (i + 1) * BLOCK)),
  );

/** A level that background noise rarely reaches, from a recording of "silence". */
export function quietThreshold(hops: Float32Array[]): { noise: number; threshold: number } {
  const levels = hops.flatMap(blocksOf).sort((a, b) => a - b);
  const noise = levels[Math.floor(levels.length * 0.95)] ?? 0;
  return { noise, threshold: Math.max(0.0005, noise * 2.5) };
}

export class PluckListener {
  state: 'mute' | 'ready' | 'hearing' = 'mute';
  /** Short sounds with no note in them, such as a knock or pick noise. */
  ignored = 0;

  #window: Float32Array;
  #sinceOnset = 0;
  #quietHops = 0;
  #lastLoud = 0;
  #pluck: Pluck = { first: null, settled: null, peak: 0, readings: [] };

  constructor(
    private sampleRate: number,
    private threshold: number,
  ) {
    this.#window = new Float32Array(Math.round(sampleRate * 0.043));
  }

  /** Takes the next HOP samples. Returns a pluck once it has been fully heard. */
  push(hop: Float32Array): Pluck | null {
    this.#window.copyWithin(0, hop.length);
    this.#window.set(hop, this.#window.length - hop.length);
    const levels = blocksOf(hop);
    const loud = levels.findIndex((level) => level > this.threshold);

    if (this.state === 'mute') {
      this.#quietHops = loud < 0 ? this.#quietHops + 1 : 0;
      if (this.#ms(this.#quietHops * HOP) >= 150) this.state = 'ready';
      return null;
    }
    if (this.state === 'ready') {
      if (loud < 0) return null;
      this.state = 'hearing';
      this.#sinceOnset = hop.length - loud * BLOCK;
      this.#pluck = { first: null, settled: null, peak: 0, readings: [] };
    } else {
      this.#sinceOnset += hop.length;
    }

    const pluck = this.#pluck;
    const ms = this.#ms(this.#sinceOnset);
    if (loud >= 0) this.#lastLoud = ms;
    for (const sample of hop) pluck.peak = Math.max(pluck.peak, Math.abs(sample));
    // Wait for nearly three cycles of the low E string. Less than that gives false octaves.
    if (ms >= 32) this.#read(ms);
    if (ms < 600) return null;

    this.state = 'mute';
    this.#quietHops = 0;
    if (!pluck.first && this.#lastLoud < 200) {
      this.ignored++;
      return null;
    }
    const counts = new Map<number, number>();
    for (const { midi } of pluck.readings)
      if (midi !== null) counts.set(midi, (counts.get(midi) ?? 0) + 1);
    pluck.settled = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return pluck;
  }

  #ms = (samples: number) => (samples / this.sampleRate) * 1000;

  #read(ms: number) {
    const { readings } = this.#pluck;
    // Use only sound made since the pluck.
    const size = Math.min(this.#window.length, this.#sinceOnset);
    const pitch = detectPitch(this.#window.subarray(-size), this.sampleRate);
    const clear = pitch !== null && pitch.clarity >= CLEAR;
    const note = clear ? nearestNote(pitch.frequency) : { midi: null, cents: 0 };
    const reading: Reading = { ms, ...note, clarity: pitch?.clarity ?? 0 };
    const previous = readings.at(-1);
    readings.push(reading);
    if (!this.#pluck.first && reading.midi !== null && reading.midi === previous?.midi)
      this.#pluck.first = reading;
  }
}
