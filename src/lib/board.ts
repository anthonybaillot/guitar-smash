// Works out what to draw for a view. Contains no drawing code.
import { arpeggioShapes, type ArpeggioShape } from './music/arpeggios';
import { byPitch, chordsInKey, lowestFret, shapesFor, type Chord, type ChordShape } from './music/chords';
import { allLocations, boardNotes, pitchAt, type Location } from './music/guitar';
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

/** The positions to step through. Compact arpeggios skip those that start off the chord. */
function stops(view: View) {
  const chord = compactOf(view) && chordOf(view);
  const starts = chord && arpeggioShapes(chord).map((s) => s.start);
  const here = compactOf(view)?.start ?? startOf(view);
  const spots = spotsAlongNeck(view).filter((s) => !starts || starts.includes(s.start));
  return {
    spots,
    above: spots.find((s) => s.start > here),
    below: spots.findLast((s) => s.start < here),
  };
}

/** The position one step up or down the neck, going round at either end. */
export function stepSpot(view: View, by: 1 | -1): Spot {
  const { spots, above, below } = stops(view);
  return by === 1 ? (above ?? spots[0]!) : (below ?? spots.at(-1)!);
}

/** The next position up, or the one below for the last on the neck. */
export function neighbourOf(view: View): Spot {
  const { above, below } = stops(view);
  return (above ?? below)!;
}

export const nameSpot = (view: View, spot: Spot): string =>
  isModal(view)
    ? `${pretty(modeOfKey(view.key, spot.mode).root.name)} ${spot.mode}`
    : `position ${spot.box}`;

export const chordOf = (view: View): Chord | null =>
  view.chord !== null && isModal(view) ? chordsInKey(view.key, view.sevenths)[view.chord]! : null;

/** The compact arpeggio nearest the current position, if that is what is being shown. */
export function compactOf(view: View): ArpeggioShape | null {
  const chord = chordOf(view);
  if (!chord || view.play !== 'arpeggio' || view.fingering !== 'compact' || view.show === 'whole')
    return null;
  const distance = (s: ArpeggioShape) => Math.abs(s.start - startOf(view));
  return arpeggioShapes(chord).reduce((best, s) => (distance(s) < distance(best) ? s : best));
}

/** Where the notes of a view are played, when it shows one position. */
const placesIn = (view: View): Location[] =>
  compactOf(view)?.locations ?? positionFrom(scaleOf(view), startOf(view));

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
  const inPosition = whole ? () => true : holds(placesIn(view));
  const inNext =
    view.show === 'both' ? holds(placesIn({ ...view, ...neighbourOf(view) })) : () => false;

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

/** Where a note that was heard can be played, and how strongly to show each place (US-16). */
export interface HeardSpot extends Location {
  /** "here" is in the position being shown. */
  look: 'here' | 'elsewhere';
  /** Notes outside the scale look different. */
  inScale: boolean;
}

export function heardSpots(view: View, notes: DrawnNote[], midi: number): HeardSpot[] {
  const inScale = scaleOf(view).notes.some((n) => n.chroma === ((midi % 12) + 12) % 12);
  const places = allLocations().filter((l) => pitchAt(l) === midi);
  const main = notes.filter((n) => n.look === 'main');
  const isMain = (l: Location) => main.some((n) => n.string === l.string && n.fret === l.fret);
  // Prefer a place among the bright notes. A note that isn't one of them, such as a scale note
  // while a chord is showing, is still "here" if it is within the frets the position covers.
  const frets = main.map((n) => n.fret);
  const within = (l: Location) => l.fret >= Math.min(...frets) && l.fret <= Math.max(...frets);
  const here = places.some(isMain) ? isMain : within;
  return places.map((l) => ({ ...l, look: here(l) ? 'here' : 'elsewhere', inScale }));
}
