import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// Set in the page because GitHub Pages cannot send custom headers (ADR-0009).
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

// Only for builds: the development server relies on inline styles and a web socket.
const securityPolicy: Plugin = {
  name: 'security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
      injectTo: 'head-prepend',
    },
  ],
};

/** Lists the built files in the service worker, so it can save them for offline use. */
function offline(): Plugin {
  let outDir = '';
  return {
    name: 'offline',
    apply: 'build',
    configResolved: (config) => {
      outDir = join(config.root, config.build.outDir);
    },
    closeBundle: () => {
      // Every browser with service workers supports .woff2, so skip the .woff copies.
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.endsWith('.woff'))
        // The recording page is temporary and not part of the app (R3-03).
        .filter((f) => !/listen-trial/.test(f.name))
        .map((f) => join(f.parentPath, f.name).slice(outDir.length + 1))
        .sort();
      const source = readFileSync('src/service-worker.js', 'utf8');
      const hash = createHash('sha256').update(source);
      for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)));
      writeFileSync(
        join(outDir, 'sw.js'),
        source
          .replace('__VERSION__', hash.digest('hex').slice(0, 12))
          .replace("['__FILES__']", JSON.stringify(files.map((file) => `./${file}`))),
      );
    },
  };
}

export default defineConfig({
  // Relative paths, so the build works at fretmode.com and from any sub-path.
  base: './',
  plugins: [svelte(), securityPolicy, offline()],
  // Inlined data: URIs would be blocked by the security policy.
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: { input: { index: 'index.html', 'listen-trial': 'listen-trial.html' } },
  },
  // Sound tests work through seconds of audio, which takes a while on slower machines.
  test: { include: ['src/**/*.test.ts'], testTimeout: 30_000 },
});
