// The temporary page for comparing guitar sounds (R3-01). Tests can't hear, so they check that
// sound starts, the recordings download and decode, and nothing goes wrong along the way.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const desktopOnly = () =>
  test.skip(!test.info().project.name.endsWith('desktop'), 'Not affected by screen size');

async function open(page: Page) {
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto('/sound-trial.html');
  return problems;
}

const status = (page: Page) => page.getByRole('status');
const details = async (page: Page) => {
  await page.getByText('Technical details').click();
  return page.locator('pre');
};

test('plays the recorded guitar once its notes have downloaded', async ({ page, browserName }) => {
  desktopOnly();
  const problems = await open(page);
  await page.getByRole('button', { name: 'E minor scale, fret 12' }).click();
  await expect(status(page)).toHaveText('Playing: E minor scale, fret 12, recorded guitar.', {
    timeout: 15_000,
  });
  await expect(await details(page)).toContainText('Recordings: 10 of 10');
  if (browserName === 'firefox') {
    // Firefox only starts sound with a speaker or headphones, and test machines have neither.
    await expect(page.getByRole('alert')).toContainText("Your browser hasn't started sound");
  } else {
    await expect(page.locator('pre')).toContainText('State: running');
    await page.waitForTimeout(2000); // past the page's check that sound has started
    await expect(page.getByRole('alert')).toBeHidden();
  }
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(status(page)).toHaveText('Stopped.');
  expect(problems).toEqual([]);
});

test('plays the generated guitar without downloading anything', async ({ page }) => {
  desktopOnly();
  const downloads: string[] = [];
  page.on('request', (request) => request.url().endsWith('.wav') && downloads.push(request.url()));
  const problems = await open(page);
  await page.getByRole('button', { name: 'Generated' }).click();
  await page.getByRole('button', { name: 'Drive' }).click();
  await page.getByRole('button', { name: 'Power chords' }).click();
  await expect(status(page)).toHaveText('Playing: Power chords, generated guitar.');
  await expect(page.getByRole('button', { name: 'Power chords' })).toHaveAttribute('aria-pressed', 'true');
  expect(downloads).toEqual([]);
  expect(problems).toEqual([]);
});

test('plays both guitars in turn, then finishes', async ({ page }) => {
  desktopOnly();
  const problems = await open(page);
  await page.getByRole('button', { name: 'Both in turn' }).click();
  await page.getByRole('button', { name: 'Low and high E' }).click();
  await expect(status(page)).toHaveText('Playing: Low and high E, recorded guitar.', { timeout: 15_000 });
  await expect(status(page)).toHaveText('Playing: Low and high E, generated guitar.', { timeout: 10_000 });
  await expect(status(page)).toHaveText('Finished.', { timeout: 10_000 });
  expect(problems).toEqual([]);
});

test('says so if the recorded notes cannot download', async ({ page }) => {
  desktopOnly();
  await page.route('**/sounds/*.wav', (route) => route.abort());
  await open(page);
  await page.getByRole('button', { name: 'E minor chord' }).click();
  await expect(page.getByRole('alert')).toContainText("Couldn't download the recorded notes");
  // Generated notes still work.
  await page.getByRole('button', { name: 'Generated' }).click();
  await page.getByRole('button', { name: 'E minor chord' }).click();
  await expect(status(page)).toHaveText('Playing: E minor chord, generated guitar.');
});

test('fits the screen and passes accessibility checks', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Generated' }).click();
  await page.getByRole('button', { name: 'Low and high E' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});
