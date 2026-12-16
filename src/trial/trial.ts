import { Note } from 'tonal';
import type { Pluck } from '../lib/audio/pluck-listener';

export interface Target {
  midi: number;
  where: string;
}
const target = (note: string, where: string): Target => ({ midi: Note.midi(note)!, where });

/** Open strings, then notes from the E Aeolian position at fret 12. */
export const TARGETS: Target[] = [
  target('E2', 'Low E string, open'),
  target('A2', 'A string, open'),
  target('D3', 'D string, open'),
  target('G3', 'G string, open'),
  target('B3', 'B string, open'),
  target('E4', 'High E string, open'),
  target('E3', 'Low E string, fret 12 (double dot)'),
  target('B3', 'A string, fret 14 (2 above the double dot)'),
  target('E4', 'D string, fret 14 (2 above the double dot)'),
  target('G4', 'G string, fret 12 (double dot)'),
  target('E5', 'B string, fret 17 (5 above the double dot)'),
  target('G5', 'High E string, fret 15 (3 above the double dot)'),
];

export const noteName = (midi: number | null): string =>
  midi === null ? 'nothing' : Note.fromMidiSharps(midi);

/** null means the learner said the pluck was not heard. */
export interface Attempt {
  target: Target;
  pluck: Pluck | null;
  /** Time for sound to reach the page and be analysed. */
  overheadMs: number;
}

export interface Run {
  device: string;
  tone: string;
  noise: number;
  threshold: number;
  quietNotes: number;
  ignored: number;
  sampleRate: number;
  settings: MediaTrackSettings;
  attempts: Attempt[];
}

const decibels = (level: number) => (level > 0 ? `${(20 * Math.log10(level)).toFixed(0)} dB` : 'silent');
const delayOf = (a: Attempt) => (a.pluck?.first ? a.pluck.first.ms + a.overheadMs : null);

export function summarise(attempts: Attempt[]) {
  const total = attempts.length;
  const right = attempts.filter((a) => a.pluck?.first?.midi === a.target.midi);
  const delays = right.map((a) => delayOf(a)!).sort((a, b) => a - b);
  const at = (share: number) => delays[Math.min(delays.length - 1, Math.floor(delays.length * share))];
  return {
    total,
    right: right.length,
    settled: attempts.filter((a) => a.pluck?.settled === a.target.midi).length,
    missed: attempts.filter((a) => !a.pluck?.first).length,
    typicalMs: at(0.5),
    slowMs: at(0.95),
  };
}

const ms = (value: number | undefined) => (value === undefined ? '-' : `${value.toFixed(0)} ms`);

/** Plain text to paste. Leaves out the microphone's name, which can be personal. */
export function report(runs: Run[]): string {
  return runs
    .map((run, i) => {
      const s = summarise(run.attempts);
      const { echoCancellation, noiseSuppression, autoGainControl } = run.settings;
      const latency = (run.settings as { latency?: number }).latency;
      const rows = TARGETS.flatMap((t) => {
        const tries = run.attempts.filter((a) => a.target === t);
        if (!tries.length) return [];
        const heard = tries.map(({ pluck, overheadMs }) => {
          if (!pluck) return 'not heard';
          if (!pluck.first) return `unclear, settled on ${noteName(pluck.settled)}`;
          const { first } = pluck;
          const cents = `${first.cents >= 0 ? '+' : ''}${first.cents.toFixed(0)}c`;
          const later = pluck.settled === first.midi ? '' : ` then ${noteName(pluck.settled)}`;
          return `${noteName(first.midi)}${later} ${cents} ${ms(first.ms + overheadMs)} ${decibels(pluck.peak)}`;
        });
        return [`${t.where} (${noteName(t.midi)}): ${heard.join(' | ')}`];
      });
      const wrong = run.attempts
        .filter((a) => a.pluck && a.pluck.first?.midi !== a.target.midi)
        .map(
          (a) =>
            `  ${noteName(a.target.midi)}: ` +
            a.pluck!.readings.slice(0, 12).map((r) => `${noteName(r.midi)}/${r.clarity.toFixed(2)}`).join(' '),
        );
      return [
        `Run ${i + 1}: ${run.device}, ${run.tone}`,
        `Right first time ${s.right}/${s.total}, right once settled ${s.settled}/${s.total}, no note ${s.missed}`,
        `Delay: typical ${ms(s.typicalMs)}, slowest 5% ${ms(s.slowMs)}`,
        `Noise ${decibels(run.noise)}, threshold ${decibels(run.threshold)}, notes heard in silence ${run.quietNotes}, knocks ignored ${run.ignored}`,
        `Sample rate ${run.sampleRate}, input latency ${latency === undefined ? 'unknown' : ms(latency * 1000)}, echo/noise/gain processing ${echoCancellation ?? '?'}/${noiseSuppression ?? '?'}/${autoGainControl ?? '?'}`,
        ...rows,
        ...(wrong.length ? ['Detail of wrong or unclear notes:', ...wrong] : []),
      ].join('\n');
    })
    .join('\n\n');
}
