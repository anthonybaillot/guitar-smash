import type { Page } from '@playwright/test';

/** The name of the mode or scale on the control bar. */
export const title = (page: Page) => page.locator('h1 .name');

const TOGGLES = { view: 'View', chords: /^Chords/, listen: /^Listen/ } as const;

export async function open(page: Page, panel: 'scale' | 'chords' | 'view' | 'listen') {
  const toggle =
    panel === 'scale' ? page.locator('h1 button') : page.getByRole('button', { name: TOGGLES[panel], exact: panel === 'view' });
  if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
}

export const inPanel = (page: Page, name: string | RegExp) =>
  page.locator('#panel').getByRole('button', { name });

/** Opens the key and mode panel if needed, then presses one of its buttons. */
export async function pressScale(page: Page, name: string | RegExp) {
  await open(page, 'scale');
  await inPanel(page, name).click();
}

/** Opens the view panel if needed, then presses one of its buttons. */
export async function pressView(page: Page, name: string | RegExp) {
  await open(page, 'view');
  await inPanel(page, name).click();
}

/** Opens the chords panel if needed, then presses one of its buttons, matching the whole name. */
export async function pressChords(page: Page, name: string | RegExp) {
  await open(page, 'chords');
  await page.locator('#panel').getByRole('button', { name, exact: true }).click();
}

export async function choose(page: Page, menu: 'Key' | 'Scale', value: string) {
  await open(page, 'scale');
  await page.getByRole('combobox', { name: new RegExp(`^${menu}`) }).selectOption(value);
}
