// Acceptance criteria for US-22.
import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { TOUR } from '../src/lib/help';
import { expect, test } from './fixtures';
import { inPanel, open, pressChords, pressScale } from './helpers';

test.use({ freshVisitor: true });

const welcome = (page: Page) => page.getByRole('dialog', { name: 'Welcome to Guitar Smash' });
const tourStep = (page: Page) => page.locator('dialog.tour');
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();

async function explore(page: Page) {
  await page.goto('/');
  await press(page, 'Just explore');
  await expect(welcome(page)).toHaveCount(0);
}

const inside = async (outer: Locator, inner: Locator) => {
  const o = (await outer.boundingBox())!;
  const i = (await inner.boundingBox())!;
  return o.x <= i.x + 1 && o.y <= i.y + 1 && o.x + o.width >= i.x + i.width - 1 && o.y + o.height >= i.y + i.height - 1;
};

test('welcomes a first-time visitor, once', async ({ page }) => {
  await page.goto('/?key=C&mode=Ionian'); // even when opening a link
  await expect(welcome(page)).toBeVisible();
  await expect(welcome(page)).toBeInViewport();
  await press(page, 'Just explore');
  await expect(welcome(page)).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[data-note]')).toHaveCount(18);
  await expect(welcome(page)).toHaveCount(0);
});

test('Escape also closes the welcome for good', async ({ page }) => {
  await page.goto('/');
  await expect(welcome(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(welcome(page)).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[data-note]')).toHaveCount(18);
  await expect(welcome(page)).toHaveCount(0);
});

test('the tour points at each control in turn', async ({ page }) => {
  await page.goto('/');
  await press(page, 'Show me around');
  await expect(welcome(page)).toHaveCount(0);
  const targets = [
    page.locator('.slot svg').first(),
    page.locator('.bar .step').first(),
    page.locator('h1 button'),
    page.getByRole('button', { name: 'Chords', exact: true }),
    page.getByRole('button', { name: 'View', exact: true }),
    page.getByRole('button', { name: 'Help', exact: true }),
  ];
  for (const [i, step] of TOUR.entries()) {
    await expect(tourStep(page).getByRole('heading')).toHaveText(step.title);
    await expect(tourStep(page).getByText(`${i + 1} of ${TOUR.length}`)).toBeVisible();
    await expect(page.locator('.bubble')).toBeInViewport({ ratio: 0.99 });
    await expect.poll(() => inside(page.locator('.spot'), targets[i]!)).toBe(true);
    if (i === 1) {
      await press(page, 'Back');
      await expect(tourStep(page).getByRole('heading')).toHaveText(TOUR[0]!.title);
      await press(page, 'Next');
    }
    await press(page, i === TOUR.length - 1 ? 'Done' : 'Next');
  }
  await expect(tourStep(page)).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[data-note]')).toHaveCount(18);
  await expect(welcome(page)).toHaveCount(0);
});

test('the tour can be skipped or closed with Escape', async ({ page }) => {
  await page.goto('/');
  await press(page, 'Show me around');
  await press(page, 'Skip tour');
  await expect(tourStep(page)).toHaveCount(0);
  await press(page, 'Help');
  await press(page, 'Take the tour again');
  await press(page, 'Next');
  await page.keyboard.press('Escape');
  await expect(tourStep(page)).toHaveCount(0);
});

test('help explains the shapes and words, and replays the tour', async ({ page }) => {
  await explore(page);
  await press(page, 'Help');
  const sheet = page.getByRole('dialog', { name: 'Help' });
  await expect(sheet.getByText('Root: the note the scale or chord is named after')).toBeVisible();
  for (const word of ['Mode', 'Position', 'Interval', 'Arpeggio']) await expect(sheet.getByText(word, { exact: true })).toBeVisible();
  await press(page, 'Close help');
  await expect(sheet).toHaveCount(0);
  await press(page, 'Help');
  await press(page, 'Take the tour again');
  await expect(sheet).toHaveCount(0);
  await expect(tourStep(page).getByRole('heading')).toHaveText(TOUR[0]!.title);
});

test('every group of controls in every panel has a note', async ({ page }) => {
  await explore(page);
  const check = async (panel: 'scale' | 'chords' | 'view') => {
    await open(page, panel);
    await inPanel(page, 'About these').click();
    const groups = page.locator('#panel fieldset, #panel .group');
    expect(await groups.count()).toBeGreaterThan(1);
    for (const group of await groups.all()) await expect(group.locator('.note')).toBeVisible();
    await open(page, panel); // closes it
  };
  await check('scale');
  await check('chords');
  await check('view');
  await pressChords(page, 'Em');
  await pressChords(page, 'Chord shape');
  await page.keyboard.press('Escape');
  await check('chords');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', { name: /^Scale/ }).waitFor({ state: 'detached' });
  await open(page, 'scale');
  await page.getByRole('combobox', { name: /^Scale/ }).selectOption('minor blues');
  await page.keyboard.press('Escape');
  await check('scale');
  await open(page, 'view');
  await expect(page.locator('#panel .note')).toHaveCount(0); // hidden again next time
});

test('tips appear until dismissed or no longer needed', async ({ page }) => {
  await explore(page);
  const tip = page.locator('.tip');
  await pressChords(page, 'Em');
  await expect(tip).toContainText('Choose Chord shape to see Em as a chord to strum.');
  await pressChords(page, 'Chord shape');
  await expect(tip).toContainText('× marks a string not to play.');
  await press(page, 'Got it');
  await expect(tip).toHaveCount(0);
  await pressChords(page, 'Arpeggio');
  await expect(tip).toHaveCount(0);
  await page.reload();
  await expect(page.locator('[data-note]').first()).toBeAttached();
  await expect(tip).toHaveCount(0);
});

test('on a phone held sideways, help is in the View panel', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 331 });
  await page.goto('/');
  await expect(welcome(page)).toBeInViewport({ ratio: 0.99 });
  await press(page, 'Show me around');
  for (let i = 0; i < TOUR.length - 1; i++) {
    await expect(page.locator('.bubble')).toBeInViewport({ ratio: 0.99 });
    await press(page, 'Next');
  }
  await expect(tourStep(page)).toContainText('Help is at the top of View');
  await press(page, 'Done');
  await expect(page.getByRole('button', { name: 'Help', exact: true })).toHaveCount(0);
  await open(page, 'view');
  await inPanel(page, 'Tour and help').click();
  await expect(page.getByRole('dialog', { name: 'Help' })).toBeVisible();
});

test('help has no detectable accessibility problems', async ({ page }) => {
  const check = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
  };
  await page.goto('/');
  await expect(welcome(page)).toBeVisible();
  await check();
  await press(page, 'Show me around');
  await expect(tourStep(page)).toBeVisible();
  await check();
  await press(page, 'Skip tour');
  await press(page, 'Help');
  await check();
  await press(page, 'Close help');
  await pressScale(page, /Dorian/);
  await inPanel(page, 'About these').click();
  await pressChords(page, 'Em');
  await check();
});
