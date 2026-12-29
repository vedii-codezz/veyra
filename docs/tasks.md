# Tasks

The earlier dashboard phases are in git history; that dashboard was replaced by the case file.

## Who Killed My Salary · 2026-12-29

- [x] Add `salaryCase()` with tests for the story's amounts, counts and receipts.
- [x] Port the approved preview to `/` and move the dashboard, unchanged, to `/dashboard`.
- [x] Install `three@0.170.0`, load the story fonts with `next/font`, add the story colour tokens and a tab icon.
- [x] Fix a preview bug: the accusation beat could render black because two camera poses started at zero.
- [ ] Check on a real phone (touch) and in Firefox and Safari.
- [x] Sound.

### Follow-up · 2026-12-29

- [x] Generated sound, off by default, with a keyboard-accessible switch.
- [x] Back from the dashboard returns to the last beat with the accusation made.
- [x] Lower render resolution after about a second of slow frames; stop drawing in a hidden tab.
- [ ] Listen to the sound on real speakers and headphones and tune the levels.
- [ ] Holding the photo back for a full second of silence on a fast scroll would change the animation; not done.

### Case file · branch `case-file`

- [x] Step 1: folder, tabs and case summary.
- [x] Step 2: evidence, suspects and timeline; old dashboard, boot screen, cursor, tour and unused packages removed; docs rewritten.
- [ ] Check the case file on a real phone, in Firefox and Safari, and with a screen reader.
