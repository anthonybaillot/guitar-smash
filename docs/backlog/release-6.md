# Release 6 backlog: recognise chords (stretch)

**Outcome:** the learner can play a chord from the key and see it recognised.

Progress is tracked in the [checklist](../checklist.md). Full acceptance criteria are in the [user stories](../user-stories.md).

Every task that adds or changes a control is only done when its help text is written or updated (US-22).

| ID | Task | Stories | Done when | Depends on |
|---|---|---|---|---|
| R6-01 | Gather chord recordings and agree an accuracy target | US-19 | Recordings cover each chord in at least two keys, through a clean and a distorted amp | Release 4 |
| R6-02 | Trial chord detection | US-19 | Results are measured against the target, and the approach or a decision to stop is recorded in an ADR | R6-01 |
| R6-03 | Match the sound to chords in the selected key | US-19 | The agreed accuracy target is met on recordings not used for tuning | R6-02 |
| R6-04 | Show "not sure" for weak matches | US-19 | Noise, single notes and unclear chords do not produce a confident answer | R6-03 |
| R6-05 | Show the recognised chord on the fretboard | US-19 | The name and notes appear, without claiming which shape was played | R6-04 |
| R6-06 | Test the release | US-19 | All acceptance criteria pass using a real guitar and amp | R6-01 to R6-05 |
| R6-07 | Learner review | US-19 | The learner has used it in practice, and feedback is added to the backlog | R6-06 |
