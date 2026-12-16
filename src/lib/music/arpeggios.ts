// Compact arpeggio shapes, which keep the hand in one place (ADR-0012).
import { LAST_FRET, STANDARD_TUNING, type Location } from './guitar';
import type { Chord } from './chords';
import type { Role } from './theory';

export interface ArpeggioShape {
  /** Fret of the first note, on the lowest string. */
  start: number;
  locations: Location[];
}

const R = 'root';
const T = 'third';
const F = 'fifth';
const S = 'seventh';

/** Which chord notes go on each string, from low E to high E. One layout starts on each note. */
const LAYOUTS: Role[][][] = [
  [[R, T], [F], [S, R], [T], [F, S], [R]],
  [[T], [F, S], [R, T], [F], [S, R], [T]],
  [[F], [S, R], [T, F], [S, R], [T], [F]],
  [[S, R], [T], [F, S], [R, T], [F], [S, R]],
];

/** Every compact shape that fits the neck, from the nut upwards. Triads leave out the 7ths. */
export function arpeggioShapes(chord: Chord, tuning = STANDARD_TUNING): ArpeggioShape[] {
  const chromaOf = (role: Role) => chord.notes.find((n) => n.role === role)?.chroma;
  return LAYOUTS.filter((layout) => chromaOf(layout[0]![0]!) !== undefined)
    .flatMap((layout) => {
      const lowest = (chromaOf(layout[0]![0]!)! - (tuning[0]! % 12) + 12) % 12;
      return [lowest, lowest + 12].map((start): ArpeggioShape => {
        let pitch = tuning[0]! + start;
        const locations = layout.flatMap((roles, string) =>
          roles.flatMap((role) => {
            const chroma = chromaOf(role);
            if (chroma === undefined) return [];
            while (pitch % 12 !== chroma) pitch++;
            return [{ string, fret: pitch - tuning[string]! }];
          }),
        );
        return { start, locations };
      });
    })
    .filter(({ locations }) => locations.every((l) => l.fret >= 0 && l.fret <= LAST_FRET))
    .sort((p, q) => p.start - q.start);
}
