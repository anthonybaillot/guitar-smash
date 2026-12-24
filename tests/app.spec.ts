import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';
import { choose, inPanel, open, pressScale, pressView, title } from './helpers';

const MODE_NAMES = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'];

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-note]')).toHaveCount(18);
});

const board = (page: Page) => page.getByRole('region', { name: 'Fretboard' });
const pageScrollsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > innerWidth);

/** Controls whose text does not fit. A menu hides this, so compare with a copy of its widest text. */
const cutOff = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.createElement('canvas').getContext('2d')!;
    return [...document.querySelectorAll<HTMLElement>('button, select')]
      .filter((el) => {
        if (el instanceof HTMLSelectElement) {
          const style = getComputedStyle(el);
          canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          const widest = Math.max(...[...el.options].map((o) => canvas.measureText(o.text).width));
          const arrow = 24;
          return widest + arrow + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) > el.clientWidth;
        }
        return el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight;
      })
      .map((el) => el.textContent?.trim().slice(0, 40));
  });

test('opens on E Aeolian at fret 12 with the panels closed', async ({ page }) => {
  await expect(title(page)).toHaveText('E Aeolian');
  await expect(page.locator('#panel')).toBeHidden();
  await expect(page.locator('[data-string="0"][data-fret="12"]')).toHaveAttribute('data-role', 'root');
  await expect(
    page.getByText('Low E string: fret 12 E (root), fret 14 F♯, fret 15 G (3rd)'),
  ).toBeAttached();
});

test('steps through the modes from the control bar', async ({ page }) => {
  await page.getByRole('button', { name: 'Next position' }).click();
  await expect(title(page)).toHaveText('F♯ Locrian');
  await page.getByRole('button', { name: 'Next position' }).click();
  await expect(title(page)).toHaveText('G Ionian');
  await page.getByRole('button', { name: 'Previous position' }).click();
  await expect(title(page)).toHaveText('F♯ Locrian');
  await pressScale(page, /as root/);
  await page.getByRole('button', { name: 'Next mode' }).click();
  await expect(title(page)).toHaveText('F♯ Ionian');
});

test('opens one panel at a time, and closes it with Escape', async ({ page }) => {
  await open(page, 'scale');
  await expect(inPanel(page, /Dorian/)).toBeVisible();
  await open(page, 'view');
  await expect(inPanel(page, /Dorian/)).toHaveCount(0);
  await expect(inPanel(page, 'Intervals')).toBeVisible();
  await inPanel(page, 'Intervals').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#panel')).toBeHidden();
  await expect(page.getByRole('button', { name: 'View' })).toBeFocused();
});

test('changes mode, place on the neck and key', async ({ page }) => {
  await pressScale(page, /Ionian/);
  await expect(title(page)).toHaveText('G Ionian');
  await expect(page.locator('[data-string="0"][data-fret="3"]')).toHaveAttribute('data-note', 'G');
  await pressScale(page, /Aeolian/);
  await pressScale(page, 'Open');
  await expect(page.locator('[data-string="0"][data-fret="0"]')).toHaveAttribute('data-role', 'root');
  await choose(page, 'Key', 'Bb');
  await expect(title(page)).toHaveText('G Aeolian');
});

test('keeps the root and shows what changed', async ({ page }) => {
  await pressScale(page, 'Keep E as root');
  await pressScale(page, /Dorian/);
  await expect(title(page)).toHaveText('E Dorian');
  await expect(page.getByText('Compared with E Aeolian: C became C♯.')).toBeVisible();
  await expect(page.locator('[data-note="C#"] .changed').first()).toBeVisible();
  await expect(page.locator('[data-note="D"] .changed')).toHaveCount(0);
});

