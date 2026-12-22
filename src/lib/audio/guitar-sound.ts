// Plays guitar notes through a small amp (ADR-0015). Notes are scheduled on the audio clock,
// so they stay in time however busy the page is.
import { pluckString } from './plucked-string';
import { SAMPLES, sampleFor } from './samples';

export type Voice = 'recorded' | 'generated';
export type Amp = 'clean' | 'crunch' | 'drive';

export interface Note {
  midi: number;
  /** When to play, on the audio clock (see `now`). Straight away if left out or past. */
  at?: number;
  /** How long to hold the note, in seconds. */
  seconds?: number;
  /** From 0 to 1. */
  level?: number;
}

export interface Playing {
  /** When the note starts, on the audio clock. */
  at: number;
  /** Let go of the note, now or at a time on the audio clock. */
  stop: (at?: number) => void;
}

declare global {
  interface Navigator {
    /** Safari 16.4 and later: says how sound from the page should behave. */
    audioSession?: { type: string };
  }
}

// How hard each amp setting drives the signal, and how much to turn it back down after.
const AMPS: Record<Amp, { drive: number; makeUp: number }> = {
  clean: { drive: 0, makeUp: 0 },
  crunch: { drive: 5, makeUp: 0.21 },
  drive: { drive: 28, makeUp: 0.18 },
};
/** Seconds for a note to die away once let go. */
const RELEASE = 0.08;
const GENERATED_SECONDS = 4;
/** Brings the recordings to the same loudness as generated notes (see sound.test.ts). */
export const RECORDED_GAIN = 0.8;

export class GuitarSound {
  voice: Voice = 'recorded';
  private context: AudioContext | null = null;
  private input!: GainNode;
  private clean!: GainNode;
  private pre!: GainNode;
  private post!: GainNode;
  private volume!: GainNode;
  private amp: Amp = 'clean';
  private level = 0.8;
  private loading: Promise<void> | null = null;
  private readonly recordings = new Map<string, AudioBuffer>();
  private readonly generated = new Map<number, AudioBuffer>();
  private readonly sounding = new Set<Playing>();

  /** `base` is where the recordings are, relative to the page. */
  constructor(private readonly base = './sounds/') {}

  /** Call from a tap or key press: browsers only allow sound to start after one. */
  start(): AudioContext {
    if (!this.context) {
      // Play even with an iPhone's silent switch on, as music apps do.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      this.context = new AudioContext({ latencyHint: 'interactive' });
      this.connect(this.context);
    }
    const context = this.context;
    if (context.state !== 'running') {
      void context.resume();
      // Older iPhones only start sound once something has played from a tap.
      const silence = context.createBufferSource();
      silence.buffer = context.createBuffer(1, 1, context.sampleRate);
      silence.connect(context.destination);
      silence.start();
    }
    if (this.voice === 'recorded') void this.load();
    return context;
  }

  /** False until the browser has actually started sound, which needs a speaker or headphones. */
  get running(): boolean {
    return this.context?.state === 'running';
  }

  /** The audio clock, in seconds. */
  now(): number {
    return this.context?.currentTime ?? 0;
  }

  /** Downloads the recordings, once. Notes play generated until they arrive. */
  load(): Promise<void> {
    const context = this.context;
    if (!context) return Promise.resolve();
    this.loading ??= Promise.all(
      SAMPLES.map(async ({ file }) => {
        const response = await fetch(this.base + file);
        if (!response.ok) throw new Error(`${file}: ${response.status}`);
        this.recordings.set(file, await context.decodeAudioData(await response.arrayBuffer()));
      }),
    ).then(
      () => undefined,
      (error: unknown) => {
        this.loading = null;
        throw error;
      },
    );
    return this.loading;
  }

  get loaded(): boolean {
    return this.recordings.size === SAMPLES.length;
  }

  setAmp(amp: Amp): void {
    this.amp = amp;
    if (!this.context) return;
    const t = this.context.currentTime;
    const { drive, makeUp } = AMPS[amp];
    this.clean.gain.setTargetAtTime(drive ? 0 : 1, t, 0.02);
    this.pre.gain.setTargetAtTime(drive, t, 0.02);
    this.post.gain.setTargetAtTime(makeUp, t, 0.02);
  }

  /** From 0 to 1. */
  setVolume(level: number): void {
    this.level = level;
    this.volume?.gain.setTargetAtTime(level, this.context!.currentTime, 0.02);
  }

