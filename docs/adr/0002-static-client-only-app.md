# ADR-0002: Static, client-only app

- **Status:** Accepted
- **Date:** 2026-12-15

## Context
Hosting should be cheap and the app should offer little to attack. No planned story needs a server.

## Decision
Build a single-page app made only of static files, with no backend, accounts or server-side data. Make it installable and usable offline. Serve it over HTTPS, which browsers require for microphone access.

## Alternatives considered
- **Backend with accounts:** would sync progress between devices, but adds cost, maintenance and personal data to protect.
- **Native apps:** better audio access, but separate builds and app store overheads.

## Consequences
- Any static host will do. The choice is recorded in [ADR-0009](0009-host-on-github-pages.md).
- There is no server or user database to breach. Dependencies and injected scripts remain a risk, so we will keep dependencies few and set a content security policy.
- Progress does not sync between devices.
- Offline caching needs a careful update strategy so users do not get stuck on old versions.
