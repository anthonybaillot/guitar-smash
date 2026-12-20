# ADR-0014: MIT licence

- **Status:** Accepted
- **Date:** 2026-12-20

## Context
The repository is public (ADR-0009) but had no licence, so by default nobody else could legally reuse it. The learner wants anyone to be free to use the code, without copyleft, as long as they credit the author.

## Decision
License the whole repository, code and docs, under the MIT licence, with the copyright held by Anthony Baillot. The licence is in `LICENSE`, named in `package.json` and linked from the README.

## Alternatives considered
- **ISC or BSD 2-Clause:** mean much the same as MIT, but fewer people recognise them.
- **BSD 3-Clause:** adds a ban on using the author's name to promote other work, which isn't needed here.
- **Apache 2.0:** stronger attribution through a NOTICE file, and a patent grant, but long and more than a hobby project needs.
- **A custom clause requiring on-screen credit:** would make it a non-standard licence, which puts people off reusing code.
- **CC BY 4.0 for the docs:** a second licence adds complexity for little gain.

## Consequences
- Anyone may use, change and share the app, including commercially, if they keep the copyright notice and licence text.
- Nobody has to show credit on screen, so a modified copy could be hosted without visible attribution.
- The dependencies' licences (Tonal.js is also MIT) are compatible.
