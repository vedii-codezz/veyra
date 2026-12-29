# Architecture

VEYRA is a Next.js App Router site with two static pages. Both read [the finance module](../src/lib/finance/index.ts); neither has a server, database or API.

[Root layout](../src/app/layout.tsx) sets the metadata, link preview and base styles. [fonts.ts](../src/components/case/fonts.ts) holds the two fonts both pages use.

## The story (`/`)

[The home page](../src/app/page.tsx) computes `salaryCase()` from the seed and renders [CaseStory](../src/components/case/CaseStory.tsx), whose captions and buttons are HTML. [room.ts](../src/components/case/room.ts) draws the three.js room behind them, drives caption visibility and accusation state through DOM attributes, and returns a cleanup function. [sound.ts](../src/components/case/sound.ts) generates the audio and [timing.ts](../src/components/case/timing.ts) decides when a one-shot sound is due and when to lower the render resolution. The accused is kept in `sessionStorage` (`veyra-case-accused`) and restored only after Back or Forward; the sound choice is kept in `localStorage` (`veyra-case-sound`).

## The case file (`/dashboard`)

[CaseFile](../src/components/casefile/CaseFile.tsx) is the folder, cover and tabs, and shows one of four sheets according to the URL fragment. It loads saved entries whichever sheet is opened first.

```mermaid
flowchart LR
  Seed["Seed ledger"] --> Store["Finance store"]
  Saved["localStorage"] <--> Store
  Store --> Summary
  Store --> Evidence
  Store --> Suspects
  Store --> Timeline
  Evidence -->|add, restore| Store
```

The sheets are fragments of one page, not routes, so moving between them loads nothing. Links to them go through `history.pushState`, which records each entry as Next's own. A plain anchor does not: Back would reload the page, or from the story change the address and leave the story on screen.

| Module | Responsibility |
| --- | --- |
| `casefile/Summary` | The typed report and score. |
| `casefile/Evidence`, `EvidenceForm` | The numbered log, filter, add and restore dialogs. |
| `casefile/Suspects` | One record per budget. |
| `casefile/Timeline` | A native range input over the month, the day's purchases and margin notes. |
| `casefile/Modal`, `Sheet`, `Pinned`, `format` | The native dialog, a sheet's heading, the cover's evidence, and money and date formats. |
| `store/finance` | The ledger, derived metrics and saving. |
