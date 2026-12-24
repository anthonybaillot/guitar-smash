# Release 5 backlog: practise and test

**Outcome:** the learner can practise hands-free and find out what they really know.

Progress is tracked in the [checklist](../checklist.md). Full acceptance criteria are in the [user stories](../user-stories.md).

Every task that adds or changes a control is only done when its help text is written or updated (US-22).

| ID | Task | Stories | Done when | Depends on |
|---|---|---|---|---|
| R5-01 | Build the guided exercise logic | US-17 | Tests cover right notes, wrong notes, repeated notes and finishing | Release 3 |
| R5-02 | Add the guided practice screen | US-17 | It shows the next scale or arpeggio note and advances when that note is played | R5-01 |
| R5-03 | Show results after an exercise | US-17 | Missed notes are shown on the fretboard | R5-02 |
| R5-04 | Build the quiz logic and screen | US-18 | Questions can be limited to the current key and answered by tapping | Release 2 |
| R5-05 | Add "find the note" questions | US-18 | Any correct location is accepted | R5-04 |
| R5-06 | Add "name the interval" questions | US-18 | Intervals are measured from the root shown | R5-04 |
| R5-07 | Add "where does this mode start?" questions | US-18 | Low E string frets an octave apart are both accepted | R5-04 |
| R5-08 | Test the release | US-17, US-18 | All acceptance criteria pass, with quizzes working without a microphone | R5-01 to R5-07 |
| R5-09 | Learner review | US-17, US-18 | The learner has used it in practice, and feedback is added to the backlog | R5-08 |
