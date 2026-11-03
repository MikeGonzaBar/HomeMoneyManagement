# UX Remediation Plan — audit of 2026-11-03

_Last updated: 2026-11-03 · Current phase: 0 · Status: not started_

This file **is** the plan and the registry of its progress. It records the audit's
findings, the verified root cause of each one (with `file:line`), the fix, and how to
prove the fix worked. Read it in full before starting a phase; update it before ending
one.

## Protocol

1. **Before a phase:** read this file in full. If this file and the code disagree, trust
   the code and correct this file.
2. Do the phase. Every phase is a separate commit with its own verification.
3. **Before ending a phase:** flip its status, append a progress-log entry (files +
   verification + leftovers), update the header.
4. A phase is not done while `npm run build`, the `.check.mjs` suite, or the live check
   in its *Acceptance* row is failing.

Status key: ☐ not started · ◐ in progress · ✅ done · ⊘ deliberately skipped

---

## Scope

Two inputs, one backlog:

- **The audit** (`UX-001 … UX-012` below) — financial trust, data states, layout, copy.
- **Two live comments from the same session** (`LIVE-1`, `LIVE-2`) — the top nav clips
  with no way to scroll to the hidden items, and institution groups sit too close
  together with no way to collapse a bank.

Already fixed before this plan, **not** to be re-opened: `UX-002` (dedicated upload
page), `UX-006` (Reset Filters clears the search), and the native date inputs (now
Vuetify's `VDatePicker` behind `components/DateField.vue`).

---

## Verified facts (do not re-derive)

| # | Claim | Evidence |
|---|---|---|
| F1 | Two net-worth formulas exist and disagree on a card with no limit: the API returns `-total`, the UI returns `0` | `API/account/models.py:154-160` vs `UI/.../services/accountGroups.ts:70-79` |
| F2 | Account-type normalisation also differs: the API strips only `' Account'` and compares case-sensitively; the UI strips `Account|Card` and lowercases | `API/account/models.py:130-145` vs `accountGroups.ts:51-53` |
| F3 | Reports reuses the same backend sum, so its number differs from the Dashboard only through F1/F2, not through the date range | `API/reports/views.py:225-226`, `:389` |
| F4 | `net_worth_change` is really "income − expense of the selected range", not a change in net worth | `API/reports/views.py:229`, `:390`; `_period_summary` at `:54-86` |
| F5 | The "Net worth / Cumulative performance" sparkline plots monthly `income − expense` | `Reports.script.ts:167-183`, `Reports.vue:132-151` |
| F6 | While analytics is null the Reports page prints `$0` for net worth and `$0` for the KPI tiles | `Reports.script.ts:161-166` (`?? 0`), `Reports.vue:136`; `kpiCards` returns `[]` at `:112` |
| F7 | Zero income yields `100` from `spendingPercent`, a full **green** bar and the aria-label "100% of monthly income spent" | `DashboardKpis.vue:76-81`, bar colours `:196-210` |
| F8 | Dashboard "Card debt" skips cards whose `credit_limit <= 0` entirely — not even counted | `accountGroups.ts:170-177` |
| F9 | The editor computes "Used credit" from the live form with `toMoneyNumber(null) === 0`, so a limit-less card shows `max(0, -total)` | `AccountDialog.vue:208-212`, `services/money.ts:1-4` |
| F10 | `money.ts` contains only `toMoneyNumber`; `formatMoney` is duplicated 6×, four of which render `$-1.00` instead of `-$1.00` | `Accounts.vue:351-356`, `AccountSummary.vue:293-295`, `AccountDialog.vue:334-339`, `Statements.vue:682-687`, vs `DashboardKpis.vue:84-96` |
| F11 | Budget "Spent" is the overall budget's all-category spend when an overall budget exists, else the sum of category budgets' spend | `Budgets.vue:164-167`; `API/budgets/views.py:54-82`, `:115-118` |
| F12 | The desktop nav is shown at ≥1024px, scrolls horizontally, and its scrollbar is hidden — no visible affordance | `AppHeader.vue:16` (`hidden lg:flex lg:overflow-x-auto`), `:97-103` (`scrollbar-width: none`) |
| F13 | Institution groups are separated by a Tailwind `gap-6` (24px); there is no `.accounts-group` class | `Accounts.vue:80-82`, CSS `:439-446` |
| F14 | The card separator `.accounts-card + .accounts-card` (margin 24px + top border) is unscoped, so it also applies in grid view | `Accounts.vue:501-504` |
| F15 | The Transactions empty state is a `<tr>` inside the table, which has `min-width: 42rem` below 1024px — the message can sit off-screen | `Transactions.vue:156-166`, `App.vue:762-773` |
| F16 | The upload UI shows no processing/privacy disclosure; Gemini is named only in the Help Center | `BankStatementUpload.vue:24-32`, `StatementUpload.vue:9`, `HelpCenter.vue:36,42` |
| F17 | `/help` renders two footers: one global, one local | `App.vue:9`, `HelpCenter.vue:116` |
| F18 | The dashboard search input has no accessible name (placeholder only) | `MainPage.vue:93-95` |
| F19 | Every row's edit/delete button has the same label ("Edit transaction", "Delete transaction") | `Transactions.vue:137-153` |
| F20 | Both transaction dialogs are `persistent`, so Escape cannot close them and nothing else handles it | `TransactionDialog.vue:4,113`; no `keydown.esc` in `src/` |
| F21 | "View Category Breakdown" leaves Reports for the dashboard | `Reports.vue:207` (`$router.push('/')`) |
| F22 | Recurring's `frequency`/`interval` are absent from `isFormValid`, and a rejected save shows no message | `Recurring.vue:214-220`, `:290-299` |

---

## Cross-cutting decisions

These are decided once here so the phases do not invent local answers.

**D1 — One net-worth rule, computed once.**

| Account kind | Contribution to net worth |
|---|---|
| Checking, savings, cash, investment, retirement | `total` |
| Credit card with `credit_limit > 0` | `total − credit_limit` (available minus limit) |
| Credit card without a limit | `total` (a negative balance is the debt) |
| Loan, mortgage | `−total` (`total` is the amount owed) |

The backend implements it (`Account.net_worth_value`) and **exports it in the account
payload**; the UI prefers that value and keeps a mirrored fallback only for the
`.check.mjs` fixtures. Dashboard, Reports and Accounts then read the same number.

**D2 — "No credit limit" is a state, not a zero.** Any surface that would print a
credit figure for a limit-less card says so in words and offers the one action that
fixes it (open the account editor).

**D3 — One money formatter.** `formatMoney` lives in `services/money.ts`, renders
`-$1,234.50` (sign before the symbol) with 2 decimals, and every view uses it. Zero
decimals survive only on chart axis ticks.

**D4 — One async state contract per page:** `loading` (no data yet) → `ready` |
`error` (message + Retry) | `ready` + empty (message + next action). Money is never
rendered from `null` as `0`. A failed refresh keeps the last good data behind a
"stale" label.

**D5 — Layout:** the nav must always offer a visible way to reach every item at any
width; nothing financial may be clipped by a scroll container on a phone.

**D6 — Groups collapse, they do not disappear.** Collapsing is a per-browser
preference (`localStorage`), default expanded, and a collapsed group still shows its
name, account count and subtotal.

---

## Phases

| # | Phase | Issues | Status | Effort |
|---|---|---|---|---|
| 0 | Guardrails: rules, shared helpers, fixtures | D1–D6 | ☐ | S |
| 1 | One net worth everywhere | UX-001 | ☐ | M |
| 2 | Credit cards tell the truth | UX-005 | ☐ | M |
| 3 | The monthly meter stops lying | UX-004 | ☐ | S |
| 4 | Loading, error, empty, zero are four states | UX-011 | ☐ | L |
| 5 | Nav, phone tables, bank groups | UI-010, UI-012, LIVE-1, LIVE-2 | ☐ | L |
| 6 | Copy and workflow clarity | UX-003, UX-007, UX-008, UX-009 | ☐ | M |
| 7 | Formatting and accessibility | money, F17–F20 | ☐ | M |

Order is deliberate: **numbers first** (a wrong total poisons every other judgment),
then **states** (so a user can tell "no data" from "broken"), then **layout**, then
**copy**, then **polish**. Every phase is shippable on its own.

---

## Phase 0 — Guardrails

**Goal:** write down the rules and build the two shared helpers the later phases need,
so no phase invents its own.

**Changes**

1. `docs/ux-remediation-plan.md` — this file, committed.
2. `UI/.../services/money.ts` — add `formatMoney(value)` and
   `formatSignedMoney(value)` (D3). Keep `toMoneyNumber`.
3. `UI/.../services/money.check.mjs` — assert: `0 → $0.00`, `-1234.5 → -$1,234.50`,
   `1234.5 → $1,234.50`, `null/undefined/'abc' → $0.00`, and that no output contains
   `$-`.
4. `API/account/models.py` — add `normalize_account_type(value)` and route
   `is_credit_card` / `is_liability` through it. Add the D1 table to
   `net_worth_value`'s docstring.
5. `UI/.../services/accountGroups.ts` — `normalizeType` keeps the same output but is
   documented as the mirror of `normalize_account_type`.
6. Reproduce fixtures, so every later phase has a real case to look at:
   - user 16 already has `Mi Credito Hey` (Credit Card, **no limit**, `total = 0`);
   - a test-only account with `total = -2228.64` and no limit (API test fixture only,
     never the live DB).

**Acceptance:** `node --experimental-strip-types src/services/money.check.mjs` passes;
`python manage.py test account` still passes; no view is touched yet.

**Risk:** none — additive.

---

## Phase 1 — One net worth everywhere (UX-001)

**Problem.** Dashboard said `$434,192.39`, Reports said `≈$453,595` for the same
account set. Users cannot tell which is their household position.

**Root cause.** F1 + F2. The API's `net_worth_value` falls into `elif self.is_liability`
when `credit_limit` is falsy and returns `-total`; with the real debt convention
(`total` negative when owed) that **adds** debt to net worth. The UI's mirror returns
`0` for the same card. Two rules, two answers, and neither is stated anywhere.

**Changes**

1. `API/account/models.py`
   - `net_worth_value`: implement D1 exactly. For a credit card without a limit return
     `self.total` (not `-self.total`); for a loan/mortgage keep `-self.total`.
   - Keep `is_credit_card` / `is_liability` on the shared normaliser (Phase 0).
2. `API/account/views.py` `_account_payload` — add `"net_worth_value": str(account.net_worth_value)`
   next to `total` so the client never recomputes it.
3. `UI/.../services/accountGroups.ts` `netWorthContribution` — return
   `toMoneyNumber(account.net_worth_value)` when the field is present; otherwise apply
   the D1 table (fallback for fixtures and for an older API).
4. `UI/.../services/accountGroups.check.mjs` — extend with the D1 table: card with
   limit, card without limit and negative balance, card without limit and positive
   balance, loan, savings, and a lowercase type string.
5. `API/reports/views.py` — drop `getattr(a, "net_worth_value", a.total)` (the property
   always exists); sum the property directly.
6. **Stop the second meaning:** rename the Reports badge (F4) to what it measures.
   `Reports.vue:143` → "Net savings this period"; `Reports.script.ts` keeps
   `net_worth_change` as the API field name but the label no longer claims a net-worth
   change. Relabel the sparkline card (F5) from "Net worth / Cumulative performance" to
   "Monthly net savings".
7. `API/account/tests.py` — new `NetWorthTests`: one test per D1 row, plus a
   cross-check that the sum of `_account_payload(...)["net_worth_value"]` equals the
   `reports/analytics` `net_worth` for the same user.

**Acceptance**

- `python manage.py test account reports` green, including the new tests.
- Live, for user 16: the Accounts header total, the sum of group subtotals, the
  Dashboard net worth and the Reports net worth are the same string.
- `accountGroups.check.mjs` passes.

**Risk:** changing `net_worth_value` for limit-less cards changes historical numbers
(user 14's $434k figure moves). That is the point — but call it out in the commit
message so the number change is explainable.

---

## Phase 2 — Credit cards tell the truth (UX-005)

**Problem.** Dashboard "Card debt $0" while the editor for the same card said "Used
credit $9,920.14" and "available credit" was negative.

**Root cause.** F8 (dashboard skips limit-less cards) + F9 (editor computes against a
limit of zero) + F1 (a third rule on the backend). Three surfaces, three answers.

**Changes**

1. `accountGroups.ts` `cardDebt()` — for a card with no limit count
   `used += max(0, -total)` and increment a new `withoutLimit` counter instead of
   skipping it. Keep `cards` counting every credit account.
2. `DashboardKpis.vue` — the card-debt tile shows `N cards without a limit` when
   `withoutLimit > 0`, as a link to `/accounts`. Copy changes from "Card debt" to
   "Card debt" + sub-line, not a second number.
3. `AccountDialog.vue` — when `credit_limit` is empty: hide the "Used credit" alert,
   show an info alert "No credit limit set. Utilization and available credit can't be
   calculated — add the limit to track them." The `usedCredit` computed returns
   `null`, not `0`.
4. `Accounts.vue` + `AccountSummary.vue` — a credit card without a limit shows
   `BALANCE` (its real balance) instead of `AVAILABLE CREDIT $0.00`, and no
   utilization bar.
5. `accountGroups.check.mjs` — new cases: limit-less card in debt, limit-less card in
   credit, card with limit, card exactly at limit.

**Acceptance**

- User 16's card: dashboard card debt equals `max(0, -total)`, the tile says
  "1 card without a limit", the editor shows the info alert, and the Accounts row
  reads `BALANCE`.
- No surface prints "AVAILABLE CREDIT $0.00" for a card with no limit.

**Risk:** the dashboard "Card debt" number can jump up when a user has an unconfigured
card in debt. That is the correction, and the sub-line explains it.

---

## Phase 3 — The monthly meter stops lying (UX-004)

**Problem.** Income `$0`, spending `$2,227.44`, a **full green** bar, aria-label
"100% of monthly income spent". Green + 100% reads as "you are doing fine".

**Root cause.** F7 — `if (income <= 0) return expense > 0 ? 100 : 0`, and the fill is
hard-coded green.

**Changes**

1. Extract the decision into a pure helper `services/dashboardFlow.ts`:
   `flowState({ income, expense })` → `{ kind: 'no-income' | 'no-activity' | 'under' | 'over', percent, label, tone }`.
   - `income <= 0 && expense <= 0` → `no-activity`, label "No activity this month".
   - `income <= 0 && expense > 0` → `no-income`, label "No income recorded this month",
     `percent = null`, `tone = 'neutral'`.
   - `expense > income` → `over`, label "`$X` over income", `tone = 'bad'`, bar capped
     at 100 with the overflow shown as a text line.
   - otherwise `under`, `tone = 'good'`.
2. `DashboardKpis.vue` — render the label instead of the hard-coded "Left this month"
   when the state is `no-income`/`over`; bar colour from `tone`; the aria-label comes
   from `label`, never a fabricated percentage.
3. `services/dashboardFlow.check.mjs` — one assert per branch, including
   `income: 0, expense: 0`.

**Acceptance**

- With income 0 and expenses > 0 the dashboard says "No income recorded this month"
  plus the net outflow, the bar is neutral, and the accessible name contains no "%".
- With income 5,000 / expense 2,000 the bar is green at 40%.

**Risk:** none; the "over" state is new copy, not new maths.

---

## Phase 4 — Loading, error, empty, zero are four states (UX-011)

**Problem.** After a reload the dashboard stayed on "Loading your dashboard"; Reports
showed `$0` and empty charts; later Transactions showed "No transactions found" while
35 records existed. Users cannot tell waiting from failure from genuinely empty.

**Root cause.** F6 plus a general pattern: every fetch is `axios.get(...).then(...).catch(console.error)`
with no state flag, and the templates read `analytics?.net_worth ?? 0`.

**Changes**

1. `services/api.ts` — set a bounded `timeout` (20s) on the shared instance so a hung
   request becomes an error instead of an eternal spinner.
2. New `services/asyncState.ts` with a tiny contract:
   `type PageState<T> = { status: 'loading' | 'ready' | 'error'; data: T | null; error: string }`
   plus `begin()`, `succeed(data)`, `fail(error)` reducers, and `isEmpty()`.
   `asyncState.check.mjs` covers the transitions (loading→ready, loading→error,
   ready→error keeps the old data, error→loading→ready).
3. Apply to **MainPage (dashboard), Reports, Transactions, Budgets, Accounts,
   Statements**:
   - never render a money figure while `data === null`;
   - `error` renders one card: the message + `Retry` (same request), and a hint that
     the data is not lost;
   - a failed refresh after a success keeps the old data with a "Showing last loaded
     data · Retry" chip;
   - empty is only claimed when `status === 'ready'` and the collection is empty.
4. Reports specifically: `netWorth`/`netWorthChange` become `null`-aware (no `?? 0`),
   the header renders a skeleton, and the KPI/chart cards render only when
   `status === 'ready'`.
5. Dashboard specifically: a 20s timeout plus Retry replaces the permanent
   "Loading your dashboard" (the audit's stuck state).

**Acceptance**

- Stop the API container, reload each page: every page shows the error card with a
  working Retry, no `$0.00`, no empty table.
- Start it, press Retry: the page recovers without a reload.
- Throttle to 3G: skeletons, not zeros.

**Risk:** touching six views at once. Mitigation: one commit per view, each verified
live before the next.

---

## Phase 5 — Nav, phone tables, bank groups (UI-010, UI-012, LIVE-1, LIVE-2)

### 5a — Nav: every item reachable, visibly (UI-010, LIVE-1)

**Problem.** At 1050px the nav clips (`Dashboard` and `Accounts` cut off) and, because
the scrollbar is hidden, nothing tells the user the row scrolls.

**Root cause.** F12 — `lg:overflow-x-auto` with `scrollbar-width: none`, no fades, no
arrows, no scroll-on-focus.

**Changes** (`AppHeader.vue`)

1. Keep the scroll container; add overflow affordance:
   - left/right chevron buttons rendered **only** when
     `scrollWidth > clientWidth` (measured with a `ResizeObserver` on the nav and on
     `window.resize`), scrolling by one pill width;
   - a mask fade on the edge(s) that still have content;
   - re-enable a thin scrollbar inside the pill (`scrollbar-width: thin`, styled for
     both themes) instead of hiding it.
2. Keyboard: when a nav link receives focus, `scrollIntoView({ inline: 'nearest' })`
   so Tab never lands on an invisible link.
3. Fit more at `lg`: `px-3` pills and `gap-0.5` below `xl`, `px-4` above.
4. The compact (`< details >`) menu keeps its current breakpoint at `<1024px`; no
   change to the mobile path.

**Acceptance:** at 1024, 1050, 1100 and 1280 CSS px every nav item is reachable with
the mouse (arrows/scroll) and with Tab (focus scrolls into view); at 1024 the arrows
are visible; at 1440 they are gone.

### 5b — Phone tables (UI-012)

**Problem.** At 390×844 the Transactions table is 672px wide and the "No transactions
found" message is centred inside it, half off-screen.

**Root cause.** F15.

**Changes** (`Transactions.vue`)

1. Move the empty state out of `<tbody>` into a sibling `<div>` under the card, so it
   is viewport-width and never inherits the table's `min-width`.
2. Hide `Category` and `Account` below `sm` (`hidden sm:table-cell`); keep Date,
   Description, Amount, Actions. The `colspan` of the remaining empty row (if any)
   becomes 4.
3. Keep the horizontal scroll for the remaining columns; no card layout in this phase
   (see *Not planned*).

**Acceptance:** at 390px the empty message and the Retry/Reset action are fully visible
without horizontal scrolling, and a populated table shows Date/Description/Amount/
Actions with no clipped text.

### 5c — Bank groups: spacing and collapse (LIVE-2)

**Problem.** "Between accounts they are too close… add space between banks and an
option to minimize banks."

**Root cause.** F13 (24px gap, no group class) and F14 (the card separator leaks into
grid view).

**Changes** (`Accounts.vue`)

1. Wrapper `gap-6` → `gap-8`; add an `.accounts-group` class on each `<section>` so
   the spacing is nameable in CSS instead of living only in a utility.
2. Scope `.accounts-card + .accounts-card` to `.accounts-list` (fixes the stray
   top border in grid view).
3. Collapsible groups (D6):
   - the institution name + `N accounts · types` becomes a `<button>` with
     `aria-expanded` / `aria-controls`; the `Add` button and the subtotal stay
     outside it;
   - chevron rotates; collapsed body is `v-show`, so the DOM (and the search filter)
     still sees the cards;
   - state persists in `localStorage['bb.accounts.collapsed']` (array of group keys),
     default expanded, and is pruned when a group disappears;
   - toolbar gets `Collapse all` / `Expand all` **only** when more than one group is
     visible;
   - collapsed header still shows the subtotal, so a minimised bank still answers
     "how much is in it".
4. The same collapse applies to the dashboard's "My Accounts" summary only if it uses
   the same group component — it does not, so it is **out of scope** here.

**Acceptance:** groups are 32px apart; grid view has no separator lines; collapsing a
bank hides its cards, keeps the subtotal visible, survives a reload, and works with
the keyboard (`Enter`/`Space` on the header button).

---

## Phase 6 — Copy and workflow clarity (UX-003, UX-007, UX-008, UX-009)

### 6a — Category breakdown stays in context (UX-003)

**Problem.** "View Category Breakdown" navigates to `/`, losing the report the user was
reading.

**Root cause.** F21.

**Change.** Make the button scroll to and focus the existing
"Spending by Category Over Time" card on the same page (a `ref` + `scrollIntoView` +
`tabindex="-1"`), keeping the active date range. Remove the router push.

**Acceptance:** pressing the button keeps `/reports` and the selected range, and moves
focus to the breakdown card (screen readers announce it).

### 6b — Disclose external processing at upload (UX-007)

**Problem.** The upload page never says the PDF leaves the machine; Gemini is only in
the Help Center.

**Root cause.** F16.

**Changes** (`StatementUpload.vue` / `BankStatementUpload.vue`)

1. Under the file input, one sentence: "Your PDF is sent to Google Gemini for
   extraction. Nothing is saved until you review it." with a link to `/privacy`.
2. Keep the manual-entry path visible beside the uploader ("or add transactions
   manually") so the disclosure is a choice, not a wall.

**Acceptance:** the sentence is visible before a file is selected, at 390px and
desktop, in both themes; the link opens the privacy policy.

### 6c — Budget scope (UX-008)

**Problem.** "Spent $0" with no November budgets, while November expenses exist
elsewhere.

**Root cause.** F11 — the tile silently switches between "all spending" and "budgeted
categories only".

**Changes** (`Budgets.vue`)

1. Label the tile by what it measures: "Spent (all categories)" when an overall budget
   exists, "Spent (budgeted categories)" otherwise; the same wording on the row.
2. Empty state: "No budgets set for November — spending is $X across N categories.
   Create a budget to track it." (with the create action).
3. Do not sum an `overall` row plus category rows in one total; the total comes from
   one scope only (already true — make it explicit in the computed and comment why).

**Acceptance:** with no budgets, the page says spending exists and offers to create a
budget; the "Spent" number never changes meaning when an overall budget is added
without a copy change.

### 6d — Recurring cadence (UX-009)

**Problem.** "Frequency: monthly" + "Interval: 1" with no schedule preview, and Save
enabled for invalid intervals that the API then rejects silently.

**Root cause.** F22.

**Changes** (`Recurring.vue`)

1. Live preview under the fields: "Every 2 months · next on Dec 1, 2026", derived from
   `frequency`, `interval`, `start_date`; the table's schedule column reuses the same
   helper (`services/recurringSchedule.ts` + `.check.mjs` for daily/weekly/monthly/
   yearly and month-end start dates).
2. `isFormValid` includes `Number(interval) >= 1` and a non-blank title.
3. `saveRule` gets a `catch` that surfaces the API message inline (`errorMessages`),
   so a 400 is never silent.

**Acceptance:** interval 0 disables Save; interval 2 shows "Every 2 months"; a forced
400 shows the server message in the dialog.

---

## Phase 7 — Formatting and accessibility

### 7a — Money formatting (F10)

Replace the six local `formatMoney` implementations with `services/money.ts`; replace
`${{ Number(x).toFixed(2) }}` in `ImportReview.vue:424,515` and `PieChart.vue:266`.
`money.check.mjs` (Phase 0) is the guard. Every money string renders `-$1,234.50`,
never `$-1,234.50`, and always 2 decimals outside chart axes.

**Acceptance:** `grep -rn '\$-' src/` returns no rendered money; a negative balance on
the Accounts page reads `-$1.00`.

### 7b — Accessibility fixes

| Fix | File | Change |
|---|---|---|
| Dashboard search has no name | `MainPage.vue:93` | `aria-label="Search accounts"` (matches the Transactions input) |
| Repeated row actions | `Transactions.vue:137-153` | include the row: `` `Edit ${t.title} on ${formatCalendarDate(t.date)}` `` |
| Escape cannot close dialogs | `TransactionDialog.vue:4,113` | the form dialog **keeps** `persistent` (so a stray outside click cannot discard a half-typed transaction) and gains an explicit `@keydown.esc` that runs the same close path as Cancel; the delete confirm simply drops `persistent` |
| Two footers on `/help` | `HelpCenter.vue:116` | delete the local `<AppFooter />`; `App.vue` already renders it |
| Table `colspan` after 5b | `Transactions.vue` | keep the empty row's colspan equal to the visible column count |

**Acceptance:** axe/ARIA spot check — one `<footer>` on `/help`; the search input has a
name; row buttons differ per row; Escape closes the transaction dialog and returns
focus to the "New Transaction" button.

---

## Verification matrix (run before closing each phase)

| Check | Command | Pass |
|---|---|---|
| Types + build + budget | `npm run build` in `UI/home-money-management` | exit 0, "All N budgeted assets within budget" |
| Service checks | `node --experimental-strip-types src/services/<name>.check.mjs` | all PASS |
| API tests | `docker compose run --rm --no-deps money-management-api python manage.py test` | 0 failures |
| Live desktop | 1440 / 1280 / 1050 / 1024 px | no clipped controls, no clipped text |
| Live phone | 390 × 844 | no horizontal scroll on the page; table scrolls only its own body |
| Dark theme | toggle twice | every new surface readable |
| Console | after each navigation | 0 errors, 0 warnings |

Bundle note: every UI change needs `docker compose up -d --build money-management-ui`
(the image compiles from source) and a hard reload; compare
`document.querySelector('script[src]').src` with the asset name inside the container
before trusting a screenshot.

---

## Out of scope (name it, do not build it)

- **Mobile transaction cards** (UI-012 Option B) — the table with hidden columns is
  enough until someone asks for it.
- **Currency selection / locale switching** — the app is MXN/USD-formatted with `$`
  only; adding a currency model is a data-model change, not a UX fix.
- **Traceable totals** ("open the accounts behind this number", audit rank 10) — the
  single-rule fix in Phase 1 removes the disagreement; drill-down is a feature.
- **Full screen-reader / contrast audit** — the audit itself marks this provisional.
- **Dashboard "My Accounts" collapse** — the dashboard summary is not the Accounts
  page; revisit only if the collapsed state is requested there too.

---

## Risks

| Risk | Phase | Mitigation |
|---|---|---|
| Historical net-worth numbers change for existing users | 1 | explain the rule change in the commit; tests pin every row of D1 |
| Six views touched at once | 4 | one commit and one live check per view |
| Collapse state keyed by institution name breaks on rename | 5c | prune unknown keys on load; a renamed bank simply starts expanded |
| Removing `persistent` lets an accidental click discard a half-typed transaction | 7b | the form keeps `persistent` and handles Esc itself, so only the explicit key closes it |

---

## Progress log

_(newest last)_

| Date | Phase | Files | Verification | Leftovers |
|---|---|---|---|---|
| 2026-11-03 | 0 (plan written) | `docs/ux-remediation-plan.md` | — | implementation not started |
