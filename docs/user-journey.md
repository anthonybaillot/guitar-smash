# User journey

Who Guitar Smash is for, what they are trying to do, and where the app helps.
The [user stories](user-stories.md) turn this into testable requirements.

## Primary user: the modal learner

| | |
|---|---|
| **Level** | Learner, working through the full scale of a key across the neck |
| **Guitar** | Electric, assumed to be played through an amp speaker, with no audio interface |
| **Devices** | Desktop, tablet or phone |
| **Method** | Seven positions per key, one for each mode, located by its root on the low E string, usually with three notes per string |
| **Goal** | Know the whole neck in a key, and hear how scales, chords and arpeggios relate |

### Also in the house: a left-handed learner

A family member is learning too, and plays left-handed. Both may use the same links on different devices, so left-handedness belongs to the device and not the link.

### How they think about the neck

In G major / E minor, each position starts on a different note of the key:

| Position | Root | Low E string fret |
|---|---|---|
| Ionian | G | 3 |
| Dorian | A | 5 |
| Phrygian | B | 7 |
| Lydian | C | 8 |
| Mixolydian | D | 10 |
| Aeolian | E | 12 (or open) |
| Locrian | F# | 14 (or 2) |

All seven contain the same notes. Choosing a mode changes the root and the
position, not the set of notes. This is the app's core model.

## Journey: a practice session

Scenario: the learner knows the Ionian position in G and wants to learn Aeolian,
then connect the two.

| Stage | Learner does | Learner thinks | Risk or pain point | How the app helps | Stories |
|---|---|---|---|---|---|
| **1. Set up** | Props up a device, picks up the guitar | "I want to be playing, not configuring" | Hands are busy; setup eats practice time | Opens on the last view; readable at arm's length | US-01, US-05, US-06 |
| **2. Choose** | Selects G major / E minor, then Aeolian | "Where does this one start?" | Mode names feel abstract | Shows the root and starting fret for each mode | US-02, US-03 |
| **3. See** | Studies the position | "Which are the important notes?" | A wall of identical dots | Distinct roots, 3rds and 5ths; interval labels | US-04, US-07 |
| **4. Play** | Plays the position slowly | "Am I playing it right?" | Looking between screen and hand; wrong notes go unnoticed | Scale playback, metronome, live highlighting | US-12, US-13, US-16 |
| **5. Connect** | Moves from one position to the next | "How do these join up?" | Positions learned as isolated shapes | Step between positions; show neighbours; diagonal pentatonic later | US-08, US-09 |
| **6. Apply** | Plays chords and arpeggios from the key | "What is this scale for?" | Scales feel separate from music | Chord and arpeggio overlays; drone | US-10, US-11, US-14 |
| **7. Test** | Tries without the prompts | "Do I really know this?" | Recognising is mistaken for remembering | Guided practice and quizzes | US-17, US-18 |
| **8. Return** | Comes back another day | "Where was I?" | Losing the thread | Restores the last view; shareable links | US-06 |

## Design principles

1. **Playing comes first.** Both hands are usually on the guitar. Keep taps few and the board readable at arm's length.
2. **Root first.** The root must always be the easiest note to find.
3. **The fretboard is the centrepiece.** Like a remote control, keep the controls used while playing at the learner's fingertips, and reveal the rest only when asked.
4. **One idea at a time.** Overlays can be turned off, and emphasis comes from fading what is not relevant.
5. **Never rely on colour alone.** Back it up with shape or a label.
6. **Be honest about listening.** If the app is unsure what it heard, it says so rather than guessing.

## Assumptions to check

The goals, guitar and method above come from the learner. The thoughts and pain
points in the journey are our assumptions, to be checked by using each release in
real practice. Also unconfirmed:

- The "staircase" pentatonic pattern the learner saw in a video is the diagonal pattern in US-09.
- The microphone can hear the guitar well enough through an amp speaker ([ADR-0008](adr/0008-on-device-microphone-analysis.md)).

## Glossary

| Term | Meaning here |
|---|---|
| **Key** | The set of seven notes, e.g. G major / E minor |
| **Mode** | The same notes with a different one treated as the root |
| **Position** (box) | A playable group of notes in one area of the neck |
| **Diagonal pattern** | A pentatonic pattern alternating two and three notes per string, climbing the neck (also called "extended") |
| **Chord shape** | Chord notes fingered together, at most one per string |
| **Arpeggio** | Chord notes played one at a time, possibly several per string |
