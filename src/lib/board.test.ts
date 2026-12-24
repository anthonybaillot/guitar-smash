import { describe, expect, it } from 'vitest';
import { heardSpots, notesToDraw } from './board';
import { modeOfKey, noteName, octaveOf } from './music/theory';
import { chooseView, type View } from './view';

// E Aeolian at fret 12, the opening view.
const opening = (): View => chooseView('', null);
const spots = (view: View, midi: number) =>
  heardSpots(view, notesToDraw(view), midi).map((s) => `${s.string}-${s.fret} ${s.look}${s.inScale ? '' : ' outside'}`);

describe('where a heard note is shown', () => {
  it('emphasises the place in the position, and shows the others fainter', () => {
    // E3: low E fret 12, A fret 7, D fret 2.
    expect(spots(opening(), 52)).toEqual(['0-12 here', '1-7 elsewhere', '2-2 elsewhere']);
  });

  it('marks notes outside the scale, emphasising those within the position', () => {
    // F3, not in E Aeolian.
    expect(spots(opening(), 53)).toEqual(['0-13 here outside', '1-8 elsewhere outside', '2-3 elsewhere outside']);
  });

  it('counts a scale note as in the position while a chord is showing', () => {
    // With Em showing, F#3 is not one of the bright notes, but low E fret 14 is in the position.
    const view = { ...opening(), chord: 5 };
    expect(spots(view, 54)).toEqual(['0-14 here', '1-9 elsewhere', '2-4 elsewhere']);
  });

  it('emphasises every place across the whole neck', () => {
    expect(spots({ ...opening(), show: 'whole' }, 52)).toEqual(['0-12 here', '1-7 here', '2-2 here']);
  });
});

describe('naming a heard note', () => {
  it('spells it as the scale does, or with the scale\'s kind of accidental', () => {
    expect(noteName(61, modeOfKey('A', 'Ionian'))).toBe('C#');
    expect(noteName(61, modeOfKey('Ab', 'Ionian'))).toBe('Db');
    expect(noteName(66, modeOfKey('F', 'Ionian'))).toBe('Gb');
    expect(noteName(66, modeOfKey('C', 'Ionian'))).toBe('F#');
  });

  it('gives middle C as C4', () => {
    expect(octaveOf(60)).toBe(4);
    expect(octaveOf(40)).toBe(2);
  });
});
