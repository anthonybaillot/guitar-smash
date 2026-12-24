# Release 4 backlog: hear it

**Outcome:** the learner can hear scales and arpeggios, and practise in time.

Progress is tracked in the [checklist](../checklist.md). Full acceptance criteria are in the [user stories](../user-stories.md).

Every task that adds or changes a control is only done when its help text is written or updated (US-22).

| ID | Task | Stories | Done when | Depends on |
|---|---|---|---|---|
| R4-01 | Choose how guitar sounds are made and build the sound module | US-12 | Generated and sampled sounds have been compared, the choice is in an ADR, and sound works on iPhone | Release 3 |
| R4-02 | Play a note when tapped | US-12 | Every location plays its correct pitch | R4-01 |
| R4-03 | Build accurate beat timing | US-12, US-13 | The beat stays steady while other controls are used | R4-01 |
| R4-04 | Play scales, positions and arpeggios | US-12 | They play up and down, each note lights up as it sounds, and playback can be stopped | R4-02, R4-03 |
| R4-05 | Add metronome controls | US-13 | Tempo can be set from 40 to 240 bpm, by control or by tapping | R4-03 |
| R4-06 | Make scale playback follow the metronome | US-13 | Changing tempo changes both together | R4-04, R4-05 |
| R4-07 | Add gradual tempo increases | US-13 | Tempo rises by the chosen amount after the chosen number of bars | R4-05 |
| R4-08 | Add the drone | US-14 | It follows the mode's root as a note or chord, has its own volume, and continues while overlays change | R4-01 |
| R4-09 | Stop the app from hearing itself | US-16 | Playback, the metronome and the drone do not trigger highlights, or the app pauses them or advises headphones | R4-04, R4-05, R4-08 |
| R4-10 | Test the release | US-12 to US-14, US-16 | All acceptance criteria pass, including on a real phone, and listening still works while sound plays | R4-01 to R4-09 |
| R4-11 | Learner review | US-12 to US-14, US-16 | The learner has used it in practice, and feedback is added to the backlog | R4-10 |

## Notes
- On 2026-12-24 the learner swapped releases 3 and 4, so sound now comes after listening. These tasks were R3-01 to R3-10, and R4-09 was R4-07 in the old listening release. Commits before then use the old numbers.
- R4-01 was started and then reverted. Both sounds (FluidR3 GM recordings and a generated plucked string), a shared amp with Clean, Crunch and Drive, a temporary sound trial page and a draft ADR-0015 are in commits 7b8ae08, 4b9fa95 and 95a7455 if they are useful again. If the draft is reused, take the next free ADR number when it is added.
