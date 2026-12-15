# ADR-0003: TypeScript, Svelte and Vite

- **Status:** Accepted
- **Date:** 2026-12-15

## Context
Key, mode, overlays, playback and live audio all affect the same fretboard, so the interface has a lot of shared, changing state. It must run as plain JavaScript in the browser.

## Decision
Use TypeScript, with Svelte for the interface and Vite for development and builds. Keep music and audio logic in plain TypeScript modules that do not depend on Svelte.

## Alternatives considered
- **Plain JavaScript:** no build step, but state updates and refactoring get harder as features grow.
- **React:** larger ecosystem, but a heavier runtime and no feature we need.

## Consequences
- The build produces static files, as ADR-0002 requires.
- Core logic can be tested without a browser and would survive a change of framework.
- Contributors need to know some Svelte.
