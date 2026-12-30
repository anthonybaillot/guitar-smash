// The learner's real guitar, recorded on an iPhone and through a cheap PC microphone (R3-03).
// Artificial guitars never showed the octave errors these did.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fromWav } from '../../trial/wav';
import { NoteTracker } from './note-tracker';

const string = (open: number) => Array.from({ length: 13 }, (_, fret) => open + fret);

/** What was played, and how many other notes may show: lifting a finger, or fretting the next note before picking, really does sound. */
const RECORDINGS = [
  { file: 'low-e-iphone.wav', played: string(40), others: 0 },
  { file: 'low-e-computer.wav', played: string(40), others: 3 },
  { file: 'a-string-iphone.wav', played: string(45), others: 3 },
  { file: 'open-strings-computer.wav', played: [40, 45, 50, 55, 59, 64], others: 0 },
];

/** Each different note shown, in order. */
function shown(file: string): number[] {
  const { samples, sampleRate } = fromWav(readFileSync(`tests/recordings/${file}`));
  const tracker = new NoteTracker(sampleRate);
  const notes: number[] = [];
  for (let i = 0; i + 128 <= samples.length; i += 128) {
    const midi = tracker.push(samples.subarray(i, i + 128))?.midi;
    if (midi !== undefined && midi !== notes.at(-1)) notes.push(midi);
  }
  return notes;
}

describe.each(RECORDINGS)('$file', ({ file, played, others }) => {
  const notes = shown(file);

  it('shows every note played, in order', () => {
    let next = 0;
    for (const midi of notes) if (midi === played[next]) next++;
    expect(next, `shown: ${notes.join(' ')}`).toBe(played.length);
  });

  it('never jumps up to an overtone of the note before', () => {
    const jumps = notes.filter((midi, i) => i > 0 && [12, 19, 24].includes(midi - notes[i - 1]!));
    expect(jumps, `shown: ${notes.join(' ')}`).toEqual([]);
  });

  it(`shows no more than ${others} other notes`, () => {
    expect(notes.length - played.length, `shown: ${notes.join(' ')}`).toBeLessThanOrEqual(others);
  });
});
