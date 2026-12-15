# ADR-0004: Draw the fretboard with SVG

- **Status:** Accepted
- **Date:** 2026-12-15

## Context
The fretboard must be sharp at any size, respond to taps, support several overlays and be accessible. It has 138 note positions (six strings, 22 frets plus open).

## Decision
Render the fretboard as SVG, using Svelte components. Separate the calculation of which notes to show from how they are drawn.

## Alternatives considered
- **Canvas:** faster for thousands of moving items, but we would have to build hit-testing, accessibility and scaling ourselves.
- **HTML and CSS grid:** workable, but awkward for strings, paths between notes and varied shapes.

## Consequences
- Notes can be styled with CSS and handle taps and keyboard focus directly.
- The same note data can drive horizontal, vertical and left-handed layouts.
- Live highlighting should update only the notes that change.
