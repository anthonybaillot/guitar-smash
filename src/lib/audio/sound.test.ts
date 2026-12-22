import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RECORDED_GAIN } from './guitar-sound';
import { detectPitch, nearestNote } from './pitch';
import { pluckString } from './plucked-string';
import { SAMPLES, sampleFor } from './samples';

const RATE = 48000;
const NECK = Array.from({ length: 86 - 40 + 1 }, (_, i) => 40 + i); // low E open to fret 22 on high E

/** A recording as numbers from -1 to 1, read from its WAV file. */
function recording(file: string): { samples: Float32Array; rate: number } {
  const wav = readFileSync(`public/sounds/${file}`);
  const pcm = new Int16Array(wav.buffer.slice(wav.byteOffset + 44, wav.byteOffset + wav.length));
  return { samples: Float32Array.from(pcm, (s) => s / 32768), rate: wav.readUInt32LE(24) };
}

/** Plays a recording faster or slower, as the browser does, at 48 kHz. */
function speedUp(midi: number, seconds: number): Float32Array {
  const { sample, rate } = sampleFor(midi);
  const { samples, rate: recorded } = recording(sample.file);
  const step = (rate * recorded) / RATE;
  return Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => {
    const at = i * step;
    const j = Math.floor(at);
    return (samples[j] ?? 0) + ((samples[j + 1] ?? 0) - (samples[j] ?? 0)) * (at - j);
  });
}

const rms = (s: Float32Array) => Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length);

function expectInTune(samples: Float32Array, midi: number, cents: number) {
  const pitch = detectPitch(samples, RATE)!;
  const note = nearestNote(pitch.frequency);
  expect(note.midi, `note ${midi}`).toBe(midi);
  expect(Math.abs(note.cents), `note ${midi}: ${note.cents.toFixed(1)} cents`).toBeLessThan(cents);
}

describe('recorded guitar', () => {
  it('has one recording for every note on the neck, never stretched more than 8 semitones', () => {
    for (const midi of NECK) {
      const { sample, rate } = sampleFor(midi);
      expect(midi >= sample.low || sample === SAMPLES[0]).toBe(true);
      expect(midi <= sample.high).toBe(true);
      expect(Math.abs(Math.log2(rate) * 12)).toBeLessThan(8);
    }
  });

  it('plays every note on the neck in tune', () => {
    for (const midi of NECK) expectInTune(speedUp(midi, 0.4).slice(9600, 11648), midi, 8);
  });

  it('loops a short stretch near the end of each recording', () => {
    for (const s of SAMPLES) {
      const { samples, rate } = recording(s.file);
      expect(s.loopEnd - s.loopStart).toBeGreaterThan(0.01);
      expect(s.loopEnd).toBeLessThanOrEqual(samples.length / rate);
      expect(s.loopStart).toBeGreaterThan(0.9);
    }
  });
});

describe('generated guitar', () => {
  it('plays every note on the neck in tune', () => {
    for (const midi of NECK) expectInTune(pluckString(midi, RATE, 0.3).slice(4800, 6848), midi, 3);
  });

  it('is in tune at other sample rates', () => {
    for (const midi of [40, 64, 86]) {
      const at44 = pluckString(midi, 44100, 0.3).slice(4410, 6458);
      const pitch = nearestNote(detectPitch(at44, 44100)!.frequency);
      expect(pitch.midi).toBe(midi);
      expect(Math.abs(pitch.cents)).toBeLessThan(3);
    }
  });

  it('never clips, and low notes ring longer than high ones', () => {
    for (const midi of NECK) {
      const note = pluckString(midi, RATE, 3);
      expect(note.reduce((a, v) => Math.max(a, Math.abs(v)), 0), `note ${midi}`).toBeLessThan(1);
    }
    const fade = (midi: number) => {
      const note = pluckString(midi, RATE, 3);
      return rms(note.slice(2 * RATE, 2.2 * RATE)) / rms(note.slice(0, 0.2 * RATE));
    };
    expect(fade(40)).toBeGreaterThan(fade(64));
    expect(fade(64)).toBeGreaterThan(fade(86));
  });

  it('is the same every time', () => {
    expect(pluckString(52, RATE, 0.1)).toEqual(pluckString(52, RATE, 0.1));
  });
});

it('plays recorded and generated notes at about the same loudness', () => {
  const ratios = NECK.map((midi) => {
    const recorded = rms(speedUp(midi, 0.25)) * RECORDED_GAIN;
    return recorded / rms(pluckString(midi, RATE, 0.25));
  });
  const average = 2 ** (ratios.reduce((a, r) => a + Math.log2(r), 0) / ratios.length);
  console.log('Loudness, recorded ÷ generated:', average.toFixed(2));
  expect(average).toBeGreaterThan(0.8);
  expect(average).toBeLessThan(1.25);
});
