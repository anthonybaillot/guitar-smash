# Guitar Smash

A web app for learning guitar scales, modes and positions. It runs entirely in the browser.

## Development

Needs Node.js 22 or later.

```sh
npm install
npm run dev      # start the app locally
npm run check    # lint, types, unit tests, build and browser tests

# Try the finished build, including offline use
npm run build && npm run preview
```

The browser tests need Chromium. Install it once with `npx playwright install --with-deps chromium`. GitHub also runs them in Edge, Firefox and WebKit (Safari's engine) before publishing. To do the same locally, install those browsers and set `ALL_BROWSERS=1`.

## Documentation

- [User journey](docs/user-journey.md) and [user stories](docs/user-stories.md)
- [Progress checklist](docs/checklist.md)
- [Architectural decisions](docs/adr/README.md)
