// Everything that defines what is on screen, and its text form for links and storage (ADR-0007).
// Links are a public format: keep old parameter names and values working.
import { startFrets } from './music/positions';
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
const SHOWS = ['faded', 'only', 'whole'] as const;
const LABELS = ['names', 'intervals', 'none'] as const;
const ROLES: readonly Role[] = ['root', 'third', 'fifth'];
const PARAMS = ['key', 'scale', 'mode', 'keep', 'start', 'show', 'labels', 'highlight'];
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
  highlights: Record<Role, boolean>;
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
  return params.toString();
}

/** Reads untrusted text. Anything missing or invalid becomes the default. */
export function fromQuery(query: string): View {
  const params = new URLSearchParams(query);
  const pick = <T extends string>(name: string, allowed: readonly T[], fallback: T): T =>
    allowed.find((value) => value === params.get(name)) ?? fallback;

  const highlight = params.get('highlight')?.split('.') ?? [];
  const valid = highlight.join() === 'none' || highlight.some((h) => ROLES.includes(h as Role));
  const on = (role: Role) => !valid || highlight.includes(role);

  const view: View = {
    key: pick('key', KEYS, 'G'),
    scale: pick('scale', SCALES, 'modes'),
    mode: pick('mode', MODES, 'Aeolian'),
    keep: pick('keep', KEEPS, 'key'),
    start: null,
    show: pick('show', SHOWS, 'faded'),
    labels: pick('labels', LABELS, 'names'),
    highlights: { root: on('root'), third: on('third'), fifth: on('fifth') },
  };
  if (view.scale === 'modes') {
    view.start = startFrets(scaleOf(view)).find((f) => String(f) === params.get('start')) ?? null;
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
