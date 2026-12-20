# User stories and acceptance criteria

Derived from the [user journey](user-journey.md). "Learner" is the primary user
described there. IDs are permanent: do not reuse or renumber them.
Tasks for each release are in the [backlog](backlog/), and progress is in the
[checklist](checklist.md).

## Summary

| ID | Story | Release |
|---|---|---|
| US-01 | View the fretboard | 1 |
| US-02 | Choose a key | 1 |
| US-03 | Choose a mode and see its position | 1 |
| US-04 | Highlight roots, 3rds and 5ths | 1 |
| US-05 | Use it on any device | 1 |
| US-06 | Pick up where I left off | 1 |
| US-07 | Change note labels | 1 |
| US-08 | Move between positions | 2 |
| US-09 | Climb the neck with a diagonal pentatonic | Later |
| US-10 | See the chords in the key | 2 |
| US-11 | See arpeggios | 2 |
| US-12 | Hear notes and scales | 3 |
| US-13 | Practise with a metronome | 3 |
| US-14 | Play over a drone | 3 |
| US-15 | Tune my guitar | 4 |
| US-16 | See the note I am playing | 4 |
| US-17 | Follow guided practice | 5 |
| US-18 | Test my knowledge | 5 |
| US-19 | See the chord I am playing | 6 (stretch) |
| US-20 | Use other tunings and a capo | Later |
| US-21 | Use a left-handed guitar | 2 |
| US-22 | Get help when I need it | 3 |

## Release 1: see a scale

### US-01 View the fretboard
As a learner, I want to see a guitar fretboard, so that I can relate the screen to my guitar.

- The board shows six strings in standard tuning (E A D G B E), open strings and 22 frets.
- In the default horizontal layout, the low E string is at the bottom and the nut is on the left.
- Fret numbers and inlay markers are shown, with a double marker at fret 12.

### US-02 Choose a key
As a learner, I want to choose a key, so that I can see its notes on the neck.

- All 12 major keys and their relative minors can be chosen.
- Given G major / E minor, only G, A, B, C, D, E and F# are highlighted.
- Notes are spelled correctly for the key: F# in G major, never Gb.
- Major and minor pentatonic and blues scales are also available.
- The board updates without a page reload.

### US-03 Choose a mode and see its position
As a learner, I want to choose a mode within a key, so that I can learn the position that starts on its root.

- Each of the seven modes is listed with its root, e.g. "Aeolian (E)".
- Given G major / E minor, when I choose Ionian, the position starts on G at low E string fret 3.
- Given the same key, when I choose Aeolian, the position starts on E at low E string fret 12, and I can switch to the open-string version.
- Changing mode within a key changes the root and position, but not the set of notes.
- I can show the position alone, or with the rest of the key faded behind it.
- I can also keep the root and change the mode, e.g. E Aeolian to E Dorian, and the notes that changed are indicated.

### US-04 Highlight roots, 3rds and 5ths
As a learner, I want important notes to stand out, so that I understand the shape rather than only memorise it.

- Roots, 3rds and 5ths can each be turned on or off.
- Intervals are measured from the selected mode's root. In G major / E minor, G is the root in Ionian and the b3 in Aeolian.
- Roots differ from other notes in shape as well as colour.
- A key explains the colours and shapes in use.

### US-05 Use it on any device
As a learner, I want the app to work on my computer, tablet and phone, so that I can practise anywhere.

- At 1920x1080 and 1024x768, the whole neck is visible without horizontal scrolling.
- On a phone 360 px wide in portrait, a complete position is visible without scrolling. Three-note-per-string positions span up to seven frets.
- The fretboard is the main thing on screen. One control bar, always in the same place, holds the controls used while playing: previous mode, next mode, the current choice and view options.
- Other controls stay hidden until asked for, in one panel at a time. The board stays fully visible while a panel is open.
- The whole board and the control bar are visible without scrolling, upright or sideways, on screens from 320x568 and 568x320 upwards.
- No text on a button or menu is cut off.
- On a phone in portrait, from 360 px wide and with panels closed, notes in the position view have a touch target of at least 44x44 px. Elsewhere, controls and notes are at least 24x24 px.
- Rotating the device keeps the current selection.
- Every control works with a keyboard, and text meets WCAG 2.2 AA contrast.
- It works in current versions of Safari, Chrome, Edge and Firefox.

