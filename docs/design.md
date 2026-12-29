# Design

## Colour

[Global CSS](../src/app/globals.css) holds every colour; [check-palette.mjs](../scripts/check-palette.mjs) checks the text pairs for AA contrast and that no other file names a colour.

The `--case-*` tokens serve both pages. The story uses `bg`, `ink`, `card`, `red` and `hint` for its HTML and the rest to paint photos, receipts and the envelope. The case file reuses them: `ink` for the sheets, `card-text` for type, `folder` for the manila, `moon` for the light on the desk. `--bg` and `--text` are the base page colours.

Red means string, stamps and over budget. Nothing else.

## Type

Courier Prime for typed text and figures, with tabular numbers. Covered By Your Grace only for short handwritten notes. Both load through `next/font` in [fonts.ts](../src/components/case/fonts.ts).

## Case file

A manila folder open on a dark desk under one warm lamp, with a little cold moonlight at the edges. The lamp and moon fall on the desk and cover, not on the sheet or tabs, so text reads the same from top to bottom. Layered sheets and slight rotation give depth; rows of figures stay straight. Long sheets scroll, and tilt less so their feet do not swing out.

- 1000px and wider: cover, sheet, tabs down the side (the tabs stay in view).
- 700–999px: the cover is dropped.
- Under 700px: the sheet fills the width and the tabs sit along the bottom.

Motion is small: a sheet slides out, new evidence slides into the log, a stamp lands. All of it stops under `prefers-reduced-motion`.

The story's look is fixed by the approved preview in [reference](reference/who-killed-my-salary/README.md); light levels, camera poses and materials are in [room.ts](../src/components/case/room.ts).
