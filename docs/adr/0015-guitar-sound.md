# ADR-0015: How guitar sounds are made

- **Status:** Proposed. Waiting for the learner to compare both sounds on the [sound trial page](https://anthonybaillot.github.io/guitar-smash/sound-trial.html), on a computer and an iPhone.
- **Date:** 2026-12-22

## Context
Release 3 plays notes, scales, arpeggios, a metronome and a drone (US-12 to US-14). The learner plays an electric guitar through an amp, so it should sound like one. The app must keep working offline and on iPhone (ADR-0002, ADR-0010), and notes must stay in time while the page is busy.

There are two ways to make the sound:
- **Recorded:** play back notes recorded from a real guitar, sped up or slowed down for the notes in between.
- **Generated:** calculate the sound of a plucked string as it plays (the Karplus–Strong method).

## Decision
Use the browser's own Web Audio API, with no sound library, through one module (`src/lib/audio/guitar-sound.ts`) that can play either sound:
- Schedule every note on the audio clock, so timing does not depend on the page.
- Send both through the same small amp: Clean, Crunch (light overdrive) or Drive, then a speaker filter and a limiter so loud chords don't distort.
- On iPhone, ask for music-app behaviour so sound plays with the silent switch on (Safari 16.4 and later), and start sound from the first tap.
- **Recorded notes** are the clean electric guitar from the FluidR3 GM sound library by Frank Wen, under the MIT licence: 10 notes, 0.7 MB as WAV files. Each plays at most 8 semitones from where it was recorded. `scripts/make-samples.mjs` takes them from the library and measures each one's pitch, because the library leaves some up to 10 cents sharp.
- **Generated notes** model the pick position, the pickup and its resonance, with low strings ringing longer. They need no download.
- Until the recordings arrive, recorded notes play generated, so sound never waits for a download.

**To be decided by the learner:** which sound the app uses by default, and whether to offer the other as a setting. If recorded wins, its files join the offline download.

## Alternatives considered
- **Tone.js or a soundfont player:** larger downloads, and the app needs only a little of what they do.
- **Recordings in MP3 or AAC:** smaller, but they add a short silence at the start that would need trimming for exact timing. WAV is simple and decodes the same everywhere.
- **The library's overdriven guitar:** a second set of recordings. Driving the clean one through the amp sounds similar and covers both.
- **More recordings, one per note:** closer to the real thing, but several times the download.
- **Other free guitar libraries:** most are under share-alike licences (for example Musyng Kite, CC BY-SA), which would conflict with the app's MIT licence (ADR-0014).

## Consequences
- Both sounds are tested to play every note from the open low E to fret 22 on the high E in tune, at the same loudness and without clipping. Tests can't judge whether they sound good: only listening can.
- The recordings must keep their licence notice (`public/sounds/LICENSE-FluidR3.txt`) and credit.
- The trial page is temporary, like the microphone trial (R1-16), and goes once the choice is made.
