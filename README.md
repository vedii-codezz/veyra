# VEYRA

**Your money, in focus.**

**Live: https://veyra-psi-eight.vercel.app**

> VEYRA is an immersive personal finance and budget analysis platform that transforms financial data into an interactive visual experience. It helps users understand spending patterns, monitor budgets, explore cash flow, track savings, and discover actionable financial insights.

## Routes

- `/` — **Who Killed My Salary?**, a scroll story about August 2026 told in a torch-lit three.js room. You accuse a suspect and find out who did it. It always uses the August seed, never entries you add. Without WebGL the captions read as a plain page.
- `/dashboard` — the case file on August: a manila folder with four sheets, each with its own link (`#summary`, `#evidence`, `#suspects`, `#timeline`).

| Sheet | What it shows |
| --- | --- |
| Case summary | Money in, money gone, invested, still in the bank, and the VEYRA Score with what added and took away points. |
| Evidence | Every transaction, numbered. Filter by category, **Add evidence**, or **Restore the original file**, which deletes your own entries after asking. |
| Suspects | One record per budget, most used first, with its entries. A red stamp marks a budget that added entries push over. |
| Timeline | August as a line: what had been spent by any day, what was bought on it, and margin notes. |

Every figure comes from the finance store, so added entries change all four. They are saved in your browser only.

The story was ported from the approved preview in [docs/reference](docs/reference/who-killed-my-salary/README.md). The scene is [src/components/case/room.ts](src/components/case/room.ts); its figures come from `salaryCase()` in [the finance module](src/lib/finance/index.ts). Account 0095 is an invented story clue.

Sound is off until you turn it on with the button in the top corner; the choice is remembered. It is all generated with Web Audio. Back from the dashboard returns to the last beat with the same suspect accused, for the current tab; a fresh visit or reload starts again. On a slow device the render resolution steps down and stays down.

The link preview is [public/veyra-social.jpg](public/veyra-social.jpg), a capture of the opening scene with the title over it. Share links use Vercel's production address (`VERCEL_PROJECT_PRODUCTION_URL`), set in [src/app/layout.tsx](src/app/layout.tsx).

## Tech Stack

Next.js (App Router, TypeScript), Zustand, three.js for the story, CSS modules. Tailwind supplies only the base reset.

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Case study: reconciling the August demo

The first version's sections used their own totals and examples. Both pages now derive from one ledger. The original sample also bundled small charges into larger purchases: splitting ₹3,840 out of those bundles gave the small-buys figure real ledger rows while keeping every category total and the ₹17,920 left in the bank.

## The figures

Both pages derive from one ledger in [the finance module](src/lib/finance/index.ts). Each entry has an ID, date in August 2026, title, payee, positive rupee amount, category and type. Budgets and the 30% retention target are demo settings.

| Figure | Calculation |
| --- | --- |
| Money in, money gone, invested | Sums of income, expense and investment entries. |
| Still in the bank | Money in less money gone and invested. |
| Budget used | A category's spending and investing divided by its budget. From 90% it is close to the limit; above 100% it is over. Investments is a target, not a limit. |
| Extra spending | Expenses outside housing, transport and health that are neither one-off nor recurring. |
| Weekends and weekdays | Extra spending per weekend day and per weekday, up to the latest regular expense. |
| Small buys | Expenses under ₹300. |
| Food pace | Regular food spending per day so far, times 31. |

The score starts at **50**: reference points of 25 for money kept, 10 for budgets, and 7.5 each for extra spending and investing. Each earns up to 35, 25, 20 and 20 points, and adds or takes away the difference from its reference.

Run the checks with Node 22.18 or later:

```bash
node --test src/lib/finance/finance.test.mjs src/components/case/timing.test.mjs
node scripts/check-palette.mjs
```
