// Listens to the guitar through the microphone (US-15, US-16, ADR-0008). Sound is analysed on the
// device as it arrives, and is never recorded or sent anywhere.
import { openMicrophone, type Microphone } from './audio/microphone';
import { NoteTracker } from './audio/note-tracker';
import { rms } from './audio/pluck-listener';

export type Trouble = 'blocked' | 'missing' | 'busy' | 'unsupported' | 'failed';

export const TROUBLE: Record<Trouble, string> = {
  blocked:
    'The browser blocked the microphone. Allow it in the site settings next to the address bar, then try again. On an iPhone, check Settings > Apps > Safari > Microphone. On Windows, check Settings > Privacy & security > Microphone.',
  missing: 'No microphone was found. Check one is plugged in or turned on, then try again.',
  busy: 'The microphone could not be started. Another app may be using it: close that app, then try again.',
  unsupported: 'This browser cannot listen to the microphone. Try Safari, Chrome, Edge or Firefox.',
  failed: 'The microphone could not be started. Try again, or reload the page.',
};

function troubleOf(error: unknown): Trouble {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'blocked';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing';
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy';
  return 'failed';
}

/** No sound for this long means it isn't reaching the app. */
const NO_SOUND_MS = 1500;
/** Suggest moving closer after this long without a note. */
const NOTHING_HEARD_MS = 10_000;
/** How long a "too loud" warning stays after the sound last reached the microphone's limit. */
const TOO_LOUD_MS = 3000;
const CHECK_MS = 500;

export class Listener {
  state = $state<'off' | 'starting' | 'on'>('off');
  /** Why the microphone could not start. */
  trouble = $state<Trouble | null>(null);
  /** The note being played. Only changes when the note does, as the fretboard follows it. */
  midi = $state<number | null>(null);
  /** How far out of tune the note is, in hundredths of a semitone. */
  cents = $state(0);
  /** Loudness from 0 (-60 dB or less) to 1 (the microphone's limit), for a meter. */
  level = $state(0);
  /** The microphone is on, but no sound is arriving. */
  silent = $state(false);
  /** Technical details for working out why no sound is arriving. */
  details = $state('');
  /** No note has been heard for a while. */
  quiet = $state(false);
  tooLoud = $state(false);

  #mic: Microphone | null = null;
  #tracker: NoteTracker | null = null;
  #tuning = false;
  #timer: ReturnType<typeof setInterval> | undefined;
  #started = 0;
  #lastSound = 0;
  #lastNote = 0;
  #lastClip = -Infinity;

  /** Set while the tuner is showing, so the note is measured more precisely. */
  set tuning(on: boolean) {
    this.#tuning = on;
    if (this.#tracker) this.#tracker.tuning = on;
  }

  /** Call from a tap or click: browsers only allow sound to start from one. */
  async start() {
    if (this.state !== 'off') return;
    this.trouble = null;
    if (!navigator.mediaDevices?.getUserMedia) {
      this.trouble = 'unsupported';
      return;
    }
    this.state = 'starting';
    try {
      const mic = await openMicrophone((samples) => this.#hear(samples));
      if (this.state !== 'starting') {
        mic.stop(); // stopped while the browser was asking
        return;
      }
      this.#mic = mic;
      this.#tracker = new NoteTracker(mic.sampleRate);
      this.#tracker.tuning = this.#tuning;
      this.#started = this.#lastSound = this.#lastNote = performance.now();
      this.#timer = setInterval(() => this.#check(), CHECK_MS);
      this.state = 'on';
    } catch (error) {
      this.state = 'off';
      this.trouble = troubleOf(error);
    }
  }

  stop() {
    this.#mic?.stop();
    this.#mic = null;
    this.#tracker = null;
    clearInterval(this.#timer);
    this.state = 'off';
    this.midi = null;
    this.level = 0;
    this.silent = this.quiet = this.tooLoud = false;
  }

  /** Call from a tap if the browser has not let sound start, or has paused it. */
  resume() {
    this.#mic?.resume();
  }

  #hear(samples: Float32Array) {
    const tracker = this.#tracker;
    if (!tracker) return;
    const now = performance.now();
    let peak = 0;
    for (const s of samples) peak = Math.max(peak, Math.abs(s));
    if (peak > 0) this.#lastSound = now;
    if (peak > 0.99) this.#lastClip = now;
    // Falls slowly, so it can be read.
    const loudness = Math.min(1, Math.max(0, 1 + Math.log10(rms(samples) + 1e-9) / 3));
    const level = Math.max(this.level * 0.9, loudness);
    if (Math.abs(level - this.level) > 0.01) this.level = level;

    const note = tracker.push(samples);
    if (note) this.#lastNote = now;
    if (note?.midi !== (this.midi ?? undefined)) this.midi = note?.midi ?? null;
    if (note && Math.abs(note.cents - this.cents) >= 0.5) this.cents = note.cents;
    if (note && this.quiet) this.quiet = false;
  }

  #check() {
    const mic = this.#mic;
    if (!mic) return;
    const now = performance.now();
    this.silent = now - this.#started >= NO_SOUND_MS && (!mic.hasSound() || now - this.#lastSound >= NO_SOUND_MS);
    this.details = this.silent ? mic.diagnosis() : '';
    this.quiet = !this.silent && now - this.#lastNote >= NOTHING_HEARD_MS;
    this.tooLoud = now - this.#lastClip < TOO_LOUD_MS;
  }
}
