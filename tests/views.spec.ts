import { expect, returning, test } from './fixtures';
import { choose, inPanel, open, pressScale, pressView, title } from './helpers';

test('reopens where the learner left off', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'Key', 'D');
  await pressScale(page, /Lydian/);
  await pressView(page, 'Intervals');
  await pressView(page, '3rd');
  await page.goto('about:blank');
  await page.goto('/');
  await expect(title(page)).toHaveText('G Lydian');
  await open(page, 'view');
  await expect(inPanel(page, 'Intervals')).toHaveAttribute('aria-pressed', 'true');
  await open(page, 'view');
  await expect(inPanel(page, '3rd')).toHaveAttribute('aria-pressed', 'false');
});

test('opens the same view from a copied link', async ({ page, browser, context, browserName }) => {
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  } else {
    // Other browsers do not let tests read the clipboard, so keep a copy of what is written.
    await page.addInitScript(() => {
      let copied = '';
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text: string) => void (copied = text),
          readText: async () => copied,
        },
      });
    });
  }
  await page.goto('/');
  await choose(page, 'Key', 'F#');
  await pressScale(page, /Phrygian/);
  await pressView(page, 'Position only');
  await pressView(page, 'Copy link');
  await expect(page.getByText('Link copied')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const otherContext = await browser.newContext();
  await returning(otherContext);
  const other = await otherContext.newPage();
  await other.goto(link);
  await expect(title(other)).toHaveText('A♯ Phrygian');
  await open(other, 'view');
  await expect(inPanel(other, 'Position only')).toHaveAttribute('aria-pressed', 'true');
  await otherContext.close();
});

test('looking at a link does not replace the saved view', async ({ page }) => {
  await page.goto('/');
  await pressScale(page, /Dorian/);
  await page.goto('/?key=C&mode=Ionian');
  await expect(title(page)).toHaveText('C Ionian');
  await page.goto('/');
  await expect(title(page)).toHaveText('A Dorian');
});

test('opens normally from a damaged link', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/?key=<b>&mode=%E0%A4%A&start=-5&highlight=,,');
  await expect(title(page)).toHaveText('E Aeolian');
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
  // Nothing can be remembered, so the welcome appears on every visit.
  await page.getByRole('button', { name: 'Just explore' }).click();
  await pressScale(page, /Ionian/);
  await expect(title(page)).toHaveText('G Ionian');
  await pressView(page, 'Copy link');
  await expect(page.getByLabel('Copy this link')).toHaveValue(/mode=Ionian/);
});
