# Release 1 backlog: see a scale

**Outcome:** the learner can choose a key and mode, and study its position on any device.

Progress is tracked in the [checklist](../checklist.md). Full acceptance criteria are in the [user stories](../user-stories.md).

| ID | Task | Stories | Done when | Depends on |
|---|---|---|---|---|
| R1-01 | Set up the project with Svelte, TypeScript, Vite, linting, unit tests and browser tests | All | The app runs locally, and one command runs every check ([ADR-0003](../adr/0003-typescript-svelte-vite.md)) | - |
| R1-02 | Publish automatically to GitHub Pages | US-05 | The app is set up as in [ADR-0009](../adr/0009-host-on-github-pages.md), and opens over HTTPS on a phone | R1-01 |
| R1-03 | Build the theory module for keys, modes, pentatonic and blues scales | US-02, US-03 | Tests confirm the notes and spelling of all 12 major keys and their relative minors | R1-01 |
| R1-04 | Model the guitar's strings, tuning and frets | US-01, US-20 | All 138 locations give the right note, and tuning is a setting rather than fixed in code | R1-01 |
| R1-05 | Generate the seven modal positions | US-03 | Tests match the fret tables in [ADR-0006](../adr/0006-seven-modal-positions.md), including open-string versions | R1-03, R1-04 |
| R1-06 | Draw the fretboard | US-01 | Strings, nut, frets, numbers and inlays appear as described in the story | R1-04 |
| R1-07 | Add the key and scale picker | US-02 | Every key and scale can be chosen, and the board updates immediately | R1-03, R1-06 |
| R1-08 | Add the mode picker and position view | US-03 | Aeolian in G major / E minor goes to fret 12, with the rest of the key faded or hidden | R1-05, R1-07 |
| R1-09 | Compare modes that share a root | US-03 | Going from E Aeolian to E Dorian indicates that C became C# | R1-08 |
| R1-10 | Add root, 3rd and 5th overlays with a key to the colours | US-04 | Each can be toggled, follows the mode's root, and roots have their own shape | R1-08 |
| R1-11 | Add note label options | US-07 | Labels switch between names, intervals and hidden without changing the highlights | R1-08 |
| R1-12 | Build the desktop, tablet and phone layouts | US-05 | The whole neck or a seven-fret position fits at the sizes in the story, and rotation keeps the selection | R1-08 |
| R1-13 | Make the app accessible | US-05 | Every control works by keyboard, and contrast and target sizes meet the story | R1-10, R1-11, R1-12 |
| R1-14 | Save the view and support shareable links | US-06 | Views restore on reopening and from a copied link, and invalid values are handled | R1-10, R1-11 |
| R1-15 | Make the app installable, offline and protected by a content security policy | US-06 | It opens without a connection after one visit, and updates do not leave users on an old version | R1-01 |
| R1-16 | Trial the microphone using a small test page | US-15, US-16 | Accuracy and delay are measured on the learner's phone and computer through an amp, and added to [ADR-0008](../adr/0008-on-device-microphone-analysis.md) | R1-01; phone half needs R1-02 |
| R1-17 | Test the release | US-01 to US-07 | All acceptance criteria pass in Safari, Chrome, Edge and Firefox | R1-01 to R1-15, including offline use and links on a real phone |
| R1-19 | Simplify the controls into one bar and two panels, after learner feedback | US-05 | The learner confirms on their iPhone that the new layout is clearer | R1-12 |
| R1-18 | Learner review | US-01 to US-07 | The learner has used it in a real practice session, and feedback is added to the backlog | R1-17 |

## Notes
- R1-17: all criteria for US-01 to US-07 that can be automated pass in the Chromium, Firefox and WebKit engines. Still to do: Edge, through the first GitHub run after this change, and a last check of the live site in Safari on an iPhone.
- Pentatonic and blues scales appear across the whole neck in this release. Their positions come in release 2.
- The microphone trial is here because it is the biggest unknown. It does not hold up the rest of the release, but needs the learner and their guitar.
