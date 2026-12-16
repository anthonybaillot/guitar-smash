# ADR-0012: Compact arpeggio fingering by default

- **Status:** Accepted
- **Date:** 2026-12-16

## Context
Arpeggios were picked out of the three-notes-per-string scale position (ADR-0006), which drifts up the neck. In the release 2 review, the learner shared the four Em7 shapes they were taught. These play the same notes but keep the hand in one place.

## Decision
- Offer both fingerings, with compact as the default.
- Store one compact layout for each starting note (root, 3rd, 5th and 7th), saying which chord notes go on each string. Work out the frets for each chord from those.
- Leave out the 7ths for three-note chords, which gives three shapes instead of four.
- With compact fingering, the arrows step only between positions that start on a chord note. Elsewhere, show the nearest shape and say which fret it starts on.

## Alternatives considered
- **Replace the original fingering:** simpler, but it loses the link between a scale position and its arpeggio.
- **Always choose the smallest hand stretch:** gives a different shape at fret 7 from the one the learner was taught.

## Consequences
- Tests check the four diagrams, and that every shape in every key has each chord note in order, covers at least two octaves and spans no more than five frets.
- The layouts only suit standard tuning, like the chord shapes in ADR-0011.
- Links gain a `fingering` setting.
