// Tests start as a returning visitor, so first-use help stays out of the way.
// Set freshVisitor to see the app as someone opening it for the first time.
import { test as base, type BrowserContext } from '@playwright/test';
import { TIPS } from '../src/lib/help';

const SEEN = JSON.stringify({ welcomed: true, tips: Object.keys(TIPS) });

export async function returning(context: BrowserContext) {
  await context.addInitScript((seen) => {
    try {
      if (localStorage.getItem('guitar-smash:help') === null)
        localStorage.setItem('guitar-smash:help', seen);
    } catch {
      // about:blank has no storage
    }
  }, SEEN);
}

export const test = base.extend<{ freshVisitor: boolean }>({
  freshVisitor: [false, { option: true }],
  context: async ({ context, freshVisitor }, use) => {
    if (!freshVisitor) await returning(context);
    await use(context);
  },
});
export { expect } from '@playwright/test';
