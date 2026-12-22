# Architectural decision records

Each significant technical decision has its own numbered file.

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted |
| [0002](0002-static-client-only-app.md) | Static, client-only app | Accepted |
| [0003](0003-typescript-svelte-vite.md) | TypeScript, Svelte and Vite | Accepted |
| [0004](0004-svg-fretboard.md) | Draw the fretboard with SVG | Accepted |
| [0005](0005-tonal-for-music-theory.md) | Tonal.js for music theory | Accepted |
| [0006](0006-seven-modal-positions.md) | Seven modal positions, three notes per string | Accepted |
| [0007](0007-state-in-url-and-local-storage.md) | Keep state in the URL and localStorage | Accepted |
| [0008](0008-on-device-microphone-analysis.md) | Analyse microphone audio on the device | Accepted |
| [0009](0009-host-on-github-pages.md) | Host on GitHub Pages | Accepted |
| [0010](0010-small-custom-service-worker.md) | Small custom service worker for offline use | Accepted |
| [0011](0011-chord-shapes-from-templates.md) | Chord shapes from standard templates | Accepted |
| [0012](0012-compact-arpeggios.md) | Compact arpeggio fingering by default | Accepted |
| [0013](0013-help-that-stays-out-of-the-way.md) | Help that stays out of the way | Accepted |
| [0014](0014-mit-licence.md) | MIT licence | Accepted |
| [0015](0015-guitar-sound.md) | How guitar sounds are made | Proposed |

## Adding a record

1. Copy the template below to `NNNN-short-title.md`, using the next number.
2. Add it to the table above.
3. Once accepted, do not rewrite the decision. Write a new ADR and mark the old one "Superseded by ADR-NNNN".

Statuses: Proposed, Accepted, Rejected, Superseded.

```markdown
# ADR-NNNN: Title

- **Status:** Proposed
- **Date:** YYYY-MM-DD

## Context
What problem or constraint prompts this?

## Decision
What will we do?

## Alternatives considered
What else was possible, and why not?

## Consequences
What becomes easier, harder or riskier?
```
