# ADR-0008: Analyse microphone audio on the device

- **Status:** Accepted after a trial on 2026-12-16
- **Date:** 2026-12-15

## Context
Live highlighting needs low delay and must work without a backend. The learner plays electric guitar with no audio interface, so the microphone must pick up the sound in the room. How they play varies, but we will design for an amp speaker. Playing unplugged or through headphones leaves only the quiet sound of the strings, and is not a supported case for now.

## Decision
Use the Web Audio API to process sound entirely in the browser, never recording or sending it. Ask the browser to turn off echo cancellation, noise suppression and automatic gain, which are designed for speech. Detect single notes with an established pitch algorithm (YIN or McLeod). For chords, compare the notes heard with the chords in the selected key.

Before accepting this ADR, we trialled single-note detection on a phone and a computer, with the guitar played through an amp, to measure accuracy, delay and the effect of distortion.

## Alternatives considered
- **Server-side analysis:** conflicts with ADR-0002 and adds delay and privacy concerns.
- **Machine learning model in the browser:** may recognise chords better, but is a larger download and needs more processing. Reconsider for US-19.
- **Require an audio interface:** cleaner signal, but the learner does not have one.

## Consequences
- Audio stays private and listening works offline.
- The app can identify a pitch, but not reliably which string or fret produced it.
- A clean amp tone is likely to work best. Heavy distortion may make chords unreliable.
- The app's own sound can reach the microphone, so playback may need headphones or pausing while listening.

## Trial results

### Computer, 2026-12-16
A separate microphone near an amp, in normal use. Each run was 36 notes: six open strings and six notes of the E Aeolian position at fret 12, three times each. Delay runs from the pluck to the note being recognised, and leaves out a further 10 ms or so reported by the microphone.

| Run | Sound | Right first time | Typical delay | Slowest |
|---|---|---|---|---|
| 1 | Clean | 33 of 36 * | 58 ms | 509 ms |
| 2 | Distorted | 32 of 36 * | 87 ms | 388 ms |
| 3 | Distorted | 36 of 36 | 57 ms | 116 ms |

\* The fretted notes in runs 1 and 2 were played three frets too low, which the learner confirmed as likely. They are marked here against the notes actually played. The page itself reported 18 of 36.

- Open strings were right in all 54 attempts.
- No notes were heard during silence, and knocks were ignored.
- The three errors in run 1 were all C#4 on the D string, first heard an octave too high.
- The errors in run 2 were the first attempt at a note each time. Sound left over from the previous note is a possible cause.
- Runs 1 and 3 had only one correct note over 150 ms between them. Run 2 had seven.

### iPhone
On the first attempt the microphone turned on, but no sound reached the page. It worked after two changes made together: creating the audio context after the microphone is on, and connecting the capture code through to a muted output. We do not know which one mattered, so keep both.

One run of 12 notes in Safari, with a clean sound and the built-in microphone:

- All 12 notes were right first time.
- The typical delay was 67 ms. Two notes took longer than 150 ms: 302 ms and 485 ms.
- The sound was much quieter than on the computer, at about -37 dB compared with -25 dB, but background noise was lower too.
- Safari did not report its noise or gain processing, or its input latency.

### What this means
- The 150 ms target in US-16 is realistic for most notes on both devices, but not yet for every note.
- Measure background noise on each device rather than using a fixed level.
- For release 4, improve octave errors and slow notes, using recordings of a real guitar.
- A learner can easily play the right shape in the wrong place, so telling them which note was heard is valuable.
