import { describe, expect, it } from 'vitest';
import { NoteTracker, type Heard } from './note-tracker';
import { HOP } from './pluck-listener';
import { addNoise, distort, pluck } from './synthetic';

const RATES = [44100, 48000];
const clean = (s: Float32Array) => s;
const distorted = (s: Float32Array) => distort(s);

interface Note {
  midi: number;
  seconds: number;
}

/**
 * Plays notes one after another, after a second of background noise. `ring` is how much of each
 * note carries on under the next one: 0 when the same string is fretted again.
 */
function sound(notes: Note[], rate: number, options: { shape?: typeof clean; noise?: number; ring?: number } = {}) {
  const { shape = clean, noise = 0.001, ring = 0 } = options;
  const total = notes.reduce((sum, n) => sum + n.seconds, 1.5);
  const out = new Float32Array(Math.round(total * rate));
  const starts: number[] = [];
  let at = rate;
  for (const [i, note] of notes.entries()) {
    starts.push(at / rate);
    const length = Math.round(note.seconds * rate);
    const last = i === notes.length - 1;
    const tone = shape(pluck(note.midi, note.seconds + (last ? 0 : 1), rate));
    for (let j = 0; j < tone.length && at + j < out.length; j++) {
      // A quick fade where the next note stops this one, as a finger would.
      const fade = j < length ? 1 : Math.max(ring, 1 - (j - length) / (0.005 * rate));
      if (!last || j < length) out[at + j]! += tone[j]! * fade;
    }
    at += length;
  }
  return { samples: addNoise(out, noise, rate), starts };
}

/** Each change of note, and when it happened in seconds. */
function track(samples: Float32Array, rate: number, tuning = false) {
  const tracker = new NoteTracker(rate);
  tracker.tuning = tuning;
  const changes: { at: number; note: Heard | null }[] = [];
  const all: (Heard | null)[] = [];
  for (let i = 0; i + HOP <= samples.length; i += HOP) {
    const note = tracker.push(samples.subarray(i, i + HOP));
    all.push(note);
    if (note?.midi !== changes.at(-1)?.note?.midi) changes.push({ at: (i + HOP) / rate, note });
  }
  return { changes, all, tracker };
}

const midis = (changes: { note: Heard | null }[]) => changes.flatMap((c) => (c.note ? [c.note.midi] : []));

// Up and down the E Aeolian position at fret 12, as three notes per string.
const SCALE = [52, 54, 55, 57, 59, 60, 62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79];
const notes = (list: number[], seconds: number) => list.map((midi) => ({ midi, seconds }));

describe('following notes played one after another', () => {
  for (const rate of RATES)
    // Distortion squashes the new note down to the level of the old one, so let less ring on.
    // At 40%, two notes are heard almost equally and the wrong one can show for a moment.
    for (const [name, shape, ringing] of [['clean', clean, 0.4], ['distorted', distorted, 0.2]] as const)
      for (const ring of [0, ringing])
        it(`names each note within 80 ms at ${rate} Hz, ${name}, ${ring ? `${ring * 100}% ringing on` : 'stopped'}`, () => {
          const played = notes([...SCALE, ...SCALE.toReversed().slice(1)], 0.25);
          const { samples, starts } = sound(played, rate, { shape, ring });
          // Earlier notes can still be heard ringing once the last one stops.
          const end = starts.at(-1)! + 0.25;
          const changes = track(samples, rate).changes.filter((c) => c.at < end);
          expect(midis(changes)).toEqual(played.map((n) => n.midi));
          const shown = changes.filter((c) => c.note);
          shown.forEach((c, i) => expect(c.at - starts[i]!, `note ${i}`).toBeLessThan(0.08));
        });

  it('keeps showing a note played again', () => {
    const { samples } = sound(notes([57, 57, 57, 59], 0.3), 48000);
    const { changes } = track(samples, 48000);
    expect(midis(changes)).toEqual([57, 59]);
  });

  it('copes with the low E string and the top fret', () => {
    const { samples } = sound(notes([40, 41, 86, 40], 0.4), 48000, { shape: distorted });
    expect(midis(track(samples, 48000).changes)).toEqual([40, 41, 86, 40]);
  });

  it('finds a note that was already playing when listening began', () => {
    const tone = pluck(50, 1, 48000).subarray(12000);
    const { changes } = track(tone, 48000);
    expect(midis(changes)).toEqual([50]);
    expect(changes[0]!.at).toBeLessThan(0.08);
  });

  it('lets go of a note soon after it stops', () => {
    const { samples, starts } = sound(notes([64], 0.5), 48000);
    const { changes } = track(samples, 48000);
    expect(changes.map((c) => c.note?.midi ?? null)).toEqual([64, null]);
    expect(changes[1]!.at - (starts[0]! + 0.5)).toBeLessThan(0.1);
  });
});

describe('ignoring everything else', () => {
  it.each([0.0003, 0.003, 0.03])('hears nothing in hiss and mains hum at level %f', (level) => {
    const quiet = addNoise(new Float32Array(48000 * 4), level);
    expect(midis(track(quiet, 48000).changes)).toEqual([]);
  });

  it('hears nothing in a knock', () => {
    const knock = addNoise(new Float32Array(48000), 0.3).map((v, i) => (i > 24000 && i < 26000 ? v : 0));
    expect(midis(track(addNoise(knock, 0.001), 48000).changes)).toEqual([]);
  });

  it('adjusts when the room gets quieter or noisier', () => {
    const rate = 48000;
    const loud = addNoise(new Float32Array(rate * 3), 0.02);
    const note = sound(notes([60], 0.5), rate, { noise: 0.0005 }).samples.map((s) => s * 0.3);
    const noisier = addNoise(new Float32Array(rate * 8), 0.004);
    const loudNote = addNoise(sound(notes([67], 0.5), rate).samples, 0.004);
    const all = new Float32Array(loud.length + note.length + noisier.length + loudNote.length);
    all.set(loud);
    all.set(note, loud.length);
    all.set(noisier, loud.length + note.length);
    all.set(loudNote, loud.length + note.length + noisier.length);
    expect(midis(track(all, rate).changes)).toEqual([60, 67]);
  });
});

describe('the tuner', () => {
  // Open strings, from the low E.
  const OPEN = [40, 45, 50, 55, 59, 64];

  it.each(RATES)('is within 5 cents on every open string, in tune or not, at %i Hz', (rate) => {
    for (const midi of OPEN)
      for (const off of [-30, -12, -4, 0, 4, 12, 30]) {
        const tone = addNoise(pluck(midi + off / 100, 1.1, rate), 0.001, rate);
        const { all } = track(tone, rate, true);
        // Look after the first moment, as a tuner is read while the string rings.
        const later = all.slice(Math.round((0.4 * rate) / HOP), Math.round((1 * rate) / HOP));
        for (const heard of later) {
          expect(heard?.midi, `${midi} ${off}`).toBe(midi);
          expect(Math.abs(heard!.cents - off), `${midi} ${off}`).toBeLessThan(5);
        }
      }
  });
});
