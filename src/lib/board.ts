// Works out what to draw for a view. Contains no drawing code.
import { byPitch, chordsInKey, lowestFret, shapesFor, type Chord, type ChordShape } from './music/chords';
import { boardNotes, type Location } from './music/guitar';
import { defaultStartFret, mainNotes, positionFrom, startFrets } from './music/positions';
import { MODES, modeOfKey, pretty, type Mode, type ScaleNote } from './music/theory';
import { scaleOf, type View } from './view';

export interface DrawnNote extends Location {
  note: ScaleNote;
  /** "next" notes belong only to the neighbouring position. */
  look: 'main' | 'next' | 'faded';
  /** In both this position and its neighbour. */
  shared: boolean;
  /** Place in the arpeggio, from 1. */
  order: number | null;
}

/** One position on the neck: a mode, or a numbered position of a pentatonic or blues scale. */
export interface Spot {
  mode: Mode;
  box: number;
  start: number;
}

const isModal = (view: View) => view.scale === 'modes';

const firstNote = (view: View): ScaleNote =>
  isModal(view) ? scaleOf(view).root : mainNotes(scaleOf(view))[view.box - 1]!;

export const startsFor = (view: View): number[] => startFrets(scaleOf(view), firstNote(view));
export const usualStart = (view: View): number => defaultStartFret(scaleOf(view), firstNote(view));
export const startOf = (view: View): number => view.start ?? usualStart(view);

/** Every position of the key or scale, from the nut upwards. */
export function spotsAlongNeck(view: View): Spot[] {
  const spots = isModal(view)
    ? MODES.flatMap((mode) =>
        startFrets(modeOfKey(view.key, mode)).map((start) => ({ mode, box: view.box, start })),
      )
    : mainNotes(scaleOf(view)).flatMap((note, i) =>
        startFrets(scaleOf(view), note).map((start) => ({ mode: view.mode, box: i + 1, start })),
      );
  return spots.sort((a, b) => a.start - b.start);
}

const indexOfSpot = (view: View, spots: Spot[]) =>
  spots.findIndex((s) => s.mode === view.mode && s.box === view.box && s.start === startOf(view));

/** The position one step up or down the neck, going round at either end. */
export function stepSpot(view: View, by: 1 | -1): Spot {
  const spots = spotsAlongNeck(view);
  return spots[(indexOfSpot(view, spots) + by + spots.length) % spots.length]!;
}

/** The next position up, or the one below for the last on the neck. */
export function neighbourOf(view: View): Spot {
  const spots = spotsAlongNeck(view);
  const index = indexOfSpot(view, spots);
  return spots[index + 1] ?? spots[index - 1]!;
}

export const nameSpot = (view: View, spot: Spot): string =>
  isModal(view)
    ? `${pretty(modeOfKey(view.key, spot.mode).root.name)} ${spot.mode}`
    : `position ${spot.box}`;

export const chordOf = (view: View): Chord | null =>
  view.chord !== null && isModal(view) ? chordsInKey(view.key, view.sevenths)[view.chord]! : null;

/** The chosen shape, or the one nearest the current position. */
export function shapeOf(view: View): ChordShape | null {
  const chord = chordOf(view);
  if (!chord || view.play !== 'shape') return null;
  const shapes = shapesFor(chord);
  const here = lowestFret(positionFrom(scaleOf(view), startOf(view)));
  const distance = (s: ChordShape) => Math.abs(lowestFret(s.locations) - here);
  return (
    shapes.find((s) => s.id === view.shape) ??
    shapes.reduce((best, s) => (distance(s) < distance(best) ? s : best))
  );
}

export function notesToDraw(view: View): DrawnNote[] {
  const scale = scaleOf(view);
  const chord = chordOf(view);
  const shape = shapeOf(view);
  const whole = view.show === 'whole';
  const holds = (locations: Location[]) => {
    const keys = new Set(locations.map((l) => `${l.string}-${l.fret}`));
    return (l: Location) => keys.has(`${l.string}-${l.fret}`);
  };
  const inShape = shape && holds(shape.locations);
  const inPosition = whole ? () => true : holds(positionFrom(scale, startOf(view)));
  const inNext =
    view.show === 'both'
      ? holds(positionFrom(scaleOf({ ...view, ...neighbourOf(view) }), neighbourOf(view).start))
      : () => false;

  const notes = boardNotes(scale, null).flatMap((place): DrawnNote[] => {
    const tone = chord?.notes.find((n) => n.chroma === place.note.chroma);
    const note = tone ?? (chord ? { ...place.note, role: null } : place.note);
    const here = inPosition(place);
    const next = inNext(place);
    let look: DrawnNote['look'] = 'faded';
    if (inShape) look = inShape(place) ? 'main' : 'faded';
    else if (!chord || tone) look = here ? 'main' : next ? 'next' : 'faded';
    if (view.show === 'only' && look === 'faded' && (inShape || !here)) return [];
    const shared = !inShape && look === 'main' && next;
    return [{ string: place.string, fret: place.fret, note, look, shared, order: null }];
  });

  // Across the whole neck the same pitch appears several times, so there is no single order.
  if (chord && !shape && view.order && !whole)
    notes
      .filter((n) => n.look === 'main')
      .sort(byPitch)
      .forEach((n, i) => (n.order = i + 1));
  return notes;
}
