import { expect, test } from '@playwright/test';

const heading = { level: 1 } as const;

test('reopens where the learner left off', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Key').selectOption('D');
  await page.getByRole('button', { name: /Lydian/ }).click();
  await page.getByRole('button', { name: 'Intervals' }).click();
  await page.getByRole('button', { name: '3rd' }).click();
  await page.goto('about:blank');
  await page.goto('/');
  await expect(page.getByRole('heading', heading)).toHaveText('G Lydian');
  await expect(page.getByRole('button', { name: 'Intervals' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '3rd' })).toHaveAttribute('aria-pressed', 'false');
});

test('opens the same view from a copied link', async ({ page, browser, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByLabel('Key').selectOption('F#');
  await page.getByRole('button', { name: /Phrygian/ }).click();
  await page.getByRole('button', { name: 'Position only' }).click();
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByText('Link copied')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const other = await browser.newPage();
  await other.goto(link);
  await expect(other.getByRole('heading', heading)).toHaveText('A♯ Phrygian');
  await expect(other.getByRole('button', { name: 'Position only' })).toHaveAttribute('aria-pressed', 'true');
  await other.close();
});

test('looking at a link does not replace the saved view', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Dorian/ }).click();
  await page.goto('/?key=C&mode=Ionian');
  await expect(page.getByRole('heading', heading)).toHaveText('C Ionian');
  await page.goto('/');
  await expect(page.getByRole('heading', heading)).toHaveText('A Dorian');
});

test('opens normally from a damaged link', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/?key=<b>&mode=%E0%A4%A&start=-5&highlight=,,');
  await expect(page.getByRole('heading', heading)).toHaveText('E Aeolian');
  expect(errors).toEqual([]);
});

test('works when storage and the clipboard are blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Ionian/ }).click();
  await expect(page.getByRole('heading', heading)).toHaveText('G Ionian');
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByLabel('Copy this link')).toHaveValue(/mode=Ionian/);
});
