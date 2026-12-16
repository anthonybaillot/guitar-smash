import { describe, expect, it } from 'vitest';
import { neighbourOf, notesToDraw, shapeOf, spotsAlongNeck, stepSpot } from '../board';
import { fromQuery } from '../view';
import { chordsInKey, shapesFor } from './chords';
import { pitchAt } from './guitar';
import { mainNotes, positionFrom, startFrets } from './positions';
import { KEYS, OTHER_SCALES, otherScale } from './theory';

const names = (key: (typeof KEYS)[number], sevenths = false) =>
  chordsInKey(key, sevenths).map((c) => c.name).join(' ');
const byString = (locations: { string: number; fret: number }[]) =>
  [0, 1, 2, 3, 4, 5].map((s) =>
    locations.filter((l) => l.string === s).map((l) => l.fret).sort((a, b) => a - b),
  );

describe('chords in a key', () => {
  it('names triads and sevenths', () => {
    expect(names('G')).toBe('G Am Bm C D Em F#dim');
    expect(names('G', true)).toBe('Gmaj7 Am7 Bm7 Cmaj7 D7 Em7 F#m7b5');
    expect(names('Eb')).toBe('Eb Fm Gm Ab Bb Cm Ddim');
    expect(names('F#')).toBe('F# G#m A#m B C# D#m E#dim');
  });

  it('spells chord notes and measures them from the chord root', () => {
    const seventh = chordsInKey('G', true)[6]!;
    expect(seventh.notes.map((n) => `${n.name} ${n.interval}`)).toEqual(['F# 1', 'A b3', 'C b5', 'E b7']);
    expect(chordsInKey('G', true)[0]!.notes.map((n) => n.interval)).toEqual(['1', '3', '5', '7']);
  });
});

describe('chord shapes', () => {
  it('includes the familiar open chords', () => {
    const frets = (key: (typeof KEYS)[number], degree: number) =>
      shapesFor(chordsInKey(key, false)[degree]!).map(({ locations }) =>
        [0, 1, 2, 3, 4, 5].map((s) => locations.find((l) => l.string === s)?.fret ?? 'x').join(''),
      );
    expect(frets('G', 0)).toContain('320003');
    expect(frets('G', 3)).toContain('x32010');
    expect(frets('G', 4)).toContain('xx0232');
    expect(frets('G', 5)).toContain('022000');
    expect(frets('G', 1)).toContain('x02210');
    expect(frets('G', 0)).toContain('355433');
  });

  it('are playable and correct for every chord in every key', () => {
    for (const key of KEYS)
      for (const sevenths of [false, true])
        for (const chord of chordsInKey(key, sevenths)) {
          const shapes = shapesFor(chord);
          expect(shapes.length, chord.name).toBeGreaterThan(0);
          expect(new Set(shapes.map((s) => s.id)).size).toBe(shapes.length);
          for (const { locations, muted, id } of shapes) {
            const label = `${chord.name} ${id}`;
            const chromas = locations.map((l) => pitchAt(l) % 12);
            expect(new Set(locations.map((l) => l.string)).size, label).toBe(locations.length);
            expect(locations.length + muted.length, label).toBe(6);
            const needed = chord.notes.filter((n) => !(sevenths && n.role === 'fifth'));
            for (const n of needed) expect(chromas, label).toContain(n.chroma);
            for (const c of chromas) expect(chord.notes.map((n) => n.chroma), label).toContain(c);
            expect(chromas[0], `${label} has its root lowest`).toBe(chord.notes[0]!.chroma);
            const fretted = locations.map((l) => l.fret).filter((f) => f > 0);
            if (fretted.length)
              expect(Math.max(...fretted) - Math.min(...fretted), label).toBeLessThanOrEqual(3);
          }
        }
  });

  it('suggests the shape nearest the current position', () => {
    expect(shapeOf(fromQuery('key=G&mode=Aeolian&chord=6&play=shape'))!.rootFret).toBeGreaterThanOrEqual(12);
    expect(shapeOf(fromQuery('key=G&mode=Aeolian&start=0&chord=6&play=shape'))!.id).toBe('0-0');
  });
});

