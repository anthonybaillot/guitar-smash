// Recorded clean electric guitar notes, from the FluidR3 GM sound library (MIT licence).
// Made by scripts/make-samples.mjs; the files are in public/sounds.
import list from './samples.json';

export interface Sample {
  file: string;
  /** The note recorded, as a MIDI number. */
  root: number;
  /** The lowest and highest notes this recording plays. */
  low: number;
  high: number;
  /** Hundredths of a semitone to add when playing, to bring the recording in tune. */
  tune: number;
  /** A short stretch near the end, in seconds, repeated so long notes can ring on. */
  loopStart: number;
  loopEnd: number;
}

export const SAMPLES: readonly Sample[] = list;

/** The recording for a note, and how much faster to play it to reach that note. */
export function sampleFor(midi: number): { sample: Sample; rate: number } {
  const sample = SAMPLES.find((s) => midi <= s.high) ?? SAMPLES.at(-1)!;
  return { sample, rate: 2 ** ((midi - sample.root) / 12 + sample.tune / 1200) };
}
