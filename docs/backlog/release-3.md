# Release 3 backlog: listen to me

**Outcome:** the learner can tune up, and see the notes they play appear on the neck.

Progress is tracked in the [checklist](../checklist.md). Full acceptance criteria are in the [user stories](../user-stories.md).

Every task that adds or changes a control is only done when its help text is written or updated (US-22).

| ID | Task | Stories | Done when | Depends on |
|---|---|---|---|---|
| R3-11 | Add first-use help: welcome, tour, help button, panel notes and tips (moved forward from learner feedback, to do first) | US-22 | The learner has approved the [mock-up](../mockups/help.html), every current control has help text, and tests check both | Release 2 |
| R3-01 | Settle the listening approach using the trial results | US-15, US-16 | [ADR-0008](../adr/0008-on-device-microphone-analysis.md) is accepted or replaced, and the 150 ms target is confirmed or revised | R1-16 |
| R3-02 | Add microphone start, stop and listening indicator | US-16 | It starts only on request, and shows clearly when it is listening | R3-01 |
| R3-03 | Build single-note detection | US-15, US-16 | It identifies notes across the neck in a set of test recordings | R3-01 |
| R3-04 | Ignore silence and background noise | US-16 | Test recordings without guitar highlight nothing | R3-03 |
| R3-05 | Add the tuner | US-15 | It is accurate to within 5 cents on all six open strings | R3-02, R3-03 |
| R3-06 | Highlight the note being played | US-16 | The current position's match is emphasised, others are fainter, and notes outside the scale look different | R3-02, R3-04 |
| R3-07 | Handle refused permission and quiet signals | US-16 | The app says what to do, and everything else still works | R3-02 |
| R3-08 | Test the release | US-15, US-16, US-22 | All acceptance criteria pass using a real guitar and amp, on a phone and a computer | R3-01 to R3-07, R3-11 |
| R3-09 | Learner review | US-15, US-16, US-22 | The learner has used it in practice, and feedback is added to the backlog | R3-08 |

## Notes
- On 2026-12-24 the learner swapped releases 3 and 4, so listening now comes before sound. R3-11 stayed here. The other tasks were R4-01 to R4-10, with R4-07 (stop the app from hearing itself) moved to [release 4](release-4.md) because there is nothing to hear until sound is added. Commits before then use the old numbers.
- Single-note detection and microphone code from the trial is already in `src/lib/audio`. The trial page itself is in commit 685f09d if it is useful again.
- R3-03 should fix the octave errors and slow notes listed in [ADR-0008](../adr/0008-on-device-microphone-analysis.md).
- Test recordings are made separately with the learner's agreement. The app itself never records.
- R3-02, R3-06 and R3-07: built and tested with an artificial guitar played into the browser's fake microphone. Listen is in the header, or in the bar on a phone held sideways. Waiting for the learner to try them with a real guitar in R3-08.
- R3-03 to R3-05: a new note tracker follows notes played one after another with no gaps, using only sound since each pluck, and follows the background noise instead of asking for silence first. Pitch detection is now about seven times quicker, with the same results. It passes artificial tests, clean and distorted: each note named within 80 ms, nothing heard in hiss, hum or knocks, and the tuner within 5 cents on every open string. Real test recordings are still needed. With heavy distortion and the previous note ringing on loudly, the wrong note can show for a moment.
- R3-03: learner testing on 2026-12-30 found note names reliable, and the iPhone much better than a cheap PC microphone, but notes on the low E string often shown an octave too high. Artificial guitars, even with the lowest frequency removed, don't reproduce it. A temporary recording page (`listen-trial.html`, not part of the app or the offline download) records the learner's guitar and saves what the app heard inside each file, so the fix can be tested with real recordings.
- R3-03: the learner recorded the low E string, the A string and the open strings on an iPhone and a cheap PC microphone. Replaying them showed that every note was named correctly at first, but often jumped up an octave as it faded, because the microphone loses the lowest frequency. Two fixes: until the next pluck, a reading of one of the note's overtones (an octave, an octave and a fifth, or two octaves up) counts as the note; and plucks are judged against the loudest moment in the last 15 ms, so loudness rising and falling within one low E cycle is no longer mistaken for a pluck. Across 12 recordings, notes shown that weren't played fell from 111 to 27, and octave jumps from 83 to 4. The rest are mostly real sounds, such as the open string when a finger lifts. Four recordings are now tests in `tests/recordings`.
