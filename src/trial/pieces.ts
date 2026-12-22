// What the sound trial plays (R3-01). Timings are in beats.
export interface PieceNote {
  midi: number;
  beat: number;
  beats: number;
}
export interface Piece {
  id: string;
  label: string;
  notes: PieceNote[];
}

/** One note per half beat, up then back down. */
const upAndDown = (midis: number[]): PieceNote[] =>
  [...midis, ...midis.slice(0, -1).reverse()].map((midi, i, all) => ({
    midi,
    beat: i / 2,
    beats: i === all.length - 1 ? 2 : 0.5,
  }));

/** All strings together, each a little after the one below, like a strum. */
const strum = (midis: number[], beat: number, beats: number): PieceNote[] =>
  midis.map((midi, i) => ({ midi, beat: beat + i * 0.03, beats: beats - i * 0.03 }));

export const PIECES: Piece[] = [
  {
    id: 'notes',
    label: 'Low and high E',
    notes: [
      { midi: 40, beat: 0, beats: 3 },
      { midi: 76, beat: 4, beats: 3 },
    ],
  },
  {
    id: 'scale',
    label: 'E minor scale, fret 12',
    // E Aeolian, three notes per string, from fret 12 on the low E string.
    notes: upAndDown([52, 54, 55, 57, 59, 60, 62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79, 81]),
  },
  {
    id: 'arpeggio',
    label: 'Em7 arpeggio, fret 12',
    // The learner's compact Em7 shape from fret 12 (ADR-0012).
    notes: upAndDown([52, 55, 59, 62, 64, 67, 71, 74, 76]),
  },
  {
    id: 'chord',
    label: 'E minor chord',
    notes: [...strum([40, 47, 52, 55, 59, 64], 0, 2), ...strum([40, 47, 52, 55, 59, 64], 2, 4)],
  },
  {
    id: 'riff',
    label: 'Power chords',
    // E5, G5, A5, then E5 held: best heard with Crunch or Drive.
    notes: [
      [40, 0, 1],
      [43, 1, 1],
      [45, 2, 1.5],
      [40, 4, 0.5],
      [43, 4.5, 0.5],
      [46, 5, 0.5],
      [45, 5.5, 1],
      [40, 7, 3],
    ].flatMap(([root, beat, beats]) => strum([root!, root! + 7, root! + 12], beat!, beats!)),
  },
  {
    id: 'neck',
    label: 'Every note on the neck',
    notes: Array.from({ length: 47 }, (_, i) => ({ midi: 40 + i, beat: i / 4, beats: 0.25 })),
  },
];

/** Seconds from the first note's start to the last note's end. */
export const lengthOf = (piece: Piece, bpm: number): number =>
  Math.max(...piece.notes.map((n) => n.beat + n.beats)) * (60 / bpm);
