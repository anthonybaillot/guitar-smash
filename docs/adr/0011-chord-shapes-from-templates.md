# ADR-0011: Chord shapes from standard templates

- **Status:** Accepted
- **Date:** 2026-12-16

## Context
US-10 needs at least one playable shape for every chord in every key, as a triad or a 7th chord. Shapes should be ones a learner will meet elsewhere.

## Decision
- Store a short list of standard shapes for each type of chord, with the root on the low E, A or D string. Move them along the neck to reach each chord.
- Use the open G and C shapes only at the nut, as they are hard to play elsewhere.
- Work out which chords are in a key by taking every other note of the scale, so that spelling always matches the key.
- Show the shape nearest the current position unless the learner picks another.

## Alternatives considered
- **Calculate every possible fingering:** finds more shapes, but many are awkward or unfamiliar.
- **A chord library:** thousands of shapes to download and choose between, for seven chord types.

## Consequences
- Tests confirm that every shape in every key has the right notes, the root lowest and a reach of no more than four frets.
- Open C7 leaves out its 5th, as is usual.
- The shapes only suit standard tuning. US-20 (other tunings) will need another approach for chords.
