# Verification history

## Simplification · 2026-11-16

- Chrome compared the August demo at 1280px and 390px with baseline commit `5008a7c`. The comparison contains 20 screenshots. The 1280px initial state had 222 fewer counted text fragments, controls and visuals across the page and navigation.
- At both widths the updated dashboard fit the viewport, kept the ledger header sticky, filtered entries, opened and closed the four-slide tour, and updated the hero balance after entry. Add Transaction regained focus after submission, and reset restored the seed.
- The baseline logged a hydration error for a calculation dialog nested in a paragraph. It did not recur in the simplified view.
- The production build, ESLint, TypeScript, all nine finance tests, and the palette check passed. All 20 screenshot links and PNG widths in the report were verified.

## 2026-11-15

| Date | Check | Result | Evidence |
| --- | --- | --- | --- |
| 2026-11-15 | Source review, seed totals, documentation links and change scope | Source and documentation checked locally. | Workspace HEAD `94aaf1b`, `src/data/mockFinance.ts`, `src/lib/finance/index.ts`, relative-link check and Git status. |

## 2026-11-14

2026-11-14: Manual screen-recording audit of the deployed site.

**KNOWN ISSUES (not yet fixed)**

- Weekend insight says +31% but ₹2,420 vs ₹1,080 is about +124%. The story recap repeats +31%.
- Cash-Flow River shows liquid buffer ₹23,960 vs ₹17,920 elsewhere.
- Savings Rate slide shows benchmark 30% vs 18.9%, the delta renders "+-11.1%", and the copy claims outperformance.
- Micro-purchase insight claims 14 purchases under ₹300 (₹3,840, 6.5%) but none exist in the ledger. ₹3,840 is 5.0% of ₹77,080.
- Insight cards are labelled // 04, // 03, // 05 but the pager shows 01/04, 04/04, 02/04.
- Add Transaction clamps an overspend to ₹0 and 0.0% instead of a deficit state. It has no date field or Travel category.
- Spending Universe: the cursor badge covers bubble labels and the tooltip is clipped by neighbouring bubbles.
- Seed data: "Weekend Brunch" is dated Thursday 2026-08-20.

The card numbering above records the supplied deployment audit. The workspace source currently contains tags `04`, `05`, `02`, and `01` in array order. The deployed commit behind the recording is **Unknown / not implemented**.

## Phase 1

### Verification

| Date | Check | Result | Evidence |
| --- | --- | --- | --- |

## Phase 2

### Verification

| Date | Check | Result | Evidence |
| --- | --- | --- | --- |

## Phase 3

### Verification

| Date | Check | Result | Evidence |
| --- | --- | --- | --- |

## Phase 4

### Verification

| Date | Check | Result | Evidence |
| --- | --- | --- | --- |


## Phase 5 · 2026-11-15

`node scripts/check-palette.mjs` passed the contrast checks and the source scan for inline hex and RGB colors.

| Text | Background | Contrast |
| --- | --- | --- |
| `--text` | `--bg` | 15.20:1 |
| `--text` | `--surface` | 9.81:1 |
| `--text` | `--line` | 5.19:1 |
| `--text-secondary` | `--bg` | 10.12:1 |
| `--text-secondary` | `--surface` | 6.53:1 |
| `--text-muted` | `--bg` | 5.52:1 |
| `--bg` | `--text` | 15.20:1 |
| `--bg` | `--text-secondary` | 10.12:1 |
| `--bg` | `--text-muted` | 5.52:1 |
| `--danger` | `--bg` | 6.30:1 |
| `--warn` | `--bg` | 8.52:1 |

Tested combinations below 4.5:1 are unused for text: `--danger` on `--surface` (4.06:1), `--text-muted` on `--surface` (3.56:1), `--text-secondary` on `--line` (3.45:1), and `--bg` on `--line` (2.93:1).

The production build passed with network access for the existing Google Fonts. All seven finance tests passed, including the 90% warning threshold and the 100% breach boundary. The 1200 x 630 social PNG was verified.

## Preview follow-up · 2026-11-15

- Local production build passed. Generated HTML includes the social image alt, large Twitter card, hero tagline, and Baseline 50.
- Nine finance tests passed, including score reconciliation, river reconciliation, the signed benchmark delta, and the exact Flight to Mumbai scenario.
- In the local production UI, Air India suggested Travel. Adding INR 24,000 showed a deficit of INR 6,080, lowered the score from 77 to 43, and showed Travel at 480% with a Breached label. The entry survived reload and Reset demo data removed it.
- Keyboard checks opened the cash and micro-purchase help with Enter, closed it with Escape, and confirmed focus returned to Add Transaction after submit and Escape. The trajectory rendered the signed benchmark delta. The Motion toggle survived reload and the intro stayed dismissed.
- The palette script checks the supported foreground/background pairs. A rendered-style audit identified an active nav label using muted text on the surface (3.56:1). Active links now use headline text, which measures 9.81:1 on the surface and 15.20:1 on the active page-background highlight. The unused failing pairs are recorded above.


## Ink & Amber · 2026-11-15

The palette check passed for all 13 active text/background pairs. Ratios below are rounded to two decimal places.

| Text | Background | Contrast |
| --- | --- | --- |
| Text | Page / surface | 17.10:1 / 15.06:1 |
| Secondary | Page / surface | 11.70:1 / 10.30:1 |
| Muted | Page / surface | 5.93:1 / 5.22:1 |
| Accent | Page / surface | 10.55:1 / 9.29:1 |
| Page | Accent / text / secondary | 10.55:1 / 17.10:1 / 11.70:1 |
| Danger | Page | 5.79:1 |
| Warn | Page | 10.62:1 |

