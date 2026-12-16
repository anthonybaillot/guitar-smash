# ADR-0007: Keep state in the URL and localStorage

- **Status:** Accepted
- **Date:** 2026-12-15

## Context
The learner should be able to resume a session and share a view, without a backend or account (ADR-0002).

## Decision
Put what defines a view (key, mode, position, overlays) in the URL. Save the last view and personal preferences in localStorage. If both exist, the URL wins. Treat both as untrusted: validate values and fall back to defaults.

Left-handedness is the exception: it is saved on the device but kept out of links, because it describes the player and not the view (added 2026-12-16).

## Alternatives considered
- **localStorage only:** views could not be shared or bookmarked.
- **URL only:** preferences would be lost when opening the app afresh.
- **IndexedDB:** more capacity than we need now. Reconsider if we store practice history.

## Consequences
- Views can be bookmarked and opened on another device.
- URL parameter names become a public format, so changes must keep old links working.
- Browsers may clear local storage, so nothing irreplaceable should live only there.
