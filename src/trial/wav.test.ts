import { describe, expect, it } from 'vitest';
import { fromWav, toWav } from './wav';

describe('WAV files', () => {
  it('keep the sound, sample rate and comment', () => {
    const samples = Float32Array.from({ length: 1001 }, (_, i) => Math.sin(i / 10) * 0.5);
    const file = fromWav(toWav(samples, 48000, 'Heard: E2 F♯2'));
    expect(file.sampleRate).toBe(48000);
    expect(file.comment).toBe('Heard: E2 F♯2');
    expect(file.samples).toHaveLength(1001);
    for (let i = 0; i < samples.length; i++) expect(file.samples[i]).toBeCloseTo(samples[i]!, 4);
  });

  it('limit sound beyond the microphone’s range instead of wrapping round', () => {
    const file = fromWav(toWav(Float32Array.of(2, -2), 44100, ''));
    expect([...file.samples].map((s) => Math.round(s))).toEqual([1, -1]);
  });
});
