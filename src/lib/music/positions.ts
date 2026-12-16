// Positions on the neck: three notes per string for modes, two for pentatonics (ADR-0006).
import { LAST_FRET, STANDARD_TUNING, type Location } from './guitar';
import type { GuitarScale, ScaleNote } from './theory';

/** The notes a position is built from. Blues scales add their extra note afterwards. */
export const mainNotes = (scale: GuitarScale): ScaleNote[] => scale.notes.filter((n) => !n.passing);

/** Climbs the scale from a fret on the lowest string. */
export function positionFrom(
  scale: GuitarScale,
  startFret: number,
  tuning = STANDARD_TUNING,
): Location[] {
  const notes = mainNotes(scale);
  const perString = notes.length === 7 ? 3 : 2;
  const position: Location[] = [];
  let pitch = tuning[0]! + startFret;
  while (position.length < tuning.length * perString) {
    if (notes.some((n) => n.chroma === pitch % 12)) {
      const string = Math.floor(position.length / perString);
      position.push({ string, fret: pitch - tuning[string]! });
    }
    pitch++;
  }
  const passing = scale.notes.find((n) => n.passing);
  if (!passing) return position;
  return position.flatMap((location, i) => {
    // It always sits one fret above a main note, with another main note above that.
    const above = (tuning[location.string]! + location.fret + 1) % 12 === passing.chroma;
    const isLast = i === position.length - 1;
    return above && !isLast ? [location, { ...location, fret: location.fret + 1 }] : [location];
  });
}

/** Frets on the lowest string where a position can start from this note and still fit the neck. */
export function startFrets(
  scale: GuitarScale,
  first: ScaleNote = scale.root,
  tuning = STANDARD_TUNING,
): number[] {
  const lowest = (first.chroma - (tuning[0]! % 12) + 12) % 12;
  return [lowest, lowest + 12].filter((start) =>
    positionFrom(scale, start, tuning).every((l) => l.fret >= 0 && l.fret <= LAST_FRET),
  );
}

/** Prefers the higher version when the lower one starts at or next to the open string. */
export function defaultStartFret(
  scale: GuitarScale,
  first: ScaleNote = scale.root,
  tuning = STANDARD_TUNING,
): number {
  const starts = startFrets(scale, first, tuning);
  return starts.find((fret) => fret >= 3) ?? starts[0]!;
}
