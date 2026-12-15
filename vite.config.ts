import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build works from GitHub Pages' /guitar-smash/ sub-path.
  base: './',
  plugins: [svelte()],
  test: { include: ['src/**/*.test.ts'] },
});
