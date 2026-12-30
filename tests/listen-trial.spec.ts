// The temporary page for recording real guitar notes (R3-03). Plays an artificial guitar into
// Chromium's fake microphone, records it, and checks the saved file.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { addNoise, pluck } from '../src/lib/audio/synthetic';
import { fromWav, toWav } from '../src/trial/wav';

const RATE = 48000;
// The low E string, open then frets 1 and 2. Chromium plays the file round and round.
const sound = new Float32Array(RATE * 6);
[40, 41, 42].forEach((midi, i) => sound.set(pluck(midi, 1.1, RATE), Math.round(RATE * (0.5 + i * 1.2))));
const file = resolve(`node_modules/.cache/low-e-${process.pid}.wav`);
mkdirSync(resolve('node_modules/.cache'), { recursive: true });
writeFileSync(file, toWav(addNoise(sound, 0.001), RATE, ''));

test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium has a fake microphone');
test.use({
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${file}`,
    ],
  },
});

test('records notes, shows what it heard, and saves both in one file', async ({ page }) => {
  test.skip(!test.info().project.name.endsWith('desktop'), 'Not affected by screen size');
  test.setTimeout(60_000);
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  await page.goto('/listen-trial.html');
  await page.getByRole('button', { name: 'Turn on microphone' }).click();
  await page.getByRole('button', { name: 'Start recording' }).click();
  const heard = page.locator('.heard');
  await expect(heard).toContainText('E2', { timeout: 15_000 });
  await expect(heard).toContainText('F♯2', { timeout: 15_000 });
  await page.getByRole('button', { name: /Stop recording/ }).click();
  await expect(page.getByRole('status')).toContainText('Ready:');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save recording' }).click();
  const saved = await download;
  expect(saved.suggestedFilename()).toMatch(/^fretmode-low-e-computer-\d{12}\.wav$/);
  const wav = fromWav(readFileSync(await saved.path()));
  expect(wav.sampleRate).toBeGreaterThan(8000);
  expect(wav.samples.length).toBeGreaterThan(wav.sampleRate * 2);
  expect(wav.comment).toContain('Played: Low E string, open to fret 12');
  expect(wav.comment).toMatch(/Heard: .*E2 at \d+\.\d\d s/);
  expect(problems).toEqual([]);
});

test('fits a phone screen and passes accessibility checks', async ({ page }) => {
  await page.goto('/listen-trial.html');
  await page.getByRole('button', { name: 'Turn on microphone' }).click();
  await expect(page.getByRole('button', { name: 'Start recording' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});
