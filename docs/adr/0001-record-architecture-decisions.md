# ADR-0001: Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-15

## Context
The app will be built in stages. We need to remember why choices were made, not only what they were.

## Decision
Keep one numbered Markdown file per significant decision in `docs/adr`, added alongside the work it affects. A decision is significant if it is costly to reverse or would surprise someone reading the code.

## Alternatives considered
- **Commit messages only:** hard to find later.
- **One running document:** hard to link to or supersede individual decisions.

## Consequences
- Decisions stay versioned with the code.
- Each significant change carries a small writing cost.
