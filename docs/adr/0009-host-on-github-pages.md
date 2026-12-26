# ADR-0009: Host on GitHub Pages

- **Status:** Accepted
- **Date:** 2026-12-15

## Context
The app is a set of static files (ADR-0002) and needs cheap hosting with HTTPS. The learner already has a GitHub account.

## Decision
Host on GitHub Pages from a public repository, publishing automatically with GitHub Actions.

## Alternatives considered
- **Cloudflare Pages:** also free, works with private repositories and allows custom security headers, but needs another account.
- **GitHub Pages with a private repository:** needs a paid plan.

## Consequences
- Hosting is free, and code and publishing live in one place.
- The code, documents and commit history are public, so nothing private may be committed. Commits use a GitHub noreply address.
- Project sites are served from a sub-path (`/guitar-smash/`), which the build and offline support must allow for.

## Update, 2026-12-26
The site now has a custom domain, [fretmode.com](https://fretmode.com/), served from the root with HTTPS enforced. GitHub redirects the old address. The build keeps using relative paths, so it still works from a sub-path, and the offline tests still check that.
- GitHub Pages does not support custom response headers. The content security policy must be set in the page, where a few options, such as blocking framing, are unavailable.
