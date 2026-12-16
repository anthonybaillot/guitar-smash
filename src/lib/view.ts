// Everything that defines what is on screen, and its text form for links and storage (ADR-0007).
// Links are a public format: keep old parameter names and values working.
import { chordsInKey, shapesFor } from './music/chords';
import { mainNotes, startFrets } from './music/positions';
import {
  KEYS,
  MODES,
  modeOfKey,
  OTHER_SCALES,
  otherScale,
  type GuitarScale,
  type Key,
  type Mode,
  type OtherScale,
  type Role,
} from './music/theory';

const SCALES = ['modes', ...OTHER_SCALES] as const;
const KEEPS = ['key', 'root'] as const;
const SHOWS = ['faded', 'only', 'both', 'whole'] as const;
const PLAYS = ['arpeggio', 'shape'] as const;
const FINGERINGS = ['compact', 'scale'] as const;
export type ScaleRole = Exclude<Role, 'seventh'>;
const LABELS = ['names', 'intervals', 'none'] as const;
const ROLES: readonly ScaleRole[] = ['root', 'third', 'fifth'];
const PARAMS = ['key', 'scale', 'mode', 'keep', 'start', 'show', 'labels', 'highlight', 'box', 'chord'];
const STORAGE_KEY = 'guitar-smash:view';
const HAND_KEY = 'guitar-smash:left-handed';

export interface View {
  key: Key;
  scale: 'modes' | OtherScale;
  mode: Mode;
  /** What stays the same when the mode changes. */
  keep: (typeof KEEPS)[number];
  /** Fret on the low E string, or null for the usual place. */
  start: number | null;
  show: (typeof SHOWS)[number];
  labels: (typeof LABELS)[number];
  highlights: Record<ScaleRole, boolean>;
  /** Which position of a pentatonic or blues scale, from 1 to 5. */
  box: number;
  /** A chord in the key, where 0 is built on the first note of the major key. */
  chord: number | null;
  sevenths: boolean;
  play: (typeof PLAYS)[number];
  /** Arpeggios in one hand position, or picked out of the scale position. */
  fingering: (typeof FINGERINGS)[number];
  /** Which chord shape, or null for the nearest. */
  shape: string | null;
  /** Number the notes of an arpeggio. */
  order: boolean;
}

export const scaleOf = (view: Pick<View, 'key' | 'scale' | 'mode'>): GuitarScale =>
  view.scale === 'modes' ? modeOfKey(view.key, view.mode) : otherScale(view.key, view.scale);

export function toQuery(view: View): string {
  const params = new URLSearchParams({
    key: view.key,
    scale: view.scale,
    mode: view.mode,
    keep: view.keep,
    show: view.show,
    labels: view.labels,
    highlight: ROLES.filter((role) => view.highlights[role]).join('.') || 'none',
  });
  if (view.start !== null) params.set('start', String(view.start));
  if (view.scale !== 'modes') params.set('box', String(view.box));
  else if (view.chord !== null) {
    params.set('chord', String(view.chord + 1));
    params.set('type', view.sevenths ? '7th' : 'triad');
    params.set('play', view.play);
    params.set('fingering', view.fingering);
    params.set('order', view.order ? 'yes' : 'no');
    if (view.shape) params.set('shape', view.shape);
  }
  return params.toString();
}

/** Reads untrusted text. Anything missing or invalid becomes the default. */
export function fromQuery(query: string): View {
  const params = new URLSearchParams(query);
  const pick = <T extends string>(name: string, allowed: readonly T[], fallback: T): T =>
    allowed.find((value) => value === params.get(name)) ?? fallback;

  const highlight = params.get('highlight')?.split('.') ?? [];
  const valid = highlight.join() === 'none' || highlight.some((h) => ROLES.includes(h as ScaleRole));
  const on = (role: ScaleRole) => !valid || highlight.includes(role);

  const view: View = {
    key: pick('key', KEYS, 'G'),
    scale: pick('scale', SCALES, 'modes'),
    mode: pick('mode', MODES, 'Aeolian'),
    keep: pick('keep', KEEPS, 'key'),
    start: null,
    show: pick('show', SHOWS, 'faded'),
    labels: pick('labels', LABELS, 'names'),
    highlights: { root: on('root'), third: on('third'), fifth: on('fifth') },
    box: Number(pick('box', ['1', '2', '3', '4', '5'], '1')),
    chord: null,
    sevenths: params.get('type') === '7th',
    play: pick('play', PLAYS, 'arpeggio'),
    fingering: pick('fingering', FINGERINGS, 'compact'),
    shape: null,
    order: params.get('order') !== 'no',
  };
  const modal = view.scale === 'modes';
  const scale = scaleOf(view);
  const first = modal ? scale.root : mainNotes(scale)[view.box - 1];
  view.start = startFrets(scale, first).find((f) => String(f) === params.get('start')) ?? null;
  const chord = Number(pick('chord', ['1', '2', '3', '4', '5', '6', '7'], '' as '1'));
  if (modal && chord) {
    view.chord = chord - 1;
    const shapes = shapesFor(chordsInKey(view.key, view.sevenths)[view.chord]!);
    view.shape = shapes.find((s) => s.id === params.get('shape'))?.id ?? null;
  }
  return view;
}

/** A link wins over the saved view. */
export function chooseView(linkQuery: string, savedQuery: string | null): View {
  const link = new URLSearchParams(linkQuery);
  return fromQuery(PARAMS.some((name) => link.has(name)) ? linkQuery : (savedQuery ?? ''));
}

// Storage can be blocked or full. The app still works, it just will not remember.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* nothing to do */
  }
}

export const readSaved = () => read(STORAGE_KEY);
export const save = (query: string) => write(STORAGE_KEY, query);

// Belongs to the player, not the view, so it is kept out of links.
export const readLeftHanded = () => read(HAND_KEY) === 'yes';
export const saveLeftHanded = (on: boolean) => write(HAND_KEY, on ? 'yes' : 'no');
