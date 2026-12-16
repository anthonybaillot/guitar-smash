// Plays an artificial guitar into the browser's fake microphone.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { addNoise, pluck } from '../src/lib/audio/synthetic';
import { TARGETS } from '../src/trial/trial';

const RATE = 48000;
const sound = new Float32Array(RATE * 24);
TARGETS.forEach((t, i) => sound.set(pluck(t.midi, 0.6, RATE), Math.round(RATE * (6 + i * 1.3))));
const samples = Int16Array.from(addNoise(sound, 0.001), (s) => s * 32767);
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + samples.byteLength, 4);
header.write('WAVEfmt ', 8);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22);
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(samples.byteLength, 40);
const file = resolve(`node_modules/.cache/plucks-${process.pid}.wav`);
mkdirSync(resolve('node_modules/.cache'), { recursive: true });
writeFileSync(file, Buffer.concat([header, Buffer.from(samples.buffer)]));

test.use({
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${file}`,
    ],
  },
});

test('hears every note in a quick run', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop', 'Not affected by screen size');
  test.setTimeout(60_000);
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  await page.goto('/mic-trial.html');
  await page.getByRole('button', { name: 'Turn on microphone' }).click();
  await page.getByRole('button', { name: 'Quick, 12 notes' }).click();
  await page.getByRole('button', { name: 'Start trial' }).click();
  await expect(page.getByText('Note 1 of 12')).toBeVisible({ timeout: 10_000 });
  const results = page.getByRole('region', { name: 'Results' });
  await expect(results).toBeVisible({ timeout: 40_000 });
  await expect(results).toContainText('Right first time 12/12');
  console.log(await results.textContent());
  expect(problems).toEqual([]);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test('explains what to do when the microphone is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException('blocked', 'NotAllowedError'));
  });
  await page.goto('/mic-trial.html');
  await page.getByRole('button', { name: 'Turn on microphone' }).click();
  await expect(page.getByRole('alert')).toContainText('blocked the microphone');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('says when the microphone gives only silence', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.resolve(new AudioContext().createMediaStreamDestination().stream);
  });
  await page.goto('/mic-trial.html');
  await page.getByRole('button', { name: 'Turn on microphone' }).click();
  await expect(page.getByRole('alert')).toContainText('no sound is reaching the page');
  await expect(page.getByRole('alert')).toContainText('context running');
});
