// Acceptance criteria for US-01, US-03, US-04, US-05 and US-07 that concern the drawing itself.
import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';
import { choose, inPanel, open, pressScale, pressView } from './helpers';

const box = async (page: Page, selector: string, nth = 0) =>
  (await page.locator(selector).nth(nth).boundingBox())!;
const middle = (b: { x: number; y: number; width: number; height: number }) => ({
  x: b.x + b.width / 2,
  y: b.y + b.height / 2,
});
const at = (string: number, fret: number) => `[data-string="${string}"][data-fret="${fret}"]`;

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-note]')).toHaveCount(18);
});

test('draws a 22-fret neck with the low E at the bottom and the nut on the left', async ({ page }) => {
  await pressView(page, 'Whole neck');
  await expect(page.locator('.string')).toHaveCount(6);
  await expect(page.locator('.fret')).toHaveCount(22);
  await expect(page.locator('.nut')).toHaveCount(1);
  await expect(page.locator('.number')).toHaveText(['Open', ...Array.from({ length: 22 }, (_, i) => `${i + 1}`)]);
  await expect(page.locator('.inlay')).toHaveCount(10); // one each at 3, 5, 7, 9, 15, 17, 19, 21 and two at 12

  const lowE = middle(await box(page, at(0, 12)));
  const highE = middle(await box(page, at(5, 12)));
  expect(lowE.y).toBeGreaterThan(highE.y);
  expect(middle(await box(page, at(0, 0))).x).toBeLessThan(middle(await box(page, '.nut')).x);
  expect(middle(await box(page, '.nut')).x).toBeLessThan(middle(await box(page, at(0, 2))).x);
});

test('shows the position with the key, alone, or the whole neck', async ({ page }) => {
  await expect(page.locator('circle.faded').first()).toBeVisible();
  await pressView(page, 'Position only');
  await expect(page.locator('circle.faded')).toHaveCount(0);
  await expect(page.locator('[data-note]')).toHaveCount(18);
  await pressView(page, 'Whole neck');
  await expect(page.locator('circle.faded')).toHaveCount(0);
  expect(await page.locator('[data-note]').count()).toBeGreaterThan(70);
});

test('lists every mode with its root', async ({ page }) => {
  await open(page, 'scale');
  for (const text of [
    /Ionian\s+G, fret 3/,
    /Dorian\s+A, fret 5/,
    /Phrygian\s+B, fret 7/,
    /Lydian\s+C, fret 8/,
    /Mixolydian\s+D, fret 10/,
    /Aeolian\s+E, fret 12/,
    /Locrian\s+F♯, fret 14/,
  ])
    await expect(inPanel(page, text)).toBeVisible();
});

test('measures highlights from the mode root, with roots a different shape', async ({ page }) => {
  await pressView(page, 'Whole neck');
  await expect(page.locator('[data-note="G"][data-role="third"]').first()).toBeAttached();
  await expect(page.locator('[data-role="root"] rect').first()).toBeAttached();
  await expect(page.locator('[data-role="third"] rect, [data-role="fifth"] rect')).toHaveCount(0);
  await pressScale(page, /Ionian/);
  await expect(page.locator('[data-note="G"][data-role="root"]').first()).toBeAttached();
  await open(page, 'view');
  for (const name of ['Root', '3rd', '5th']) await expect(inPanel(page, name).locator('svg')).toBeVisible();
});

test('changing labels leaves the notes and highlights alone', async ({ page }) => {
  const drawn = () =>
    page.locator('[data-note]').evaluateAll((notes) =>
      notes.map((n) => JSON.stringify({ ...(n as SVGElement).dataset })).sort(),
    );
  const before = await drawn();
  for (const name of ['Intervals', 'None', 'Notes']) {
    await pressView(page, name);
    expect(await drawn()).toEqual(before);
  }
});

test('shows the whole neck without sideways scrolling on tablets and computers', async ({ page }) => {
  test.skip(page.viewportSize()!.width < 1024);
  await pressView(page, 'Whole neck');
  const region = page.getByRole('region', { name: 'Fretboard' });
  expect(await region.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('spaces notes far enough apart to touch', async ({ page }) => {
  const phone = page.viewportSize()!.width < 600;
  const smallest = phone ? 44 : 24;
  const low = middle(await box(page, at(0, 14)));
  const next = middle(await box(page, at(0, 15)));
  const above = middle(await box(page, at(1, 14)));
  expect(next.x - low.x).toBeGreaterThanOrEqual(smallest);
  expect(low.y - above.y).toBeGreaterThanOrEqual(smallest);
});

test('note text contrasts with its background', async ({ page }) => {
  await choose(page, 'Key', 'G');
  const ratios = await page.evaluate(() => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const luminance = (colour: string) => {
      canvas.fillStyle = colour;
      canvas.fillRect(0, 0, 1, 1);
      const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const fill = (el: Element) => getComputedStyle(el).fill;
    const contrast = (a: string, b: string) => {
      const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
      return (light! + 0.05) / (dark! + 0.05);
    };
    const wood = getComputedStyle(document.querySelector('.scroller')!).backgroundColor;
    return [
      ...[...document.querySelectorAll('[data-note]')].map((n) =>
        contrast(fill(n.firstElementChild!), fill(n.querySelector('text')!)),
      ),
      ...[...document.querySelectorAll('.faded-text')].map((t) =>
        contrast(fill(t), fill(t.previousElementSibling!)),
      ),
      ...[...document.querySelectorAll('.number')].map((t) => contrast(fill(t), wood)),
    ];
  });
  expect(ratios.length).toBeGreaterThan(25);
  expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
});
