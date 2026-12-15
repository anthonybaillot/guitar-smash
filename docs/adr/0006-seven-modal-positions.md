# ADR-0006: Seven modal positions, three notes per string

- **Status:** Accepted
- **Date:** 2026-12-15

## Context
The learner studies a key as seven positions, each starting from a mode's root on the low E string. In G major / E minor, Ionian starts at fret 3 and Aeolian at fret 12. They usually play three notes on each string.

## Decision
- Treat the key as a set of notes, and the mode as the choice of root within it.
- Give seven-note scales seven positions, named after their modes and starting on the low E string.
- Generate each position with three notes per string. For example, in G major / E minor:

| String | Ionian frets | Aeolian frets |
|---|---|---|
| Low E | 3, 5, 7 | 12, 14, 15 |
| A | 3, 5, 7 | 12, 14, 15 |
| D | 4, 5, 7 | 12, 14, 16 |
| G | 4, 5, 7 | 12, 14, 16 |
| B | 5, 7, 8 | 13, 15, 17 |
| High E | 5, 7, 8 | 14, 15, 17 |

- Give pentatonic scales five positions with two notes per string. Blues positions add the extra note to these.
- Keep position generation replaceable, so other systems can be added.

## Alternatives considered
- **Five CAGED positions:** widely taught and closely tied to chord shapes, but does not match how the learner is studying.
- **Seven positions with minimal hand movement:** same starting notes, but some strings have two notes. It does not match how the learner usually plays.

## Consequences
- The app matches the learner's material, and positions can be calculated rather than stored.
- Positions span up to seven frets, which sets the minimum width of the phone view.
- A position is a place to play, while a mode is also a sound that depends on the underlying harmony. The interface should not imply that changing position alone changes the sound.
