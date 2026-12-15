// Three-notes-per-string modal positions (ADR-0006).
import { LAST_FRET, STANDARD_TUNING, type Location } from './guitar';
import type { GuitarScale } from './theory';

const NOTES_PER_STRING = 3;

/** Climbs the scale from a fret on the lowest string, three notes per string. */
export function positionFrom(
  scale: GuitarScale,
  startFret: number,
  tuning = STANDARD_TUNING,
): Location[] {
  const position: Location[] = [];
  let pitch = tuning[0]! + startFret;
  while (position.length < tuning.length * NOTES_PER_STRING) {
    if (scale.notes.some((n) => n.chroma === pitch % 12)) {
      const string = Math.floor(position.length / NOTES_PER_STRING);
      position.push({ string, fret: pitch - tuning[string]! });
    }
    pitch++;
  }
  return position;
}

/** Frets on the lowest string where the scale's position can start and still fit the neck. */
export function startFrets(scale: GuitarScale, tuning = STANDARD_TUNING): number[] {
  const lowest = (scale.root.chroma - (tuning[0]! % 12) + 12) % 12;
  return [lowest, lowest + 12].filter((start) =>
    positionFrom(scale, start, tuning).every((l) => l.fret >= 0 && l.fret <= LAST_FRET),
  );
}

/** Prefers the higher version when the lower one starts at or next to the open string. */
export function defaultStartFret(scale: GuitarScale, tuning = STANDARD_TUNING): number {
  const starts = startFrets(scale, tuning);
  return starts.find((fret) => fret >= 3) ?? starts[0]!;
}
