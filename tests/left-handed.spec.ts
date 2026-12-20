import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';
import { inPanel, open, pressScale, pressView, title } from './helpers';

const middle = async (page: Page, selector: string) => {
  const b = (await page.locator(selector).first().boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test('mirrors the neck, keeping the low E at the bottom', async ({ page }) => {
  await page.goto('/');
  await pressScale(page, 'Open');
  await pressView(page, 'Left-handed');
  const open0 = await middle(page, '[data-string="0"][data-fret="0"]');
  const second = await middle(page, '[data-string="0"][data-fret="2"]');
  const nut = await middle(page, '.nut');
  expect(open0.x).toBeGreaterThan(nut.x);
  expect(nut.x).toBeGreaterThan(second.x);
  expect(open0.y).toBeGreaterThan((await middle(page, '[data-string="5"][data-fret="2"]')).y);
  await expect(page.locator('[data-note]')).toHaveCount(18);
});

test('stays on this device, and out of links', async ({ page }) => {
  await page.goto('/');
  await pressView(page, 'Left-handed');
  expect(page.url()).not.toMatch(/left/i);
  await page.goto('/?key=C&mode=Ionian'); // a link from a right-handed player
  await expect(title(page)).toHaveText('C Ionian');
  await open(page, 'view');
  await expect(inPanel(page, 'Left-handed')).toHaveAttribute('aria-pressed', 'true');
});

test('starts at the nut when the whole neck has to scroll', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 600);
  await page.goto('/');
  await pressView(page, 'Whole neck');
  await expect(page.locator('.nut')).toBeInViewport();
  await pressView(page, 'Left-handed');
  await expect(page.locator('.nut')).toBeInViewport();
});
