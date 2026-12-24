// Acceptance criteria for US-15 and US-16 that need no real sound.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { inPanel, open, pressView } from './helpers';

const start = async (page: import('@playwright/test').Page) => {
  await open(page, 'listen');
  await inPanel(page, 'Start listening').click();
};

test('explains what happens to the sound before the browser asks', async ({ page }) => {
  let asked = false;
  await page.exposeFunction('asked', () => (asked = true));
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => {
      (window as unknown as { asked: () => void }).asked();
      return new Promise(() => {});
    };
  });
  await page.goto('/');
  await expect(page.locator('[data-note]')).toHaveCount(18);
  await open(page, 'listen');
  await expect(page.locator('#panel')).toContainText('never recorded or sent anywhere');
  expect(asked).toBe(false); // only when asked
  await inPanel(page, 'Start listening').click();
  await expect.poll(() => asked).toBe(true);
  await expect(page.locator('#panel')).toContainText('Starting');
});

test('says what to do when the microphone is blocked, and everything else still works', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'));
  });
  await page.goto('/');
  await start(page);
  await expect(page.getByRole('alert')).toContainText('blocked the microphone');
  await expect(inPanel(page, 'Start listening')).toBeVisible();
  await expect(page.locator('.listening')).toHaveCount(0);
  await pressView(page, 'Intervals');
  await expect(page.locator('[data-note="E"] text').first()).toHaveText('1');
});

test('says when there is no microphone', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('none', 'NotFoundError'));
  });
  await page.goto('/');
  await start(page);
  await expect(page.getByRole('alert')).toContainText('No microphone was found');
});

test('says when the browser cannot listen at all', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }));
  await page.goto('/');
  await start(page);
  await expect(page.getByRole('alert')).toContainText('This browser cannot listen');
});

test('says when the microphone gives only silence, and can be stopped', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.resolve(new AudioContext().createMediaStreamDestination().stream);
  });
  await page.goto('/');
  await start(page);
  await expect(page.locator('.listening')).toContainText('Listening');
  await expect(page.getByRole('button', { name: 'Listen: microphone on' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('no sound is reaching the app', { timeout: 5000 });
  await page.getByRole('button', { name: 'Stop listening' }).first().click();
  await expect(page.locator('.listening')).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Listen', exact: true })).toBeVisible();
});

test('the Listen panel has help, and no detectable accessibility problems', async ({ page }) => {
  await page.goto('/');
  await open(page, 'listen');
  await inPanel(page, 'About these').click();
  for (const group of await page.locator('#panel .group').all()) await expect(group.locator('.note')).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
});
