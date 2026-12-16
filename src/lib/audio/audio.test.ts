import { describe, expect, it } from 'vitest';
import { detectPitch, nearestNote } from './pitch';
import { HOP, PluckListener, quietThreshold, type Pluck } from './pluck-listener';
import { addNoise, distort, pluck } from './synthetic';

const RATES = [44100, 48000];
const hops = (samples: Float32Array) =>
  Array.from({ length: Math.floor(samples.length / HOP) }, (_, i) =>
    samples.slice(i * HOP, (i + 1) * HOP),
  );

/** Plays notes 1.2 seconds apart, after a second of silence. */
function play(midis: number[], rate: number, shape = (s: Float32Array) => s, noise = 0.001) {
  const gap = Math.round(1.2 * rate);
  const sound = new Float32Array(rate + gap * midis.length);
  midis.forEach((midi, i) => sound.set(shape(pluck(midi, 0.9, rate)), rate + i * gap));
  const all = hops(addNoise(sound, noise, rate));
  const { threshold } = quietThreshold(all.slice(0, Math.floor((rate * 0.9) / HOP)));
  const listener = new PluckListener(rate, threshold);
  const plucks = all.map((hop) => listener.push(hop)).filter((p): p is Pluck => p !== null);
  return { plucks, listener };
}

describe('pitch detection', () => {
  it.each(RATES)('is within 5 cents on every note of the neck at %i Hz', (rate) => {
    for (let midi = 40; midi <= 86; midi++) {
      const pitch = detectPitch(pluck(midi, 0.3, rate).slice(4000, 6048), rate)!;
      const note = nearestNote(pitch.frequency);
      expect(note.midi, `note ${midi}`).toBe(midi);
      expect(Math.abs(note.cents), `note ${midi}`).toBeLessThan(5);
      expect(pitch.clarity).toBeGreaterThan(0.9);
    }
  });

  it('finds no clear note in silence or noise', () => {
    expect(detectPitch(new Float32Array(2048), 48000)).toBeNull();
    const hiss = addNoise(new Float32Array(2048), 1, 1e12);
    expect(detectPitch(hiss, 48000)?.clarity ?? 0).toBeLessThan(0.5);
  });
});

describe('hearing plucks', () => {
  // Open strings, then notes from the E Aeolian position at fret 12.
  const midis = [40, 45, 50, 55, 59, 64, 52, 59, 64, 67, 76, 79];

  it.each(RATES)('names each note quickly at %i Hz, clean and distorted', (rate) => {
    for (const shape of [undefined, (s: Float32Array) => distort(s)]) {
      const { plucks } = play(midis, rate, shape);
      expect(plucks.map((p) => p.first?.midi)).toEqual(midis);
      for (const p of plucks) expect(p.first!.ms).toBeLessThan(80);
    }
  });

  it('ignores a knock', () => {
    const knock = (s: Float32Array) => addNoise(s.map(() => 0), 0.3).map((v, i) => (i < 2000 ? v : 0));
    const { plucks, listener } = play([60], 48000, knock);
    expect(plucks).toEqual([]);
    expect(listener.ignored).toBe(1);
  });
});