### US-06 Pick up where I left off
As a learner, I want the app to remember my view, so that I can start playing straight away.

- Reopening the app on the same browser restores the key, mode, view and overlays.
- Opening a link copied from the app shows the same view on another device.
- A link's settings take priority over saved ones, and invalid values fall back to defaults without an error.
- No account is needed.
- After the first visit, the app opens without an internet connection.

### US-07 Change note labels
As a learner, I want to choose what is written on each note, so that I can focus on what I am learning.

- Labels can be note names, intervals or hidden.
- Changing labels does not change which notes are highlighted.

## Release 2: connect the neck

### US-08 Move between positions
As a learner, I want to step through the positions, so that I can learn how they join up.

- Next and previous move through the seven modal positions in order along the neck, and go round at either end. When comparing modes on one root, they change the mode instead.
- The position's mode, root and starting fret are always shown.
- I can show the neighbouring position at the same time, with shared notes indicated.
- For pentatonic and blues scales, the controls step through five positions instead.

### US-10 See the chords in the key
As a learner, I want to see which chords belong to a key, so that I can connect scales to songs.

- Given G major / E minor, the app lists G, Am, Bm, C, D, Em and F#dim.
- Selecting a chord emphasises its notes and fades the rest of the scale.
- I can see at least one playable shape, with no more than one note per string.
- "No chord" is the first choice in the list. It is selected until I pick a chord, and choosing it again restores the previous view.

### US-11 See arpeggios
As a learner, I want an arpeggio overlay, so that I can play the notes of a chord within the scale I am learning.

- I can choose the arpeggio of any chord in the key, as a triad or a 7th chord.
- Chord notes are marked as root, 3rd, 5th or 7th of the chord.
- I can choose between two fingerings. Compact, the default, keeps my hand in one place, with a shape starting on each note of the chord. "Follow the scale" shows every chord note within the current scale position.
- With compact fingering, the arrows step between the shapes. If the current position does not start on a chord note, the nearest shape is shown and its fret is given.
- The order to play the notes in, from lowest to highest, can be shown.
- Compact Em7 shapes match the ones I was taught:

| Starts at | Low E | A | D | G | B | High E |
|---|---|---|---|---|---|---|
| Fret 3 | 3 | 2, 5 | 2, 5 | 4 | 3, 5 | 3 |
| Fret 7 | 7 | 5, 7 | 5, 9 | 7, 9 | 8 | 7 |
| Fret 10 | 10, 12 | 10 | 9, 12 | 9, 12 | 12 | 10, 12 |
| Fret 12 | 12, 15 | 14 | 12, 14 | 12 | 12, 15 | 12 |

- Given the Aeolian position at fret 12 in G major / E minor, the Em triad arpeggio that follows the scale shows:

| String | Frets | Notes |
|---|---|---|
| Low E | 12, 15 | E, G |
| A | 14 | B |
| D | 14 | E |
| G | 12, 16 | G, B |
| B | 17 | E |
| High E | 15 | G |

- The overlay also works in the whole-neck view.
- Chords and arpeggios are offered with the full scale. Pentatonic and blues scales leave out some of the chord notes.
- Arpeggio and chord-shape overlays are clearly distinguished, and only one is active at a time.

### US-21 Use a left-handed guitar
As a left-handed learner, I want the fretboard mirrored, so that it matches my guitar.

- The nut is on the right and the low E string stays at the bottom. Text is not mirrored.
- The choice is remembered on that device, and is not part of shared links. Opening a right-handed player's link keeps my left-handed view.
- It works in every view, and the arrows still point the way the position will move.

## Release 3: hear it

### US-22 Get help when I need it
As a new learner, I want to find out what the app can do and what it shows, so that I can use all of it without help from anyone else.

