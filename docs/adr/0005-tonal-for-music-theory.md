# ADR-0005: Tonal.js for music theory

- **Status:** Accepted
- **Date:** 2026-12-15

## Context
We need correct scales, modes, chords, intervals and note spelling. G major must show F#, not Gb, and some keys need names such as E#.

## Decision
Use Tonal.js for general theory. Write our own module for anything specific to the guitar: tuning, fret locations, positions, chord shapes and arpeggio paths. Only that module calls Tonal.

## Alternatives considered
- **Write it all ourselves:** no dependency, but spelling rules are easy to get subtly wrong.
- **Hard-coded tables:** simple at first, but does not extend to other tunings.

## Consequences
- We avoid re-solving known theory problems.
- Tonal can be replaced by changing one module.
- Our tests will check known examples, such as those in the user stories.
