# Release 2 backlog: connect the neck

**Outcome:** the learner can join positions together, and find chords and arpeggios within them.

Progress is tracked in the [checklist](../checklist.md). Full acceptance criteria are in the [user stories](../user-stories.md).

| ID | Task | Stories | Done when | Depends on |
|---|---|---|---|---|
| L-03 | Add a left-handed view (moved from Later, to do first) | US-21 | The board is mirrored with readable text, and the choice stays on the device | Release 1 |
| R2-01 | Generate the five pentatonic and blues positions | US-08 | Tests confirm two notes per string for pentatonics, plus the added note for blues | Release 1 |
| R2-02 | Step through positions | US-08 | Next and previous follow the neck in order, showing the mode, root and starting fret | R2-01 |
| R2-03 | Show the neighbouring position | US-08 | Both positions are distinguishable and their shared notes are indicated | R2-02 |
| R2-04 | Work out the chords in each key | US-10, US-11 | Tests confirm triads and 7th chords, including G, Am, Bm, C, D, Em and F#dim in G major | Release 1 |
| R2-05 | Add the chord picker and highlighting | US-10 | Choosing a chord fades other notes, and clearing it restores the view | R2-04 |
| R2-06 | Add playable chord shapes | US-10 | Every chord in a key has at least one shape, with at most one note per string | R2-05 |
| R2-07 | Work out arpeggios within a position | US-11 | Tests match the Em example in the story, and cover 7th chords | R2-04 |
| R2-08 | Add the arpeggio overlay | US-11 | Chord notes are marked by role, in position and whole-neck views, and clearly differ from chord shapes | R2-05, R2-07 |
| R2-09 | Show the arpeggio's playing order | US-11 | The order runs from lowest to highest and can be turned off | R2-08 |
| R2-10 | Include the new settings in saved views and links | US-06 | Chord and arpeggio views restore, and release 1 links still work | R2-03, R2-06, R2-09 |
| R2-13 | Add compact arpeggio fingering (from learner feedback) | US-11 | Shapes match the learner's four Em7 diagrams, and cover every chord in every key | R2-08, R2-09 |
| R2-11 | Test the release | US-08, US-10, US-11, US-21 | All acceptance criteria pass on supported browsers and screen sizes | R2-01 to R2-10, R2-13 |
| R2-12 | Learner review | US-08, US-10, US-11, US-21 | The learner has used it in practice, and feedback is added to the backlog | R2-11 |

## Notes
- R2-11: all criteria passed in Chromium, Edge, Firefox and WebKit on GitHub (run for commit e397fac).
- Learner feedback: compact arpeggios (added as R2-13), an easier way to switch chords off ("No chord"), and first-use help, which became R3-11 and US-22.