- On my first visit, one card offers a short tour or lets me explore. Choosing either means it never appears again by itself.
- The tour points at the real fretboard and controls, has no more than six steps, and can be skipped, stepped back or closed with Escape at any point.
- The first tour step explains the colours and shapes, and the last shows where help lives.
- A help button is always in the same place. It replays the tour, explains the colours and shapes, and defines words such as mode, position, interval and arpeggio. On a phone held sideways, help is at the top of the View panel.
- Each panel has an "About these" button that shows a short note under each group of controls, inside the panel. The fretboard stays in view, and the notes are hidden again next time the panel opens.
- A tip appears in the message line the first time a feature is used. It stays until I dismiss it or stop using that feature, then never appears again. Tips never cover the fretboard or controls.
- Help works with a keyboard and screen readers, and avoids animation for people who prefer less motion.
- Every control has help text, and new features add theirs before they are complete.
- When the app has been used before, help adds nothing to the screen except the help button and the "About these" buttons.
- If the device cannot remember anything, the welcome appears on each visit and everything else still works.

### US-12 Hear notes and scales
As a learner, I want to hear what I see, so that I can connect shapes to sounds.

- Tapping a note plays its correct pitch.
- The current scale, position or arpeggio can be played up and down, and each note lights up as it sounds.
- Playback can be stopped at any time.

### US-13 Practise with a metronome
As a learner, I want a metronome, so that I can build speed steadily.

- Tempo can be set from 40 to 240 bpm, by control or by tapping.
- Scale playback follows the metronome.
- I can have the tempo rise by a chosen amount every chosen number of bars.
- The beat stays steady while I use other controls.

### US-14 Play over a drone
As a learner, I want a sustained root note or chord, so that I can hear the character of each mode.

- The drone follows the selected mode's root.
- It has its own volume control and keeps playing while I change overlays.

## Release 4: listen to me

### US-15 Tune my guitar
As a learner, I want a tuner, so that what I play matches what I see.

- The app shows the nearest note and whether it is flat, sharp or in tune.
- Pitch is accurate to within 5 cents on all six open strings.

### US-16 See the note I am playing
As a learner, I want my notes highlighted live, so that I know whether I am playing the right ones.

- The microphone starts only when I ask, and the app clearly shows when it is listening.
- Audio is processed on the device and is never recorded or sent anywhere.
- The note appears within 150 ms of being played, for at least 95% of notes. The trial in [ADR-0008](adr/0008-on-device-microphone-analysis.md) showed this is realistic.
- If the note can be played in several places, the one in the current position is emphasised and other matches are fainter.
- Notes outside the scale look different from notes inside it.
- Silence and background noise do not highlight notes.
- If permission is refused or the signal is too quiet, the app says what to do, and everything else still works.

## Release 5: practise and test

### US-17 Follow guided practice
As a learner, I want the app to wait for me to play each note, so that I can practise without touching the screen.

- The app shows the next note in the scale or arpeggio and advances when I play it.
- A wrong note is indicated without ending the exercise.
- At the end, I see which notes I missed.

### US-18 Test my knowledge
As a learner, I want short quizzes, so that I find out what I really remember.

- Quizzes cover finding notes, naming intervals and locating a mode's starting fret.
- Questions can be limited to the current key.
- Answers can be given by tapping, without a microphone.

## Release 6: stretch

### US-19 See the chord I am playing
As a learner, I want my chords recognised, so that I can check my playing.

- The app shows the best match among the chords in the selected key.
- It shows "not sure" rather than a low-confidence guess.
- It highlights the chord's notes, and does not claim to know which shape I played.

## Later

### US-09 Climb the neck with a diagonal pentatonic
As a learner, I want to see a pentatonic pattern that climbs diagonally, so that I can move along the neck instead of staying in one position.

- For a pentatonic scale, one control switches between position and diagonal views, keeping the key and overlays.
- The pattern alternates two and three notes per string, moving up the neck from the low E string.
- The playing order can be shown.
- Given E minor pentatonic, one such pattern is:

| String | Frets | Notes |
|---|---|---|
| Low E | 10, 12 | D, E |
| A | 10, 12, 14 | G, A, B |
| D | 12, 14 | D, E |
| G | 12, 14, 16 | G, A, B |
| B | 15, 17 | D, E |
| High E | 15, 17, 19 | G, A, B |

### US-20 Use other tunings and a capo
As a player with a different setup, I want to change the board, so that it matches my instrument.

- Alternate tunings and a capo are supported.
- All scales, chords and arpeggios remain correct after a change.