describe('pentatonic and blues positions', () => {
  it('matches the well-known first positions in E minor', () => {
    expect(byString(positionFrom(otherScale('G', 'minor pentatonic'), 12))).toEqual([
      [12, 15], [12, 14], [12, 14], [12, 14], [12, 15], [12, 15],
    ]);
    expect(byString(positionFrom(otherScale('G', 'minor blues'), 12))).toEqual([
      [12, 15], [12, 13, 14], [12, 14], [12, 14, 15], [12, 15], [12, 15],
    ]);
  });

  it('gives five positions with two main notes per string in every key', () => {
    for (const key of KEYS)
      for (const type of OTHER_SCALES) {
        const scale = otherScale(key, type);
        const main = mainNotes(scale);
        expect(main).toHaveLength(5);
        for (const note of main) {
          const starts = startFrets(scale, note);
          expect(starts.length, `${scale.name} from ${note.name}`).toBeGreaterThan(0);
          for (const start of starts) {
            const position = positionFrom(scale, start);
            const isMain = (l: (typeof position)[number]) => main.some((n) => n.chroma === pitchAt(l) % 12);
            for (const frets of byString(position.filter(isMain))) expect(frets).toHaveLength(2);
            expect(position.length > 12).toBe(type.endsWith('blues'));
            expect(new Set(position.map((l) => pitchAt(l))).size).toBe(position.length);
          }
        }
      }
  });
});

describe('moving along the neck', () => {
  it('steps up through the modes in fret order, then starts again', () => {
    const view = fromQuery('key=G&mode=Aeolian');
    expect(spotsAlongNeck(view).slice(0, 9).map((s) => `${s.mode} ${s.start}`)).toEqual([
      'Aeolian 0', 'Locrian 2', 'Ionian 3', 'Dorian 5', 'Phrygian 7', 'Lydian 8', 'Mixolydian 10', 'Aeolian 12', 'Locrian 14',
    ]);
    expect(stepSpot(view, 1)).toMatchObject({ mode: 'Locrian', start: 14 });
    expect(stepSpot({ ...view, start: 0 }, -1).start).toBeGreaterThan(12);
    const last = spotsAlongNeck(view).at(-1)!;
    expect(neighbourOf({ ...view, ...last }).start).toBeLessThan(last.start);
  });

  it('marks notes shared with the next position', () => {
    const notes = notesToDraw(fromQuery('key=G&mode=Aeolian&show=both'));
    const main = notes.filter((n) => n.look === 'main');
    expect(main).toHaveLength(18);
    expect(notes.filter((n) => n.look === 'next').length + main.filter((n) => n.shared).length).toBe(18);
    expect(main.find((n) => n.string === 0 && n.fret === 12)!.shared).toBe(false);
    expect(main.find((n) => n.string === 0 && n.fret === 14)!.shared).toBe(true);
  });
});

describe('arpeggios', () => {
  it('matches the E minor example in US-11, in playing order', () => {
    const notes = notesToDraw(fromQuery('key=G&mode=Aeolian&chord=6&fingering=scale')).filter((n) => n.look === 'main');
    expect(byString(notes)).toEqual([[12, 15], [14], [14], [12, 16], [17], [15]]);
    const ordered = notes.sort((a, b) => a.order! - b.order!);
    expect(ordered.map((n) => n.note.name).join(' ')).toBe('E G B E G B E G');
    expect(ordered.map((n) => n.note.role)).toEqual(
      ['root', 'third', 'fifth', 'root', 'third', 'fifth', 'root', 'third'],
    );
  });

  it('includes sevenths, and works across the whole neck', () => {
    const inPosition = notesToDraw(fromQuery('key=G&mode=Aeolian&chord=6&type=7th&fingering=scale'));
    expect(inPosition.some((n) => n.look === 'main' && n.note.name === 'D' && n.note.role === 'seventh')).toBe(true);
    const whole = notesToDraw(fromQuery('key=G&chord=6&show=whole'));
    expect(whole.filter((n) => n.look === 'main').length).toBeGreaterThan(30);
    expect(whole.every((n) => n.order === null)).toBe(true);
    expect(whole.filter((n) => n.look === 'main').every((n) => 'EGB'.includes(n.note.name))).toBe(true);
  });
});
