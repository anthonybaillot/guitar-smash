# Release 4 backlog: listen to me

**Outcome:** the learner can tune up, and see the notes they play appear on the neck.

Progress is tracked in the [checklist](../checklist.md). Full acceptance criteria are in the [user stories](../user-stories.md).

Every task that adds or changes a control is only done when its help text is written or updated (US-22).

| ID | Task | Stories | Done when | Depends on |
|---|---|---|---|---|
| R4-01 | Settle the listening approach using the trial results | US-15, US-16 | [ADR-0008](../adr/0008-on-device-microphone-analysis.md) is accepted or replaced, and the 150 ms target is confirmed or revised | R1-16 |
| R4-02 | Add microphone start, stop and listening indicator | US-16 | It starts only on request, and shows clearly when it is listening | R4-01 |
| R4-03 | Build single-note detection | US-15, US-16 | It identifies notes across the neck in a set of test recordings | R4-01 |
| R4-04 | Ignore silence and background noise | US-16 | Test recordings without guitar highlight nothing | R4-03 |
| R4-05 | Add the tuner | US-15 | It is accurate to within 5 cents on all six open strings | R4-02, R4-03 |
| R4-06 | Highlight the note being played | US-16 | The current position's match is emphasised, others are fainter, and notes outside the scale look different | R4-02, R4-04 |
| R4-07 | Stop the app from hearing itself | US-16 | Playback and the metronome do not trigger highlights, or the app pauses them or advises headphones | R4-06 |
| R4-08 | Handle refused permission and quiet signals | US-16 | The app says what to do, and everything else still works | R4-02 |
| R4-09 | Test the release | US-15, US-16 | All acceptance criteria pass using a real guitar and amp, on a phone and a computer | R4-01 to R4-08 |
| R4-10 | Learner review | US-15, US-16 | The learner has used it in practice, and feedback is added to the backlog | R4-09 |

## Notes
- Single-note detection and microphone code from the trial is already in `src/lib/audio`. The trial page itself is in commit 685f09d if it is useful again.
- R4-03 should fix the octave errors and slow notes listed in [ADR-0008](../adr/0008-on-device-microphone-analysis.md).
- Test recordings are made separately with the learner's agreement. The app itself never records.
