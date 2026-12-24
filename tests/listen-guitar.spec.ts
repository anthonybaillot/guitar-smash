// Plays an artificial guitar into Chromium's fake microphone (US-15, US-16). Real guitars are
// tested by hand, in R3-08.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { inPanel, open } from './helpers';
import { addNoise, pluck } from '../src/lib/audio/synthetic';

const RATE = 48000;
// E3 (low E, fret 12, the root), F3 (outside the scale) and the open A string, then a pause.
// Chromium plays the file round and round.
const NOTES = [
  { midi: 52, at: 1, seconds: 1.4 },
  { midi: 53, at: 2.6, seconds: 1.4 },
  { midi: 45, at: 4.2, seconds: 2.5 },
];
const sound = new Float32Array(RATE * 9);
for (const n of NOTES) sound.set(pluck(n.midi, n.seconds, RATE), Math.round(RATE * n.at));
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
const file = resolve(`node_modules/.cache/guitar-${process.pid}.wav`);
mkdirSync(resolve('node_modules/.cache'), { recursive: true });
writeFileSync(file, Buffer.concat([header, Buffer.from(samples.buffer)]));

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

const heard = (page: import('@playwright/test').Page, string: number, fret: number) =>
  page.locator(`[data-heard][data-string="${string}"][data-fret="${fret}"]`);

test('lights up each note as it is played, and tunes the open strings', async ({ page }) => {
  test.setTimeout(60_000);
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto('/');
  await expect(page.locator('[data-note]')).toHaveCount(18);
  await open(page, 'listen');
  await inPanel(page, 'Start listening').click();
  await expect(page.locator('.listening')).toContainText('Listening');

  // E3: brightest where it is in the position, fainter where else it can be played.
  await expect(heard(page, 0, 12)).toHaveAttribute('data-heard', 'here', { timeout: 15_000 });
  // Phones show only the frets around the position.
  if (!test.info().project.name.endsWith('phone'))
    await expect(heard(page, 1, 7)).toHaveAttribute('data-heard', 'elsewhere');
  await expect(page.locator('.listening')).toContainText('Listening: E');
  await expect(page.locator('[data-heard][data-outside]')).toHaveCount(0);

  // F3 is not in E Aeolian.
  await expect(heard(page, 0, 13)).toHaveAttribute('data-outside', '', { timeout: 15_000 });
  await expect(heard(page, 0, 13)).toHaveAttribute('data-heard', 'here');
  await expect(page.locator('.listening')).toContainText('F, not in the scale');

  // The tuner shows the open A string as in tune.
  const tuner = page.locator('.tuner');
  await expect(tuner).toContainText('A string', { timeout: 15_000 });
  await expect(tuner).toContainText('In tune');

  await inPanel(page, 'About these').click();
  await expect(page.locator('#panel .group')).toHaveCount(2);
  for (const group of await page.locator('#panel .group').all()) await expect(group.locator('.note')).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);

  // Stopping clears everything from the neck.
  await page.getByRole('button', { name: 'Stop listening' }).first().click();
  await expect(page.locator('.listening')).toHaveCount(0);
  await expect(page.locator('[data-heard]')).toHaveCount(0);
  expect(problems).toEqual([]);
});
