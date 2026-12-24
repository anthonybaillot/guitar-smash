import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { open } from './helpers';

const PANELS = ['scale', 'chords', 'view', 'listen'] as const;

for (const colorScheme of ['light', 'dark'] as const)
  test(`has no detectable WCAG 2.2 AA problems in ${colorScheme} mode`, async ({ page }) => {
    test.setTimeout(90_000); // every panel in five views
    await page.emulateMedia({ colorScheme });
    for (const query of ['', '?keep=root&labels=intervals', '?chord=7&type=7th&show=both', '?chord=6&play=shape', '?show=whole']) {
      await page.goto(`/${query}`);
      await expect(page.locator('[data-note]').first()).toBeAttached();
      // The Listen panel is the same in every view.
      for (const panel of [null, ...PANELS.filter((p) => p !== 'listen' || !query)]) {
        if (panel) await open(page, panel);
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
      }
    }
  });

for (const panel of PANELS)
  test(`every control can be reached with Tab and shows focus, with ${panel} open`, async ({ page }) => {
    await page.goto('/');
    await open(page, panel);
    const total = await page.locator('select, button:enabled').count();
    const reached = new Set<number>();
    for (let i = 0; i < total + 4; i++) {
      await page.keyboard.press('Tab');
      const focus = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement;
        return {
          index: [...document.querySelectorAll('select, button')].indexOf(active),
          outline: active === document.body ? 'n/a' : getComputedStyle(active).outlineStyle,
        };
      });
      expect(focus.outline).not.toBe('none');
      reached.add(focus.index);
    }
    reached.delete(-1);
    expect(reached.size).toBe(total);
  });

test('controls are big enough to touch', async ({ page }) => {
  await page.goto('/');
  for (const panel of PANELS) {
    await open(page, panel);
    for (const control of await page.locator('select, button').all()) {
      const box = (await control.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(43.9);
      expect(box.width).toBeGreaterThanOrEqual(43.9);
    }
  }
});

test('reflows at 320 pixels, as when zoomed to 400%', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await expect(page.locator('[data-note]')).toHaveCount(18);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
