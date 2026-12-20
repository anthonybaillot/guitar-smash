# ADR-0013: Help that stays out of the way

- **Status:** Accepted. The learner approved the [mock-up](../mockups/help.html) on 2026-12-20.
- **Date:** 2026-12-20

## Context
After release 2, the learner found that a first-time user could miss much of what the app does. Each release adds controls, and release 4 will ask for the microphone, which needs explaining before the browser asks. The app has no tracking, so it cannot learn where people get stuck.

## Decision
- Offer a tour on the first visit, on one card that can be declined. The tour has no more than six steps, points at the real controls and can be skipped at any point.
- Give help one permanent home: a button in the header, or at the top of the View panel when the header is hidden.
- Give each panel an "About these" button, with an (i) symbol, that shows short notes. The learner pointed out that (i) alone may not say "information" to everyone. inside the panel, so the fretboard stays in view.
- Show tips in the existing message line, never in pop-ups. Each stays until dismissed or no longer relevant, then never returns.
- Keep all help text in one module, next to the names of the controls it describes, and test that every control has some.
- Remember on the device what has been seen, never in links. Use native dialogs for the welcome, tour and help, so focus and Escape work as people expect.
- Make every new or changed control include its help text before its task is done.

## Alternatives considered
- **A compulsory tour:** long tours are commonly skipped and soon forgotten, and it gets in the way of returning users.
- **Hover tooltips:** phones and tablets have no hover, and they hide what is underneath.
- **A separate help page:** takes the learner away from the fretboard they are asking about.
- **Wait until after release 3:** more controls to cover at once, and no habit of writing help as features are built.

## Consequences
- Help text must be kept up to date as controls change. Tests catch controls with none, but not out-of-date wording.
- First-use testing needs a fresh device or cleared storage, which the browser tests can do.
- Watching a real first-time user, such as the learner's daughter, remains the main way to find out whether it works.
