import { describe, expect, it } from 'vitest';
import { allLocations, boardNotes, LAST_FRET, pitchAt } from './guitar';
import { defaultStartFret, positionFrom, startFrets } from './positions';
import { KEYS, keyForRoot, MODES, modeOfKey, otherScale, pretty, type GuitarScale } from './theory';

const names = (scale: GuitarScale) => scale.notes.map((n) => n.name).join(' ');
const intervals = (scale: GuitarScale) => scale.notes.map((n) => n.interval).join(' ');
const frets = (scale: GuitarScale, start: number) => {
  const position = positionFrom(scale, start);
  return [0, 1, 2, 3, 4, 5].map((s) => position.filter((l) => l.string === s).map((l) => l.fret));
};

describe('keys and scales', () => {
  it.each([
    ['C', 'C D E F G A B', 'A B C D E F G'],
    ['G', 'G A B C D E F#', 'E F# G A B C D'],
    ['D', 'D E F# G A B C#', 'B C# D E F# G A'],
    ['A', 'A B C# D E F# G#', 'F# G# A B C# D E'],
    ['E', 'E F# G# A B C# D#', 'C# D# E F# G# A B'],
    ['B', 'B C# D# E F# G# A#', 'G# A# B C# D# E F#'],
    ['F#', 'F# G# A# B C# D# E#', 'D# E# F# G# A# B C#'],
    ['Db', 'Db Eb F Gb Ab Bb C', 'Bb C Db Eb F Gb Ab'],
    ['Ab', 'Ab Bb C Db Eb F G', 'F G Ab Bb C Db Eb'],
    ['Eb', 'Eb F G Ab Bb C D', 'C D Eb F G Ab Bb'],
    ['Bb', 'Bb C D Eb F G A', 'G A Bb C D Eb F'],
    ['F', 'F G A Bb C D E', 'D E F G A Bb C'],
  ] as const)('spells %s major and its relative minor', (key, major, minor) => {
    expect(names(modeOfKey(key, 'Ionian'))).toBe(major);
    expect(names(modeOfKey(key, 'Aeolian'))).toBe(minor);
  });

  it('spells pentatonic and blues scales', () => {
    expect(names(otherScale('G', 'major pentatonic'))).toBe('G A B D E');
    expect(names(otherScale('G', 'minor pentatonic'))).toBe('E G A B D');
    expect(names(otherScale('G', 'major blues'))).toBe('G A Bb B D E');
    expect(names(otherScale('G', 'minor blues'))).toBe('E G A Bb B D');
  });

  it('measures intervals from the mode root', () => {
    expect(intervals(modeOfKey('G', 'Aeolian'))).toBe('1 2 b3 4 5 b6 b7');
    expect(intervals(modeOfKey('G', 'Lydian'))).toBe('1 2 3 #4 5 6 7');
    expect(intervals(modeOfKey('G', 'Locrian'))).toBe('1 b2 b3 4 b5 b6 b7');
  });

  it('gives every scale one root, 3rd and 5th', () => {
    const role = (scale: GuitarScale) =>
      scale.notes.filter((n) => n.role).map((n) => `${n.role} ${n.name}`);
    expect(role(modeOfKey('G', 'Aeolian'))).toEqual(['root E', 'third G', 'fifth B']);
    expect(role(modeOfKey('G', 'Locrian'))).toEqual(['root F#', 'third A', 'fifth C']);
    expect(role(otherScale('G', 'minor blues'))).toEqual(['root E', 'third G', 'fifth B']);
    expect(role(otherScale('G', 'major blues'))).toEqual(['root G', 'third B', 'fifth D']);
  });

  it('finds the key that keeps a root in another mode', () => {
    expect(keyForRoot(4, 'Dorian')).toBe('D');
    for (let root = 0; root < 12; root++)
      for (const mode of MODES)
        expect(modeOfKey(keyForRoot(root, mode), mode).root.chroma).toBe(root);
  });

  it('uses musical symbols for display', () => expect(pretty('F#') + pretty('b3')).toBe('F♯♭3'));
});

describe('fretboard', () => {
  it('has 138 locations with the right pitches', () => {
    expect(allLocations()).toHaveLength(138);
    expect(pitchAt({ string: 0, fret: 0 })).toBe(40);
    expect(pitchAt({ string: 3, fret: 2 })).toBe(57);
    expect(pitchAt({ string: 5, fret: 22 })).toBe(86);
  });

  it('follows a different tuning', () => {
    const dropD = [38, 45, 50, 55, 59, 64];
    const open = boardNotes(modeOfKey('G', 'Ionian'), null, dropD)[0];
    expect(open).toMatchObject({ string: 0, fret: 0, note: { name: 'D' } });
  });

  it('only shows notes from the key', () => {
    const shown = new Set(boardNotes(modeOfKey('G', 'Aeolian'), null).map((n) => n.note.name));
    expect([...shown].sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'F#', 'G']);
  });
});

describe('modal positions', () => {
  it('matches the G major / E minor tables in ADR-0006', () => {
    expect(frets(modeOfKey('G', 'Ionian'), 3)).toEqual([
      [3, 5, 7], [3, 5, 7], [4, 5, 7], [4, 5, 7], [5, 7, 8], [5, 7, 8],
    ]);
    const aeolian = [
      [12, 14, 15], [12, 14, 15], [12, 14, 16], [12, 14, 16], [13, 15, 17], [14, 15, 17],
    ];
    expect(frets(modeOfKey('G', 'Aeolian'), 12)).toEqual(aeolian);
    expect(frets(modeOfKey('G', 'Aeolian'), 0)).toEqual(aeolian.map((s) => s.map((f) => f - 12)));
  });

  it('starts each mode of G where the user journey says', () => {
    const starts = MODES.map((mode) => defaultStartFret(modeOfKey('G', mode)));
    expect(starts).toEqual([3, 5, 7, 8, 10, 12, 14]);
    expect(startFrets(modeOfKey('G', 'Aeolian'))).toEqual([0, 12]);
  });

  it('is playable in every key and mode', () => {
    for (const key of KEYS)
      for (const mode of MODES) {
        const scale = modeOfKey(key, mode);
        expect(startFrets(scale).length).toBeGreaterThan(0);
        for (const start of startFrets(scale)) {
          const position = positionFrom(scale, start);
          const all = position.map((l) => l.fret);
          const span = Math.max(...all) - Math.min(...all) + 1;
          expect(position).toHaveLength(18);
          expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
          expect(Math.max(...all)).toBeLessThanOrEqual(LAST_FRET);
          expect(span).toBeLessThanOrEqual(7);
          expect(pitchAt(position[0]!) % 12).toBe(scale.root.chroma);
        }
      }
  });
});
