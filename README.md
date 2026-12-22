# Guitar Smash

Learn your way around the guitar neck: scales, modes, chords and arpeggios, in every key.

## ▶ [Open Guitar Smash](https://anthonybaillot.github.io/guitar-smash/)

Free, with nothing to install and no account. Works on computers, tablets and phones, **even in airplane mode**.

![Guitar Smash showing an E minor 7 arpeggio on the fretboard, with each note numbered in playing order](docs/images/arpeggio.png)

## What you can do

**Learn scales by position**
- See any of the seven modes in all 12 major keys and their relative minors, with three notes per string.
- Explore the major and minor pentatonic and blues scales, each in five positions.
- Step along the neck one position at a time, or show the next position alongside to see how they join up.
- Keep the same root note while changing mode, to see exactly which notes change.

**Find chords and arpeggios**
- List the chords that belong to a key, as three-note chords or 7ths.
- See shapes you can play for each chord.
- Follow arpeggios in numbered order, using compact shapes that keep your hand in one place or a fingering that follows the scale.

**Make it yours**
- Pick out roots, 3rds and 5ths by colour and shape.
- Label notes with their names or intervals, or hide the labels to test yourself.
- Flip the neck with the left-handed view.
- Copy a link to share exactly what you're looking at.

**Find your way around**
- Take a short tour on your first visit, or skip it and explore.
- Tap **?** any time for the tour, what the colours and shapes mean, and a glossary.
- Tap **About these** in any panel for a note on each control.

## Entirely in your browser

Guitar Smash is a set of static files. All the music theory is worked out on your device, with no server behind it. There are no ads or tracking, and your settings stay in your browser.

### Use it in airplane mode

Open the app once while you're online. After that it opens and works with no connection, and picks up new versions when you're next online.

To open it like any other app, add it to your device:
- **iPhone or iPad:** in Safari, choose **Share**, then **Add to Home Screen**. Open it from the new icon once before you go offline.
- **Chrome or Edge:** choose **Install** in the address bar or menu.

## Coming next

1. **Hear it:** play notes, scales and arpeggios, with a metronome and a drone to practise over.
2. **Listen to me:** tune up, and see the notes you play light up on the neck using your device's microphone.
3. **Practise and test:** guided exercises and quizzes.

See the [progress checklist](docs/checklist.md) for what's done and what's planned.

## Development

Built with Svelte, TypeScript and Vite. Needs Node.js 22 or later.

```sh
npm install
npx playwright install --with-deps chromium   # once, for the browser tests

npm run dev      # start the app locally
npm run check    # lint, types, unit tests, build and browser tests

# Try the finished build, including offline use
npm run build && npm run preview
```

Every push to `main` is tested in Chromium, Edge, Firefox and WebKit (Safari's engine), side by side. The site is updated only if they all pass. To run every browser locally, install them and set `ALL_BROWSERS=1`.

### Documentation

- [User journey](docs/user-journey.md) and [user stories](docs/user-stories.md)
- [Progress checklist](docs/checklist.md)
- [Architectural decisions](docs/adr/README.md)

## Licence

Guitar Smash is free to use, copy, change and share under the [MIT licence](LICENSE). If you reuse the code, keep the copyright notice and licence with it.

Copyright (c) 2026 Anthony Baillot

The recorded guitar notes come from the FluidR3 GM sound library by Frank Wen, also under the MIT licence ([notice](public/sounds/LICENSE-FluidR3.txt)).
