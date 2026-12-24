// Follows the note being played from moment to moment, for live highlighting and the tuner
// (US-15, US-16). Unlike PluckListener, it needs no silence between notes. It only deals in arrays
// of samples, so it can be tested without a microphone.
import { detectPitch, nearestNote } from './pitch';
import { rms } from './pluck-listener';

const BLOCK = 128;
/** Readings less clear than this are treated as no note. */
const CLEAR = 0.88;
/** The quietest sound that can be a note, about -66 dB. */
const QUIETEST = 0.0005;
/** How far above the background a sound must be, about 12 dB. */
const ABOVE_BACKGROUND = 4;
/** The background estimate falls at once, and rises gradually only while there is no note. */
const DOUBLING_SECONDS = 0.5;
/** A block this many times louder than the ones before it is a new pluck. */
const JUMP = 2;
const BETWEEN_PLUCKS_MS = 50;
/** Wait for nearly three cycles of the low E string after a pluck. Less gives false octaves. */
const SETTLE_MS = 32;
const WINDOW_MS = 43;
/** Once a note is playing, it may fall this far below the threshold before it counts as quiet. */
const HOLD = 0.7;
/** A note ends after this long too quiet, or this long without a reading that agrees with it. */
const QUIET_MS = 60;
const UNCLEAR_MS = 150;
/** Readings kept to steady the note's cents, about 85 ms of sound. */
const READINGS = 8;
/** The tuner reads a longer stretch of sound, which is more precise, a few times less often. */
const TUNER_WINDOW_MS = 128;
const TUNER_EVERY = 4;
const TUNER_READINGS = 5;

export interface Heard {
  midi: number;
  /** Hundredths of a semitone sharp (positive) or flat (negative), steadied for the tuner. */
  cents: number;
}

const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
};

export class NoteTracker {
  /** The note being played, or null. */
  note: Heard | null = null;
  /** How loud a sound must be to count. It follows the background noise. */
  threshold = QUIETEST;
  /** Set while the tuner is showing, to read cents more precisely. */
  tuning = false;

  /** Recent sound, long enough for the tuner. Notes are found from the end of it. */
  #buffer: Float32Array;
  #window: number;
  #hops = 0;
  #fine: number[] = [];
  #background = QUIETEST / ABOVE_BACKGROUND;
  #rise: number;
  #recent = [0, 0, 0, 0];
  /** Samples since the last pluck. Infinity until the first one, such as when starting mid-note. */
  #sincePluck = Infinity;
  #quiet = 0;
  #unclear = 0;
  #previous: number | null = null;
  #previousCents = 0;
  #cents: number[] = [];

  constructor(private sampleRate: number) {
    this.#buffer = new Float32Array(this.#samples(TUNER_WINDOW_MS));
    this.#window = this.#samples(WINDOW_MS);
    this.#rise = 2 ** (BLOCK / sampleRate / DOUBLING_SECONDS);
  }

  /** Takes the next piece of sound, of any length that is a multiple of 128. Returns the note. */
  push(hop: Float32Array): Heard | null {
    this.#buffer.copyWithin(0, hop.length);
    this.#buffer.set(hop, this.#buffer.length - hop.length);
    this.#hops++;

    this.#sincePluck += hop.length;
    let loudest = 0;
    for (let start = 0; start < hop.length; start += BLOCK) {
      const level = rms(hop.subarray(start, start + BLOCK));
      loudest = Math.max(loudest, level);
      const fromBlock = hop.length - start;
      if (this.#isPluck(level, this.#sincePluck - fromBlock)) {
        this.#sincePluck = fromBlock;
        this.#previous = null;
      }
    }

    const needed = this.note ? this.threshold * HOLD : this.threshold;
    if (loudest < needed) {
      this.#quiet += hop.length;
      if (this.#quiet >= this.#samples(QUIET_MS)) this.#end();
      return this.note;
    }
    this.#quiet = 0;
    if (this.#sincePluck < this.#samples(SETTLE_MS)) return this.note;

    // Use only sound made since the pluck, so the last note doesn't linger in the reading.
    const size = Math.min(this.#window, this.#sincePluck);
    const pitch = detectPitch(this.#buffer.subarray(this.#buffer.length - size), this.sampleRate);
    const reading = pitch && pitch.clarity >= CLEAR ? nearestNote(pitch.frequency) : null;
    const midi = reading?.midi ?? null;

    if (reading && midi === this.note?.midi) {
      this.#unclear = 0;
      this.#cents = [...this.#cents.slice(1 - READINGS), reading.cents];
      this.#tune(reading.midi);
      this.note = { midi: reading.midi, cents: median(this.#fine.length ? this.#fine : this.#cents) };
    } else if (reading && midi === this.#previous) {
      // Two readings in a row agree on a new note.
      this.#unclear = 0;
      this.#cents = [this.#previousCents, reading.cents];
      this.#fine = [];
      this.note = { midi: reading.midi, cents: median(this.#cents) };
    } else {
      this.#unclear += hop.length;
      if (this.#unclear >= this.#samples(UNCLEAR_MS)) this.#end();
    }
    this.#previous = midi;
    this.#previousCents = reading?.cents ?? 0;
    return this.note;
  }

  /** Follows the background noise, and says whether a block, this long after the last pluck, is one. */
  #isPluck(level: number, afterLast: number): boolean {
    if (level < this.#background) this.#background = level;
    else if (!this.note) this.#background = Math.max(this.#background, 1e-6) * this.#rise;
    this.threshold = Math.max(QUIETEST, this.#background * ABOVE_BACKGROUND);
    const before = this.#recent.reduce((a, b) => a + b) / this.#recent.length;
    this.#recent = [...this.#recent.slice(1), level];
    return level >= this.threshold && level > before * JUMP && afterLast >= this.#samples(BETWEEN_PLUCKS_MS);
  }

  /** Adds a precise reading for the tuner now and then, once the note has rung long enough. */
  #tune(midi: number) {
    if (!this.tuning || this.#sincePluck < this.#buffer.length || this.#hops % TUNER_EVERY) return;
    const pitch = detectPitch(this.#buffer, this.sampleRate);
    const reading = pitch && pitch.clarity >= CLEAR ? nearestNote(pitch.frequency) : null;
    if (reading?.midi === midi) this.#fine = [...this.#fine.slice(1 - TUNER_READINGS), reading.cents];
  }

  #end() {
    this.note = null;
    this.#fine = [];
    this.#previous = null;
    this.#unclear = 0;
    this.#cents = [];
  }

  #samples = (ms: number) => Math.round((ms / 1000) * this.sampleRate);
}
