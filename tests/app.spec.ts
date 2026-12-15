import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-note]')).toHaveCount(18);
});

const press = (page: import('@playwright/test').Page, name: string | RegExp) =>
  page.getByRole('button', { name }).click();

test('opens on E Aeolian at fret 12', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('E Aeolian');
  await expect(page.locator('[data-string="0"][data-fret="12"]')).toHaveAttribute('data-role', 'root');
  await expect(page.getByText('Low E string: fret 12 E (root), fret 14 F♯, fret 15 G (3rd)')).toBeAttached();
});

test('changes mode, place on the neck and key', async ({ page }) => {
  await press(page, /Ionian/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('G Ionian');
  await expect(page.locator('[data-string="0"][data-fret="3"]')).toHaveAttribute('data-note', 'G');
  await press(page, /Aeolian/);
  await press(page, 'Open');
  await expect(page.locator('[data-string="0"][data-fret="0"]')).toHaveAttribute('data-role', 'root');
  await page.getByLabel('Key').selectOption('Bb');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('G Aeolian');
});

test('keeps the root and shows what changed', async ({ page }) => {
  await press(page, 'Keep E as root');
  await press(page, /Dorian/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('E Dorian');
  await expect(page.getByText('Compared with E Aeolian: C became C♯.')).toBeVisible();
  await expect(page.locator('[data-note="C#"] .changed').first()).toBeVisible();
  await expect(page.locator('[data-note="D"] .changed')).toHaveCount(0);
});

test('toggles highlights and labels', async ({ page }) => {
  const root = page.locator('[data-string="0"][data-fret="12"]');
  await press(page, 'Intervals');
  await expect(root).toHaveText('1');
  await expect(page.locator('[data-string="0"][data-fret="15"]')).toHaveText('♭3');
  await press(page, 'None');
  await expect(root).toHaveText('');
  await page.getByRole('button', { name: 'Root', exact: true }).click();
  await expect(page.locator('[data-role="root"]')).toHaveCount(0);
  await expect(page.locator('[data-note]')).toHaveCount(18);
});

test('shows pentatonic scales across the neck', async ({ page }) => {
  await page.getByLabel('Scale').selectOption('minor pentatonic');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('E minor pentatonic');
  await expect(page.locator('[data-note="C"], [data-note="F#"]')).toHaveCount(0);
  await expect(page.locator('[data-note="E"]').first()).toBeAttached();
});

test('fits the screen without sideways scrolling', async ({ page }) => {
  const board = page.getByRole('region', { name: 'Fretboard' });
  for (const name of MODE_NAMES) {
    await press(page, new RegExp(name));
    expect(await board.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(page.locator('[data-note]')).toHaveCount(18);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('keeps the selection when rotated', async ({ page }) => {
  await press(page, /Lydian/);
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: height, height: width });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('C Lydian');
  await expect(page.locator('[data-note]')).toHaveCount(18);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const [width, height] of [
  [568, 320],
  [667, 331],
  [740, 360],
  [844, 340],
] as const)
  test(`fits a phone on its side at ${width}x${height}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone');
    await page.setViewportSize({ width, height });
    await press(page, 'Keep E as root');
    for (const name of ['Ionian', 'Locrian', 'Dorian']) {
      await press(page, new RegExp(name));
      await page.evaluate(() => scrollTo(0, 0));
      const button = page.getByRole('button', { name: new RegExp(name) });
      await expect(button).toBeInViewport({ ratio: 0.95 });
      await expect(page.locator('[data-note]')).toHaveCount(18);
      const board = page.getByRole('region', { name: 'Fretboard' });
      await expect(board).toBeInViewport({ ratio: 0.99 });
      expect(await board.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

test('works with a keyboard', async ({ page }) => {
  await page.getByRole('button', { name: /Dorian/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A Dorian');
  await expect(page.getByRole('button', { name: /Dorian/ })).toBeFocused();
});

const MODE_NAMES = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'];
