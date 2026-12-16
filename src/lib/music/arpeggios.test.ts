import { describe, expect, it } from 'vitest';
import { compactOf, neighbourOf, notesToDraw, stepSpot } from '../board';
import { fromQuery, toQuery } from '../view';
import { arpeggioShapes } from './arpeggios';
import { chordsInKey } from './chords';
import { pitchAt, type Location } from './guitar';
import { KEYS } from './theory';

const byString = (locations: Location[]) =>
  [0, 1, 2, 3, 4, 5].map((s) =>
    locations.filter((l) => l.string === s).map((l) => l.fret).sort((a, b) => a - b),
  );
const main = (query: string) =>
  byString(notesToDraw(fromQuery(query)).filter((n) => n.look === 'main'));

describe('compact arpeggios', () => {
  // Copied from the learner's own hand-drawn diagrams.
  it.each([
    [3, [[3], [2, 5], [2, 5], [4], [3, 5], [3]]],
    [7, [[7], [5, 7], [5, 9], [7, 9], [8], [7]]],
    [10, [[10, 12], [10], [9, 12], [9, 12], [12], [10, 12]]],
    [12, [[12, 15], [14], [12, 14], [12], [12, 15], [12]]],
  ])('matches the Em7 diagram at fret %i', (start, frets) => {
    const shape = arpeggioShapes(chordsInKey('G', true)[5]!).find((s) => s.start === start)!;
    expect(byString(shape.locations)).toEqual(frets);
  });

  it('is playable and complete for every chord in every key', () => {
    for (const key of KEYS)
      for (const sevenths of [false, true])
        for (const chord of chordsInKey(key, sevenths)) {
          const shapes = arpeggioShapes(chord);
          const starts = new Set(shapes.map((s) => pitchAt(s.locations[0]!) % 12));
          expect(starts.size, chord.name).toBe(chord.notes.length);
          for (const { start, locations } of shapes) {
            const label = `${chord.name} at ${start}`;
            expect(locations[0], label).toEqual({ string: 0, fret: start });
            const frets = locations.map((l) => l.fret);
            expect(Math.max(...frets) - Math.min(...frets), label).toBeLessThanOrEqual(4);
            // Every chord note between the lowest and highest, once each, for at least two octaves.
            const pitches = locations.map((l) => pitchAt(l));
            const low = pitches[0]!;
            const high = pitches.at(-1)!;
            const all = Array.from({ length: high - low + 1 }, (_, i) => low + i).filter((p) =>
              chord.notes.some((n) => n.chroma === p % 12),
            );
            expect(pitches, label).toEqual(all);
            expect(high - low, label).toBeGreaterThanOrEqual(24);
          }
        }
  });

  it('is the usual fingering, and can follow the scale instead', () => {
    const query = 'key=G&mode=Aeolian&chord=6&type=7th';
    expect(main(query)).toEqual([[12, 15], [14], [12, 14], [12], [12, 15], [12]]);
    expect(main(`${query}&fingering=scale`)).toEqual([[12, 15], [14], [12, 14], [12, 16], [15, 17], [15]]);
    expect(toQuery(fromQuery(`${query}&fingering=scale`))).toContain('fingering=scale');
  });

  it('uses the nearest shape when the position does not start on a chord note', () => {
    const view = fromQuery('key=G&mode=Dorian&chord=6&type=7th');
    expect(view.start).toBeNull();
    expect(compactOf(view)!.start).toBe(3);
    expect(stepSpot(view, 1)).toMatchObject({ mode: 'Phrygian', start: 7 });
    expect(stepSpot(view, -1).start).toBeLessThan(3);
  });

  it('steps between the shapes, and shows the next one', () => {
    let view = fromQuery('key=G&mode=Ionian&chord=6&type=7th&show=both');
    expect(neighbourOf(view)).toMatchObject({ mode: 'Phrygian', start: 7 });
    const visited = [3, 7, 10, 12].map((start) => {
      expect(compactOf(view)!.start).toBe(start);
      const mode = view.mode;
      const spot = stepSpot(view, 1);
      view = { ...view, ...spot };
      return mode;
    });
    expect(visited).toEqual(['Ionian', 'Phrygian', 'Mixolydian', 'Aeolian']);
  });

  it('always has a step and a neighbour, in every key', () => {
    for (const key of KEYS)
      for (let chord = 1; chord <= 7; chord++)
        for (const mode of ['Ionian', 'Locrian'])
          for (const by of [1, -1] as const) {
            const view = fromQuery(`key=${encodeURIComponent(key)}&mode=${mode}&chord=${chord}&show=both`);
            const spot = stepSpot(view, by);
            expect(compactOf({ ...view, ...spot })!.start).toBe(spot.start);
            expect(neighbourOf(view).start).not.toBe(compactOf(view)!.start);
          }
  });
});