test('toggles highlights and labels', async ({ page }) => {
  const root = page.locator('[data-string="0"][data-fret="12"]');
  await pressView(page, 'Intervals');
  await expect(root).toHaveText('1');
  await expect(page.locator('[data-string="0"][data-fret="15"]')).toHaveText('♭3');
  await pressView(page, 'None');
  await expect(root).toHaveText('');
  await pressView(page, 'Root');
  await expect(page.locator('[data-role="root"]')).toHaveCount(0);
  await expect(page.locator('[data-note]')).toHaveCount(18);
});

test('shows pentatonic scales across the neck', async ({ page }) => {
  await pressView(page, 'Whole neck');
  await choose(page, 'Scale', 'minor pentatonic');
  await expect(title(page)).toHaveText('E minor pentatonic');
  await expect(page.locator('[data-note="C"], [data-note="F#"]')).toHaveCount(0);
  await expect(page.locator('[data-note="E"]').first()).toBeAttached();
});

test('shows the whole position in every mode', async ({ page }) => {
  for (const name of MODE_NAMES) {
    await pressScale(page, new RegExp(name));
    expect(await board(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(page.locator('[data-note]')).toHaveCount(18);
  }
});

test('keeps the selection when rotated', async ({ page }) => {
  await pressScale(page, /Lydian/);
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: height, height: width });
  await expect(title(page)).toHaveText('C Lydian');
  await expect(page.locator('[data-note]')).toHaveCount(18);
  expect(await pageScrollsSideways(page)).toBe(false);
});

// Space left by Safari's toolbars on iPhones of several sizes, then a tablet and a small laptop.
for (const [width, height] of [
  [320, 568],
  [360, 640],
  [393, 660],
  [430, 740],
  [568, 320],
  [667, 331],
  [750, 345],
  [844, 340],
  [768, 1024],
  [1280, 720],
] as const)
  test(`keeps the board in view, with no text cut off, at ${width}x${height}`, async ({ page }, info) => {
    test.skip(!info.project.name.endsWith('phone'), 'Sets its own screen sizes');
    await page.setViewportSize({ width, height });
    await choose(page, 'Key', 'F#');
    await pressScale(page, /Mixolydian/);
    await pressScale(page, /as root/);
    await pressScale(page, /Phrygian/); // gives a long message about what changed
    const check = async (panel: 'scale' | 'chords' | 'view' | 'listen' | null, notes: number) => {
      if (panel) await open(page, panel);
      else await page.keyboard.press('Escape');
      await expect(board(page)).toBeInViewport({ ratio: 0.99 });
      await expect(page.locator('[data-note]')).toHaveCount(notes);
      expect(await board(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      for (const button of await page.locator('.bar button').all())
        await expect(button).toBeInViewport({ ratio: 0.99 });
      expect(await cutOff(page)).toEqual([]);
      expect(await pageScrollsSideways(page)).toBe(false);
      const panelBox = panel && (await page.locator('#panel').boundingBox());
      const boardBox = (await board(page).boundingBox())!;
      if (panelBox)
        expect(
          panelBox.y >= boardBox.y + boardBox.height || panelBox.x >= boardBox.x + boardBox.width,
        ).toBe(true);
    };
    for (const panel of ['scale', 'chords', 'view', 'listen', null] as const) await check(panel, 18);
    // The fullest case: two positions, a long chord name and two messages.
    await pressView(page, 'Next position too');
    await check('view', 18);
    await open(page, 'chords');
    await inPanel(page, 'Four (7ths)').click();
    await inPanel(page, /m7♭5/).click();
    const tones = await page.locator('[data-note]').count();
    for (const panel of ['chords', null] as const) await check(panel, tones);
    await open(page, 'chords');
    await inPanel(page, 'Chord shape').click();
    await check('chords', await page.locator('[data-note]').count());
  });

test('works with a keyboard', async ({ page }) => {
  await page.locator('h1 button').focus();
  await page.keyboard.press('Enter');
  await inPanel(page, /Dorian/).focus();
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('A Dorian');
  await expect(inPanel(page, /Dorian/)).toBeFocused();
});