  play({ midi, at = 0, seconds = 1.5, level = 0.8 }: Note): Playing {
    const context = this.start();
    const when = Math.max(at, context.currentTime);
    const source = context.createBufferSource();
    const gain = context.createGain();
    const { sample, rate } = sampleFor(midi);
    const recording = this.voice === 'recorded' ? this.recordings.get(sample.file) : undefined;
    if (recording) {
      source.buffer = recording;
      source.playbackRate.value = rate;
      // Repeat a short stretch at the end, so long notes keep ringing quietly.
      source.loop = true;
      source.loopStart = sample.loopStart;
      source.loopEnd = sample.loopEnd;
      gain.gain.value = level * RECORDED_GAIN;
    } else {
      source.buffer = this.generatedNote(context, midi);
      gain.gain.value = level;
    }
    source.connect(gain).connect(this.input);
    source.start(when);
    // Some browsers refuse a second stop time, so only ever bring it forward.
    let end = Infinity;
    const stopAt = (t: number) => {
      if (t >= end) return;
      end = t;
      try {
        source.stop(t);
      } catch {
        // Already stopped: the gain has faded it out anyway.
      }
    };
    let stopped = false;
    const playing: Playing = {
      at: when,
      stop: (end = context.currentTime) => {
        if (stopped) return;
        stopped = true;
        const t = Math.max(end, context.currentTime);
        gain.gain.setTargetAtTime(0, t, RELEASE / 3);
        stopAt(t + RELEASE * 2);
      },
    };
    // Scheduled now, so the note ends on time even if the page is busy then.
    gain.gain.setTargetAtTime(0, when + seconds, RELEASE / 3);
    source.onended = () => this.sounding.delete(playing);
    this.sounding.add(playing);
    // Generated notes have a fixed length, so may end sooner.
    stopAt(when + Math.min(seconds + RELEASE * 2, recording ? Infinity : GENERATED_SECONDS));
    return playing;
  }

  /** Stops every note, including ones not yet started. */
  stopAll(): void {
    for (const playing of this.sounding) playing.stop();
    this.sounding.clear();
  }

  /** Details for working out why there is no sound. */
  describe(): string {
    const c = this.context;
    if (!c) return 'Sound not started yet';
    return [
      `State: ${c.state}`,
      `Sample rate: ${c.sampleRate} Hz`,
      `Delay: ${Math.round(c.baseLatency * 1000)} ms + ${Math.round((c.outputLatency || 0) * 1000)} ms output`,
      `Silent switch ignored: ${navigator.audioSession ? 'yes' : 'not supported'}`,
      `Recordings: ${this.recordings.size} of ${SAMPLES.length}`,
    ].join('\n');
  }

  private generatedNote(context: AudioContext, midi: number): AudioBuffer {
    let buffer = this.generated.get(midi);
    if (!buffer) {
      const samples = pluckString(midi, context.sampleRate, GENERATED_SECONDS);
      buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      this.generated.set(midi, buffer);
    }
    return buffer;
  }

  /** Notes → clean or driven amp → volume → limiter → speakers. */
  private connect(context: AudioContext): void {
    this.input = context.createGain();
    this.clean = context.createGain();
    this.pre = context.createGain();
    this.post = context.createGain();
    this.volume = context.createGain();
    this.volume.gain.value = this.level;

    const shaper = context.createWaveShaper();
    const curve = new Float32Array(2048);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(2.5 * x) / Math.tanh(2.5);
    }
    shaper.curve = curve;
    shaper.oversample = '4x';
    // A guitar speaker: little below 90 Hz or above 4.5 kHz.
    const low = new BiquadFilterNode(context, { type: 'highpass', frequency: 90 });
    const high = new BiquadFilterNode(context, { type: 'lowpass', frequency: 4500, Q: 0.9 });
    // Stops loud chords from distorting the speakers.
    const limiter = new DynamicsCompressorNode(context, {
      threshold: -8,
      knee: 6,
      ratio: 12,
      attack: 0.003,
      release: 0.25,
    });

    this.input.connect(this.clean).connect(this.volume);
    this.input.connect(this.pre).connect(shaper).connect(low).connect(high).connect(this.post);
    this.post.connect(this.volume);
    this.volume.connect(limiter).connect(context.destination);
    const { drive, makeUp } = AMPS[this.amp];
    this.clean.gain.value = drive ? 0 : 1;
    this.pre.gain.value = drive;
    this.post.gain.value = makeUp;
  }
}
