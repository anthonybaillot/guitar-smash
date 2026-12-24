// The only module that uses Tonal (ADR-0005).
import { Note, Scale } from 'tonal';

export const KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const;
export type Key = (typeof KEYS)[number];

export const MODES = [
  'Ionian',
  'Dorian',
  'Phrygian',
  'Lydian',
  'Mixolydian',
  'Aeolian',
  'Locrian',
] as const;
export type Mode = (typeof MODES)[number];

export const OTHER_SCALES = [
  'major pentatonic',
  'minor pentatonic',
  'major blues',
  'minor blues',
] as const;
export type OtherScale = (typeof OTHER_SCALES)[number];

/** Only chords have a seventh. */
export type Role = 'root' | 'third' | 'fifth' | 'seventh';

export interface ScaleNote {
  name: string;
  /** Pitch class: 0 is C, 11 is B. */
  chroma: number;
  /** Interval from the scale's root, e.g. "b3". */
  interval: string;
  role: Role | null;
  /** The extra note that turns a pentatonic into a blues scale. */
  passing?: boolean;
}

export interface GuitarScale {
  name: string;
  root: ScaleNote;
  notes: ScaleNote[];
}

export const midi = (note: string): number => {
  const value = Note.midi(note);
  if (value === null) throw new Error(`Not a note with an octave: ${note}`);
  return value;
};

export const pretty = (name: string): string => name.replaceAll('#', '♯').replaceAll('b', '♭');

const majorNotes = (key: Key): string[] => Scale.get(`${key} major`).notes;
const chromaOf = (name: string): number => Note.chroma(name);

export const relativeMinor = (key: Key): string => majorNotes(key)[5]!;

export const keyLabel = (key: Key): string =>
  `${pretty(key)} major / ${pretty(relativeMinor(key))} minor`;

/** Turns Tonal's "3m", "5d" or "4A" into "b3", "b5" or "#4". */
function intervalLabel(interval: string): string {
  const number = interval.slice(0, -1);
  const quality = interval.slice(-1);
  return (quality === 'm' || quality === 'd' ? 'b' : quality === 'A' ? '#' : '') + number;
}

function build(root: string, type: string): GuitarScale {
  const scale = Scale.get(`${root} ${type.toLowerCase()}`);
  if (scale.empty) throw new Error(`Unknown scale: ${root} ${type}`);
  // Blues scales have two kinds of 3rd or 5th. The later one is the main chord note.
  const main = (number: string) => scale.intervals.findLast((i) => i.startsWith(number));
  const third = main('3');
  const fifth = main('5');
  const blue = type === 'minor blues' ? 'b5' : type === 'major blues' ? 'b3' : null;
  const notes = scale.notes.map((name, i): ScaleNote => {
    const interval = scale.intervals[i]!;
    return {
      name,
      chroma: chromaOf(name),
      interval: intervalLabel(interval),
      role: i === 0 ? 'root' : interval === third ? 'third' : interval === fifth ? 'fifth' : null,
      ...(intervalLabel(interval) === blue && { passing: true }),
    };
  });
  return { name: `${root} ${type}`, root: notes[0]!, notes };
}

/** The mode starting on its own degree of the key, e.g. G and Aeolian give E Aeolian. */
export const modeOfKey = (key: Key, mode: Mode): GuitarScale =>
  build(majorNotes(key)[MODES.indexOf(mode)]!, mode);

/** Minor scales use the relative minor, e.g. G gives E minor pentatonic. */
export const otherScale = (key: Key, type: OtherScale): GuitarScale =>
  build(type.startsWith('minor') ? relativeMinor(key) : key, type);

/** The key in which a mode has the given root, e.g. E and Dorian give D. */
export function keyForRoot(rootChroma: number, mode: Mode): Key {
  const degree = MODES.indexOf(mode);
  return KEYS.find((key) => chromaOf(majorNotes(key)[degree]!) === rootChroma)!;
}

/**
 * A note's name, without its octave: spelt as in the scale, or with the scale's kind of accidental
 * if it is outside it. 61 is C# in A major, Db in Ab major.
 */
export function noteName(midiNumber: number, scale: GuitarScale): string {
  const chroma = ((midiNumber % 12) + 12) % 12;
  const own = scale.notes.find((n) => n.chroma === chroma);
  if (own) return own.name;
  const flats = scale.notes.some((n) => n.name.includes('b'));
  return Note.pitchClass(flats ? Note.fromMidi(midiNumber) : Note.fromMidiSharps(midiNumber));
}

/** Scientific octave number, so that middle C (60) is C4. */
export const octaveOf = (midiNumber: number): number => Math.floor(midiNumber / 12) - 1;
