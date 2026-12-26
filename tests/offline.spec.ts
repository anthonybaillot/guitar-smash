// Serves the build from a sub-path, as GitHub Pages did before the custom domain, to check that relative
// paths work anywhere. Each test can stop or change the server.
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname } from 'node:path';
import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';
import { pressScale, title } from './helpers';

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

let server: Server;
let url: string;
let edit: (path: string, body: string) => string;

test.beforeEach(async () => {
  test.skip(!test.info().project.name.endsWith('desktop'), 'Not affected by screen size');
  edit = (_, body) => body;
  server = createServer(async (request, response) => {
    const path = new URL(request.url!, 'http://localhost').pathname.replace(/^\/guitar-smash\//, '');
    const file = path === '' ? 'index.html' : path;
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    try {
      const body = await readFile(`dist/${file}`);
      const text = /html|javascript/.test(type);
      response.writeHead(200, { 'Content-Type': type });
      response.end(text ? edit(file, body.toString()) : body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  url = `http://localhost:${(server.address() as AddressInfo).port}/guitar-smash/`;
});

const stop = () =>
  new Promise<void>((resolve) => {
    if (!server?.listening) return resolve();
    server.close(() => resolve());
    server.closeAllConnections();
  });
test.afterEach(stop);

const ready = (page: Page) =>
  page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');

test('opens offline after one visit, keeping the view and fonts', async ({ page }) => {
  await page.goto(url);
  await ready(page);
  await pressScale(page, /Dorian/);
  await stop();
  await page.goto('about:blank');
  await page.goto(url);
  await expect(title(page)).toHaveText('A Dorian');
  await expect(page.locator('[data-note]')).toHaveCount(18);
  expect(await page.evaluate(() => document.fonts.load('800 16px Figtree').then((f) => f.length))).toBe(1);
  await page.goto(`${url}?key=C&mode=Ionian`);
  await expect(title(page)).toHaveText('C Ionian');
});

test('shows a new version on the next visit, then keeps it for offline use', async ({ page }) => {
  await page.goto(url);
  await ready(page);
  const oldCaches = await page.evaluate(() => caches.keys());
  edit = (file, body) =>
    file === 'index.html'
      ? body.replace('<title>fretmode.com', '<title>New version')
      : file === 'sw.js'
        ? body.replace(/VERSION = '\w+'/, "VERSION = 'next'")
        : body;
  await page.reload();
  await expect(page).toHaveTitle('New version');
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(['guitar-smash-next']);
  expect(oldCaches).toHaveLength(1);
  await stop();
  await page.reload();
  await expect(page).toHaveTitle('New version');
});

test('opens the saved copy when the site is failing', async ({ page }) => {
  await page.goto(url);
  await ready(page);
  server.removeAllListeners('request');
  server.on('request', (_, response) => response.writeHead(503).end('Broken'));
  await page.reload();
  await expect(title(page)).toHaveText('E Aeolian');
});

test('can be installed', async ({ page, request, browserName }) => {
  await page.goto(url);
  const manifest = await (await request.get(`${url}manifest.webmanifest`)).json();
  expect(new URL(manifest.start_url, url).href).toBe(url);
  for (const { src } of manifest.icons) expect((await request.get(url + src)).ok()).toBe(true);
  if (browserName !== 'chromium') return; // only Chromium can report on this
  const session = await page.context().newCDPSession(page);
  const { installabilityErrors } = await session.send('Page.getInstallabilityErrors');
  expect(installabilityErrors.filter((e) => e.errorId !== 'in-incognito')).toEqual([]);
});

test('follows its security policy, which blocks injected scripts', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  await page.goto(url);
  await ready(page);
  await pressScale(page, /Locrian/);
  expect(problems).toEqual([]);

  const ran = await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'window.injected = true';
    document.body.append(script);
    return 'injected' in window;
  });
  expect(ran).toBe(false);
  await expect.poll(() => problems.join()).toMatch(/Content.Security.Policy/);
});
