# ADR-0008: Analyse microphone audio on the device

- **Status:** Proposed (pending a trial with the learner's guitar and devices)
- **Date:** 2026-12-15

## Context
Live highlighting needs low delay and must work without a backend. The learner plays electric guitar with no audio interface, so the microphone must pick up the sound in the room. How they play varies, but we will design for an amp speaker. Playing unplugged or through headphones leaves only the quiet sound of the strings, and is not a supported case for now.

## Decision
Use the Web Audio API to process sound entirely in the browser, never recording or sending it. Ask the browser to turn off echo cancellation, noise suppression and automatic gain, which are designed for speech. Detect single notes with an established pitch algorithm (YIN or McLeod). For chords, compare the notes heard with the chords in the selected key.

Before accepting this ADR, trial single-note detection on a phone and a computer, with the guitar played through an amp. Measure accuracy, delay and the effect of distortion.

## Alternatives considered
- **Server-side analysis:** conflicts with ADR-0002 and adds delay and privacy concerns.
- **Machine learning model in the browser:** may recognise chords better, but is a larger download and needs more processing. Reconsider for US-19.
- **Require an audio interface:** cleaner signal, but the learner does not have one.

## Consequences
- Audio stays private and listening works offline.
- The app can identify a pitch, but not reliably which string or fret produced it.
- A clean amp tone is likely to work best. Heavy distortion may make chords unreliable.
- The app's own sound can reach the microphone, so playback may need headphones or pausing while listening.
