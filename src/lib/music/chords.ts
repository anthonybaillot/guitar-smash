import { LAST_FRET, pitchAt, STANDARD_TUNING, type Location } from './guitar';
import { modeOfKey, type Key, type Role, type ScaleNote } from './theory';

const QUALITIES = {
  '4,7': '',
  '3,7': 'm',
  '3,6': 'dim',
  '4,7,11': 'maj7',
  '4,7,10': '7',
  '3,7,10': 'm7',
  '3,6,10': 'm7b5',
} as const;
type Quality = (typeof QUALITIES)[keyof typeof QUALITIES];

export interface Chord {
  name: string;
  quality: Quality;
  /** Root first. Roles and intervals are measured from the chord's root, not the scale's. */
  notes: ScaleNote[];
}

/** The chord on each note of the major key, made by taking every other note. */
export function chordsInKey(key: Key, sevenths: boolean): Chord[] {
  const { notes } = modeOfKey(key, 'Ionian');
  const roles: Role[] = ['root', 'third', 'fifth', 'seventh'];
  const ordinary = [0, 4, 7, 11];
  return notes.map((root, degree) => {
    const tones = roles.slice(0, sevenths ? 4 : 3).map((role, i): ScaleNote => {
      const { name, chroma } = notes[(degree + i * 2) % 7]!;
      const semitones = (chroma - root.chroma + 12) % 12;
      const interval = (semitones < ordinary[i]! ? 'b' : '') + (i * 2 + 1);
      return { name, chroma, role, interval };
    });
    const shape = tones.slice(1).map((t) => (t.chroma - root.chroma + 12) % 12);
    const quality = QUALITIES[shape.join() as keyof typeof QUALITIES];
    return { name: root.name + quality, quality, notes: tones };
  });
}

export interface ChordShape {
  /** For links: the string (0 is low E) and fret of the root, and "o" for open-only shapes. */
  id: string;
  rootString: number;
  rootFret: number;
  locations: Location[];
  muted: number[];
}

type Frets = (number | null)[];
const x = null;
interface Template {
  rootString: number;
  /** Frets from low E to high E, relative to the root. */
  frets: Frets;
  /** Only comfortable when its lowest notes are open strings. */
  openOnly?: true;
}

const e = (...frets: Frets): Template => ({ rootString: 0, frets });
const a = (...frets: Frets): Template => ({ rootString: 1, frets });
const d = (...frets: Frets): Template => ({ rootString: 2, frets });
const open = (template: Template): Template => ({ ...template, openOnly: true });

/**
 * Standard shapes for standard tuning, with the root as the lowest note. Open C7 leaves out its
 * 5th, as is usual.
 */
const TEMPLATES: Record<Quality, Template[]> = {
  '': [
    e(0, 2, 2, 1, 0, 0),
    a(x, 0, 2, 2, 2, 0),
    d(x, x, 0, 2, 3, 2),
    open(e(0, -1, -3, -3, -3, 0)), // open G
    open(a(x, 0, -1, -3, -2, -3)), // open C
  ],
  m: [e(0, 2, 2, 0, 0, 0), a(x, 0, 2, 2, 1, 0), d(x, x, 0, 2, 3, 1)],
  dim: [e(0, 1, 2, 0, x, x), a(x, 0, 1, 2, 1, x), d(x, x, 0, 1, 3, 1)],
  maj7: [
    e(0, x, 1, 1, 0, x),
    a(x, 0, 2, 1, 2, 0),
    d(x, x, 0, 2, 2, 2),
    open(e(0, -1, -3, -3, -3, -1)),
    open(a(x, 0, -1, -3, -3, -3)),
  ],
  '7': [
    e(0, 2, 0, 1, 0, 0),
    a(x, 0, 2, 0, 2, 0),
    d(x, x, 0, 2, 1, 2),
    open(e(0, -1, -3, -3, -3, -2)),
    open(a(x, 0, -1, 0, -2, -3)),
  ],
  m7: [e(0, 2, 0, 0, 0, 0), a(x, 0, 2, 0, 1, 0), d(x, x, 0, 2, 1, 1)],
  m7b5: [e(0, x, 0, 0, -1, x), a(x, 0, 1, 0, 1, x), d(x, x, 0, 1, 1, 1)],
};

/** Playable shapes, from the nut upwards. */
export function shapesFor(chord: Chord, tuning = STANDARD_TUNING): ChordShape[] {
  return TEMPLATES[chord.quality]
    .flatMap(({ rootString, frets, openOnly }) => {
      const lowest = (chord.notes[0]!.chroma - (tuning[rootString]! % 12) + 12) % 12;
      const starts = openOnly ? [3].filter((f) => f === lowest) : [lowest, lowest + 12];
      return starts.map((rootFret): ChordShape => {
        const locations = frets.flatMap((fret, string) =>
          fret === null ? [] : [{ string, fret: rootFret + fret }],
        );
        return {
          id: `${rootString}-${rootFret}${openOnly ? 'o' : ''}`,
          rootString,
          rootFret,
          locations,
          muted: frets.flatMap((fret, string) => (fret === null ? [string] : [])),
        };
      });
    })
    .filter(({ locations }) => locations.every((l) => l.fret >= 0 && l.fret <= LAST_FRET))
    .sort((p, q) => lowestFret(p.locations) - lowestFret(q.locations));
}

export const lowestFret = (locations: Location[]): number =>
  Math.min(...locations.map((l) => l.fret));

/** Lowest note to highest. */
export const byPitch = (p: Location, q: Location): number => pitchAt(p) - pitchAt(q);
