// Acceptance criteria for US-08, US-10, US-11 and the arrows in US-21.
import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';
import { choose, inPanel, open, pressChords, pressScale, pressView, title } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-note]')).toHaveCount(18);
});

const step = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const frets = (page: Page) =>
  page.locator('[data-note]').evaluateAll((notes) =>
    notes
      .map((n) => `${(n as SVGElement).dataset.string}:${(n as SVGElement).dataset.fret}`)
      .sort(),
  );

test('steps through positions in order along the neck', async ({ page }) => {
  await choose(page, 'Key', 'C');
  await pressScale(page, /Ionian/);
  await page.keyboard.press('Escape');
  for (const [name, fret] of [
    ['D Dorian', 'fret 10'],
    ['E Phrygian', 'fret 12'],
    ['F Lydian', 'fret 13'],
    ['G Mixolydian', 'fret 15'],
  ] as const) {
    await step(page, 'Next position');
    await expect(title(page)).toHaveText(name);
    await expect(page.locator('h1 .detail')).toContainText(fret);
  }
  await step(page, 'Previous position');
  await expect(title(page)).toHaveText('F Lydian');
});

test('the arrows follow a left-handed neck', async ({ page }) => {
  await pressView(page, 'Left-handed');
  const next = (await page.getByRole('button', { name: 'Next position', exact: true }).boundingBox())!;
  const previous = (await page.getByRole('button', { name: 'Previous position' }).boundingBox())!;
  expect(next.x).toBeLessThan(previous.x);
  await step(page, 'Next position');
  await expect(title(page)).toHaveText('F♯ Locrian');
});

test('shows the next position, and which notes are in both', async ({ page }) => {
  await pressView(page, 'Next position too');
  await expect(page.locator('[data-note]')).toHaveCount(18);
  await expect(page.getByText('Outlined: F♯ Locrian, fret 14.')).toBeVisible();
  const shared = await page.locator('.in-both').count();
  expect(shared).toBeGreaterThan(0);
  expect((await page.locator('[data-next]').count()) + shared).toBe(18);
});

test('steps through five pentatonic and blues positions', async ({ page }) => {
  await choose(page, 'Scale', 'minor pentatonic');
  await expect(title(page)).toHaveText('E minor pentatonic');
  await expect(page.locator('[data-note]')).toHaveCount(12);
  await expect(page.locator('h1 .detail')).toContainText('Position 1 · fret 12');
  await expect(inPanel(page, /Position \d/)).toHaveCount(5);
  await step(page, 'Next position');
  await expect(page.locator('h1 .detail')).toContainText('Position 2 · fret 15');
  await choose(page, 'Scale', 'minor blues');
  await expect(page.locator('[data-note="Bb"]').first()).toBeAttached();
  await expect(page.getByRole('button', { name: 'Chords' })).toHaveCount(0);
});

test('lists the chords in the key, and highlights one', async ({ page }) => {
  await open(page, 'chords');
  for (const name of ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F♯dim'])
    await expect(page.locator('#panel').getByRole('button', { name, exact: true })).toBeVisible();
  await pressChords(page, 'Em');
  await expect(page.locator('[data-note]:not([data-note="E"], [data-note="G"], [data-note="B"])')).toHaveCount(0);
  await expect(page.locator('circle.faded').first()).toBeVisible();
  await pressChords(page, 'No chord');
  await expect(page.locator('[data-note]')).toHaveCount(18);
});

test('shows the E minor arpeggio from the story, in order', async ({ page }) => {
  await pressChords(page, 'Em');
  await pressChords(page, 'Follow the scale');
  expect(await frets(page)).toEqual(
    ['0:12', '0:15', '1:14', '2:14', '3:12', '3:16', '4:17', '5:15'].sort(),
  );
  await expect(page.locator('[data-string="0"][data-fret="12"] .order-text')).toHaveText('1');
  await expect(page.locator('[data-string="5"][data-fret="15"] .order-text')).toHaveText('8');
  await expect(page.locator('.path')).toBeAttached();
  await pressChords(page, 'Off');
  await expect(page.locator('.order-text, .path')).toHaveCount(0);
  await pressChords(page, 'Four (7ths)');
  await expect(page.locator('[data-note="D"][data-role="seventh"]').first()).toBeAttached();
  await pressView(page, 'Whole neck');
  expect(await page.locator('[data-note]').count()).toBeGreaterThan(30);
});

test('keeps compact arpeggios in one place, and steps between them', async ({ page }) => {
  await pressChords(page, 'Four (7ths)');
  await pressChords(page, 'Em7');
  expect(await frets(page)).toEqual(
    ['0:12', '0:15', '1:14', '2:12', '2:14', '3:12', '4:12', '4:15', '5:12'].sort(),
  );
  await step(page, 'Previous position');
  await expect(title(page)).toHaveText('D Mixolydian');
  await step(page, 'Previous position');
  await expect(title(page)).toHaveText('B Phrygian');
  expect(await frets(page)).toEqual(
    ['0:7', '1:5', '1:7', '2:5', '2:9', '3:7', '3:9', '4:8', '5:7'].sort(),
  );
  await pressScale(page, /Dorian/);
  await expect(page.getByText('Nearest Em7 arpeggio, fret 3: E, G, B, D.')).toBeVisible();
  await pressView(page, 'Whole neck');
  await open(page, 'chords');
  await expect(inPanel(page, 'Compact')).toHaveCount(0);
});

test('shows chord shapes differently from arpeggios', async ({ page }) => {
  await pressChords(page, 'Em');
  await pressChords(page, 'Chord shape');
  await expect(page.locator('.grip')).toBeAttached();
  await expect(page.locator('.path, .order-text')).toHaveCount(0);
  await pressChords(page, 'Low E open');
  expect(await frets(page)).toEqual(['0:0', '1:2', '2:2', '3:0', '4:0', '5:0']);
  await pressChords(page, 'D');
  await pressChords(page, /^D open/);
  await expect(page.locator('.muted')).toHaveCount(2);
  await pressChords(page, 'Arpeggio');
  await expect(page.locator('.grip, .muted')).toHaveCount(0);
});

test('keeps a chord on the same root when comparing modes', async ({ page }) => {
  await pressChords(page, 'Em');
  await pressScale(page, 'Keep E as root');
  await pressScale(page, /Ionian/);
  await expect(page.getByRole('button', { name: 'Chords: E shown' })).toBeVisible();
});

test('restores chords, arpeggios and positions from a link', async ({ page }) => {
  await pressChords(page, 'Am');
  await pressChords(page, 'Chord shape');
  await pressChords(page, 'A open');
  const before = await frets(page);
  await page.goto(page.url());
  await expect(page.getByRole('button', { name: 'Chords: Am shown' })).toBeVisible();
  expect(await frets(page)).toEqual(before);
  await page.goto('/?key=G&scale=minor+pentatonic&box=3');
  await expect(page.locator('h1 .detail')).toContainText('Position 3');
});