Page-colored text on the line token measured 1.71:1. Universe labels now use secondary or headline text on the surface. The line token is used for outlines and markers. The source scan passed for hardcoded hex, RGB, HSL and standard Tailwind colors outside the token definition. The social preview was verified at 1200 × 630 with page, title and accent pixels from the new palette.

Accent and warning have almost identical luminance. In grayscale, budget warnings retain the usage percentage, breaches retain the Breached label, and Attention and deficit states retain their status text and warning icon. This was checked against the component markup.

## Who Killed My Salary · 2026-12-29

Checked in headless Google Chrome on Linux with an Intel GPU, at 1280 × 720 and 390 × 844.

- `node --test src/lib/finance/*.test.mjs` (11 tests), `node scripts/check-palette.mjs`, `npm run lint` and `npm run build` passed. `.eslintrc.json` gained `"root": true` so a parent folder's config is not picked up.
- Reduced-motion screenshots of all 13 beats were compared with the preview, for all three accusations from beat 7 on. Beats 0–11 differed in at most 0.03% of pixels. Beat 12 differs because the new dashboard link moves the caption up; with captions hidden on both pages it differed by 0.000% at both sizes. The preview copy used for comparison had the camera-pose fix applied.
- Beats 8–12 could not be scrolled to before accusing. Each photo click, each button by keyboard, and "Accuse someone else" worked. Beat 7 stayed lit after 18 s idle with normal motion.
- With WebGL disabled all 13 captions and the dashboard link showed, with no buttons.
- In the dev server (Strict Mode), four round trips between `/` and `/dashboard` left one story canvas and one set of story listeners, and no draw calls on the dashboard from the story.
- No console errors. The dev server logs Next's "Skipping auto-scroll behavior" warning when moving to the dashboard, because its first element is the fixed header; it still opens at the top.
- Returning with the browser's Back button restores the scroll position but not the accusation, so the visitor lands on beat 7.
- In an emulated touch device the hint said "finger" and tapping the Food photo accused it.
- Not checked: a physical touch device, Firefox, Safari, frame rate on weaker hardware, screen reader output.

## Story sound, Back and slow devices · 2026-12-29

Checked in headless Google Chrome on Linux (Intel GPU) at 1280 × 720 and 390 × 844, on a production build.

- 15 tests (`node --test src/lib/finance/*.test.mjs src/components/case/*.test.mjs`), the palette check, lint and the production build passed.
- With the sound button hidden, all 13 beats and all three accusations differed from the previous build by 0.000% of pixels.
- Sound, measured through an analyser: off by default with no audio context; the switch works by mouse, Enter and Space; a remembered "on" stays silent until a click or key; suspended when the tab is hidden; every context closed on leaving for the dashboard; the thud, rustle, string and near silence each changed the level or their frequency band. Nobody has listened to it.
- Back returned to the last beat with the right suspect after each accusation, after Forward then Back, and after reloading the dashboard. A reload or fresh visit to the story started unaccused.
- Software WebGL at 2× density stepped 2240 → 1792 → 1433 → 1146 → 1024 px wide and did not climb back. The GPU stayed at full width at 1× and stepped once, to 1792 px, at 2×, where it averages about 26 ms a frame.
- The hidden tab was simulated by overriding `document.hidden`.
- A scroll that jumps straight past the photo can turn it over within the near silence, not after a full second of it.
- Not checked: how the sound feels, a real phone (including the iOS silent switch), Firefox, Safari, screen readers.


## Live site · 2026-12-29

Vercel project `veyra` (Hobby plan), connected to GitHub; a merge to `main` deploys to https://veyra-psi-eight.vercel.app.

Checked signed out in headless Google Chrome at 1280 × 720 and 390 × 844: `/` and `/dashboard` load; all three accusations; the sound switch; Back from the dashboard; adding a transaction, still listed after a reload; the preview image at its public address; no console errors.

Not checked: how a link preview renders in real chat or social apps, a real phone, Firefox, Safari, screen readers, how the sound feels.

## Case file · 2026-12-29 · branch `case-file`

Checked in headless Google Chrome on Linux at 1280 × 720 and 390 × 844, on a production build.

- 20 tests, the palette check, lint and the build passed after the old dashboard and its packages were removed. `next` and `three` did not change version.
- By mouse, touch (emulated) and keyboard at both sizes: every tab, adding, filtering and restoring evidence, the over-budget stamp, opening and closing records, and dragging, tapping and arrow keys on the timeline. No console errors, no sideways scroll, no motion under reduced motion.
- Two entries made on the live dashboard, copied into the local build, were listed and counted, and stayed saved after another was added.
- Back to the story kept the accusation, including after reloading a sheet. Jumping one, two or three entries forward showed the right sheet. Back and Forward between sheets did not reload.
- All 13 story beats match the previous build apart from the link's text on the last one.
- Found and fixed on the way: separate routes per sheet could leave a sheet on screen at `/` after quick Back presses; plain anchor links made Back reload the page.
- Not checked: a real phone, Firefox, Safari, screen readers.

## Case file fixes · 2026-12-29 · before merging `case-file`

Production build, headless Google Chrome on Linux, at 1280 × 720, 390 × 844 and 1920 × 1080.

- 22 tests, the palette check, lint and the build passed.
- Sheet, story and fast-Back checks passed with no console errors.
- The "Case closed" stamp touched no text at seven widths with five sets of entries. It had covered a score line whenever the points moved between columns.
- The folder and tabs sat at the same position on all four sheets, with scrollbars shown.
- Weekend and weekday extras are now divided by all 10 weekend days and 21 weekdays of August: ₹571 and ₹624 on the original entries.
- Not checked: a real phone, Firefox, Safari, screen readers.
