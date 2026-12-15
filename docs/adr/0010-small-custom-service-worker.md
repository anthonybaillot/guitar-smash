# ADR-0010: Small custom service worker for offline use

- **Status:** Accepted
- **Date:** 2026-12-15

## Context
The app must open offline after one visit (US-06) without leaving people on an old version (ADR-0002). The whole app is a handful of small files.

## Decision
- Write our own short service worker. The build adds the list of files and a version based on their contents.
- Save all files for a version together, or none of them. Delete older versions once the new one is ready.
- Ask the network for the page first, so people who are online get the newest version. Use the saved page if the network fails, returns an error or takes more than three seconds.
- Use saved copies first for other files. Scripts, styles and fonts have names that change with their contents.

## Alternatives considered
- **Workbox or vite-plugin-pwa:** well tested and more capable, but adds dependencies and configuration for features we do not need. Reconsider if caching becomes more complex, e.g. with large sound files in release 3.
- **Saved page first:** starts faster, but shows each update one visit late.

## Consequences
- The caching rules are short enough to read in one sitting, but we own their correctness. Browser tests cover offline use, updates and failing servers.
- On a very slow connection, opening the app can take up to three seconds.
- Offline support is only active in builds, not in `npm run dev`.
