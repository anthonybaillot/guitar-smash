import { midi, type GuitarScale, type ScaleNote } from './theory';

/** Open strings, from the low E upwards. */
export const STANDARD_TUNING = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map(midi);
export const STRING_NAMES = ['Low E', 'A', 'D', 'G', 'B', 'High E'];
export const LAST_FRET = 22;

export interface Location {
  /** 0 is the lowest string. */
  string: number;
  /** 0 is the open string. */
  fret: number;
}

export interface BoardNote extends Location {
  note: ScaleNote;
  inPosition: boolean;
}

export const pitchAt = ({ string, fret }: Location, tuning = STANDARD_TUNING): number =>
  tuning[string]! + fret;

export const allLocations = (tuning = STANDARD_TUNING): Location[] =>
  tuning.flatMap((_, string) =>
    Array.from({ length: LAST_FRET + 1 }, (_, fret) => ({ string, fret })),
  );

/** Every place the scale can be played. Without a position, all notes count as in position. */
export function boardNotes(
  scale: GuitarScale,
  position: Location[] | null,
  tuning = STANDARD_TUNING,
): BoardNote[] {
  return allLocations(tuning).flatMap((location) => {
    const note = scale.notes.find((n) => n.chroma === pitchAt(location, tuning) % 12);
    if (!note) return [];
    const inPosition =
      !position ||
      position.some((p) => p.string === location.string && p.fret === location.fret);
    return [{ ...location, note, inPosition }];
  });
}
