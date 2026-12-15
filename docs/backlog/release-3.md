# Release 3 backlog: hear it

**Outcome:** the learner can hear scales and arpeggios, and practise in time.

Progress is tracked in the [checklist](../checklist.md). Full acceptance criteria are in the [user stories](../user-stories.md).

| ID | Task | Stories | Done when | Depends on |
|---|---|---|---|---|
| R3-01 | Choose how guitar sounds are made and build the sound module | US-12 | Generated and sampled sounds have been compared, the choice is in an ADR, and sound works on iPhone | Release 2 |
| R3-02 | Play a note when tapped | US-12 | Every location plays its correct pitch | R3-01 |
| R3-03 | Build accurate beat timing | US-12, US-13 | The beat stays steady while other controls are used | R3-01 |
| R3-04 | Play scales, positions and arpeggios | US-12 | They play up and down, each note lights up as it sounds, and playback can be stopped | R3-02, R3-03 |
| R3-05 | Add metronome controls | US-13 | Tempo can be set from 40 to 240 bpm, by control or by tapping | R3-03 |
| R3-06 | Make scale playback follow the metronome | US-13 | Changing tempo changes both together | R3-04, R3-05 |
| R3-07 | Add gradual tempo increases | US-13 | Tempo rises by the chosen amount after the chosen number of bars | R3-05 |
| R3-08 | Add the drone | US-14 | It follows the mode's root as a note or chord, has its own volume, and continues while overlays change | R3-01 |
| R3-09 | Test the release | US-12 to US-14 | All acceptance criteria pass, including on a real phone | R3-01 to R3-08 |
| R3-10 | Learner review | US-12 to US-14 | The learner has used it in practice, and feedback is added to the backlog | R3-09 |
