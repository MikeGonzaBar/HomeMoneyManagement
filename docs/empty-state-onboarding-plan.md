# First-Run / Empty-State Flow — Plan

_Status: implemented, manual browser matrix pending · Created: 2026-11-01 · Source: external UX review of the empty-state flow_

This plan turns the review into a linear first-run experience:

> **Add account → account appears → add first transaction → reveal dashboard insights.**

It is deliberately separate from `docs/ui-overhaul-plan.md` (phases 0–5, done). Nothing here
changes the API data model; the work is UI flow, shared form rules, and modal accessibility.

---

## Review items → phases

| Review item | Phase | Outcome |
|---|---|---|
| 1. “New Transaction” opens a blank, disabled form with no accounts | 3 | Intercept with “Create an account first” + primary “Add account”; never open a dead form |
| 2. Empty dashboard is visually busy | 2 | One onboarding card; analytics, budgets, recurring, table and pagination hidden until data exists |
| 3. Transaction form gives no indication of what is blocking | 3 | Defaults (type/date/account), required markers, live “Still needed: …” summary, per-field errors |
| 4. Account modal is rigid; bank name feels required for every type | 1 | Institution optional where it is not meaningful; dynamic validation text; credit cards can record a limit |
| 5. Modal background stays in the accessibility tree; two modals can stack | 4 | `inert` background, single-dialog discipline, dialog labels, explicit close button, focus return |

---

## Verified facts (re-read, do not re-derive)

| Claim | Verified at |
|---|---|
| The dashboard always renders the full top area, budget/due panels, accounts, transaction table, analytics and chart | `UI/home-money-management/src/components/MainPage.vue:9-61`, `63-144`, `151-201`, `205-237`, `241-252` |
| `MainPage` has no load-state flags; `accounts: []` and `transactions: []` are indistinguishable from “still loading” | `MainPage.vue:323-339`, `365-370`, `399-425` |
| `getTransactions()` also calls `getAccounts()`, and `mounted()` calls both, so accounts are fetched twice on first load | `MainPage.vue:365-370`, `399-415` |
| “New Transaction” is always available in the dashboard table | `components/TableData.vue:9-16`, `65-75` |
| “New Transaction” is always available on `/transactions` | `views/Transactions.vue:27-32`; `views/Transactions.script.ts:177-179` |
| Opening the transaction form resets to a blank draft (no type, no date, no account) | `components/TransactionDialog.vue:159-182`, `212-215` |
| Create is disabled until type, category, date, title, amount and account are set; the form never says which one is missing | `TransactionDialog.vue:198-209`, `67-76` |
| A failed save closes the dialog immediately and only logs the error | `TransactionDialog.vue:239-264` |
| The account create dialog requires a bank name for every type except cash | `components/AccountSummary.vue:654-660`; bank field disabled for cash at `172-176` |
| The account create helper text is a generic sentence, not a list of what is missing | `AccountSummary.vue:201-204` |
| The create form has no credit-limit field; it posts only type, bank, total and name | `AccountSummary.vue:177-198`, `631-636` |
| The edit form does have a credit-limit field, so create and edit have drifted | `AccountSummary.vue:256-278` |
| `/accounts` has no add-account action; its empty state only says “Go to dashboard” | `views/Accounts.vue:7-31`, `60-65` |
| `PieChart` already has an empty state, but the dashboard still shows the whole “Spending Analysis” panel around it | `components/PieChart.vue:5-10`; `MainPage.vue:205-214` |
| `Projections` has no empty state; it always renders the account filter, refresh button, chart and legend | `components/Projections.vue:1-73` |
| The table does not hide its footer/pagination, and the review observed pagination on the empty dashboard | `TableData.vue:3-5` (`v-data-table`, `items-per-page=10`); review item 2 |
| Vuetify 3.11.8’s focus trap only wraps Tab at the first/last element; it does not set `inert` or `aria-hidden` on the background | `vuetify@3.11.8/lib/composables/focusTrap.mjs` (verified via unpkg) |
| Vuetify dialogs are teleported to `document.body > .v-overlay-container` by default, so an inert wrapper around the page does not make the dialog itself inert | `vuetify@3.11.8/lib/composables/teleport.mjs` |
| `AccountCreate` reads `bank` directly from the request and the model column is NOT NULL | `API/account/views.py:62-89`; `API/account/models.py:15` |
| `AccountCreate` already accepts `credit_limit`, so adding it to the create form needs no API change | `API/account/views.py:66`, `76` |
| `BankStatementUpload` only needs `userData`; it does not require an existing account | `components/BankStatementUpload.vue:92-111` |
| Canonical account types live in one place | `constants/taxonomy.ts:105-117` |
| Build/validation command | `npm run build` in `UI/home-money-management` → `vue-tsc --noEmit && vite build && node scripts/check-build-budget.mjs` |
| Pure-logic checks are runnable without a framework | `src/services/*.check.mjs`, e.g. `importReviewStatus.check.mjs` |

---

## Target flow

| Stage | Condition | What the user sees |
|---|---|---|
| `loading` | accounts or transactions still loading | Header + a small loading card. Never zeros or onboarding while loading. |
| `error` | accounts fetch failed | Compact error card + “Try again”. **Not** onboarding: a failed fetch must not look like an empty account list. |
| `no-accounts` | accounts loaded, `accounts.length === 0` | One onboarding card: step 1 “Add your first account” active; steps 2–3 muted. Optional secondary “Import a bank statement instead”. Everything else hidden. |
| `no-transactions` | accounts exist, transactions loaded, `transactions.length === 0` | Next-step card “Add your first transaction” + the three hero cards (net worth / available cash / card debt) + account summary. Month flow, budget/due (unless they already have data), table, analytics and chart hidden. |
| `active` | accounts and transactions exist | Today’s full dashboard. |

Rules:

- Hide the month flow (`income`, `spending`, `left this month`) in `no-transactions`; those
  three numbers are all zero and were part of the review’s “zero-value cards” complaint.
- Show Budget Snapshot / Due Soon in `no-transactions` **only if** they already have data
  (`budgetSummary.overall`, `budgetSummary.over_budget?.length`,
  `budgetSummary.categories?.length`, or `dueSoon.length`). Do not hide a configured budget just
  because there are no transactions yet.
- Hide the transaction table, Spending Analysis, the income/spending chart and its period
  controls until transactions exist. That also removes the empty pagination footer.
- `no-accounts` hides `AccountSummary` entirely so there is exactly one “Add account” CTA.
- A failed transactions fetch on an otherwise valid account list should show the summary and
  accounts plus an inline error in the transaction area; it must not show “add your first
  transaction” as if the list were genuinely empty.

---

## Phases

| # | Phase | Status | Files touched (expected) | Done when |
|---|---|---|---|---|
| 1 | Shared account dialog + account-form rules | ✅ | `components/AccountDialog.vue` (new), `components/AccountSummary.vue`, `components/MainPage.vue`, `views/Accounts.vue`, `views/Transactions.vue`, `services/accountForm.ts` (new) + `.check.mjs` | Create/edit/delete works from the dashboard, `/accounts` and `/transactions`; no duplicated account form; institution rules and credit-limit-on-create are correct |
| 2 | Progressive dashboard empty state | ✅ | `components/MainPage.vue`, `components/DashboardOnboarding.vue` (new), `views/Accounts.vue`, `services/onboarding.ts` (new) + `.check.mjs` | A fresh user sees one primary CTA; after adding an account only the next step appears; after the first transaction the full dashboard returns |
| 3 | Transaction flow: defaults, validation, intercept | ✅ | `components/TransactionDialog.vue`, `components/TableData.vue`, `components/MainPage.vue`, `views/Transactions.vue`, `views/Transactions.script.ts`, `services/transactionForm.ts` (new) + `.check.mjs` | Zero-account “New Transaction” never shows a blank disabled form; every disabled Create state names what is missing; failed saves keep the form open |
| 4 | Modal accessibility and single-dialog discipline | ✅ | `App.vue`, `components/TransactionDialog.vue`, `components/AccountDialog.vue`, `views/Budgets.vue`, `views/Recurring.vue`, `views/Statements.vue`, `services/modalStack.ts` (new), `composables/useModalA11y.ts` (new) | With a dialog open, the background is not in the accessibility tree and cannot be activated; Tab stays inside; close/focus-return works; two app dialogs cannot stack |
| 5 | Verification, docs and screenshots | ◐ | `README.md`, `docs/ui-overhaul-plan.md`, `docs/screenshots/*` (optional) | Build + all `.check.mjs` pass; manual matrix signed off; docs point at this plan |

Status key: ☐ not started · ◐ in progress · ✅ done

---

## Phase detail

### Phase 1 — one account dialog, correct account rules

**Why first:** every later phase needs to open “Add account” from more than one place. Keeping the
form inside `AccountSummary` forces either a hidden component or a second copy of the form.

1. **Extract `components/AccountDialog.vue`** from `AccountSummary.vue:149-301` and the matching
   methods (`createNewAccount`, `sendUpdateAccount`, `deleteAccount`, `resetNewAccountForm`,
   `editAccount`, `openNewAccountModal`, `closeNewAccountModal`, `closeEditAccountModal`,
   `isNewAccountCash`, `isNewAccountCredit`, `newAccountIsValid`, `accountTypeOptions`).
   - One dialog with a `mode` of `create` or `edit` rather than two separate dialog shells, so
     create and edit cannot drift again.
   - Props: `username: string`.
   - Public methods: `openCreate()`, `openEdit(account)` (same pattern as `TransactionDialog`).
   - Emits: `saved(account)`, `deleted(id)`.
   - Keep `persistent` and add a visible top-right close button (see Phase 4).
2. **New `services/accountForm.ts`** (Vue-free, with `accountForm.check.mjs`):
   - `institutionRequiredFor(accountType)` — required for `Checking`, `Savings`, `Débito`,
     `Credit Card`; optional for `Efectivo`, `Investment`, `Retirement`, `Loan`, `Mortgage`,
     `Business`, `Other`.
   - `missingAccountFields(form)` — returns human labels, e.g. `['an account type', 'an account name']`.
   - `isAccountFormValid(form)` — same rules the Create button uses.
   - `accountPayload(form)` — trims strings and sends `bank: ''` (not omitted) when optional and
     empty. `AccountCreate` reads `request.data.get("bank")` and the column is NOT NULL; sending
     `''` is the no-migration path. If the API is ever tightened, add `blank=True` + a migration.
3. **Account modal speed/clarity** (review item 4):
   - Field order: **type → name → institution → balance**. Name is currently last; moving it up
     makes the form read naturally.
   - Hide the institution field entirely for cash (a disabled empty field is noise), rather than
     showing it disabled.
   - Label the field “Bank or institution”; helper text reflects the selected type.
   - Credit cards: replace the disabled “Initial Balance” with **Credit limit** and **Available
     credit**. `total` remains available credit, matching the API contract and the edit form.
     Send `credit_limit` on create (the API already accepts it).
   - Replace the generic helper sentence with a live list of only what is missing
     (`aria-live="polite"`), e.g. “Still needed: an account name.”
4. **Wire the hosts:**
   - `MainPage.vue` hosts the create dialog (used by the header button and the onboarding CTA).
   - `AccountSummary.vue` keeps the dialog for **edit**; its two “Add account” buttons emit
     `requestAddAccount` to `MainPage` instead of opening their own create form.
   - `Accounts.vue` gets an “Add account” button in the page header and the empty state becomes
     “Add your first account” (opens the dialog), with “Go to dashboard” as a secondary link.
   - `Transactions.vue` hosts the dialog for the Phase 3 intercept.
5. **Refresh after save** in each host; do not `location.reload()`.

**Done when:** the same account form creates and edits from all three pages; a cash account does
not ask for a bank; an investment/loan account can be saved without a bank; a new credit card can
record a limit; the Create button explains exactly what is missing; `npm run build` and
`accountForm.check.mjs` pass.

---

### Phase 2 — make the empty state intentionally small and linear

1. **New `services/onboarding.ts`** (Vue-free, with `onboarding.check.mjs`):
   ```ts
   type LoadState = 'loading' | 'ready' | 'error'
   type DashboardStage = 'loading' | 'error' | 'no-accounts' | 'no-transactions' | 'active'

   dashboardStage({
     accountsState, transactionsState, accountCount, transactionCount,
   }): DashboardStage
   ```
   Rules: any `loading` → `loading`; accounts `error` → `error`; `accountCount === 0` →
   `no-accounts`; `transactionCount === 0` → `no-transactions`; otherwise `active`.
   A transactions `error` returns `active` and the view shows an inline error instead of the
   first-transaction CTA.
   Also export the visibility helpers (`showMonthFlow`, `showTransactionTable`, `showAnalytics`,
   `showBudgetPanel(stage, hasData)`, `showDuePanel(stage, hasItems)`) so the template has no
   scattered `v-if` conditions.
2. **Load state in `MainPage.vue`:**
   - Add `accountsState` / `transactionsState` and `accountsError` / `transactionsError`.
   - Set them in `getAccounts()` / `getTransactions()` (`finally`, and `catch` for the message).
   - Remove the implicit `getAccounts()` inside `getTransactions()`; call both explicitly on
     mount and after mutations. This also removes the double accounts fetch on first load.
   - Do not render the dashboard body until the relevant state is known; a loading card is
     better than a flash of zeros/onboarding.
3. **New `components/DashboardOnboarding.vue`:**
   - Props: `stage: 'no-accounts' | 'no-transactions'`.
   - Emits: `addAccount`, `addTransaction`, `importStatement`.
   - `no-accounts`: one card, three-step indicator (1 Add account / 2 Add a transaction /
     3 See your insights), primary “Add your first account”, secondary “Import a bank statement
     instead”. The secondary action expands the existing `BankStatementUpload` panel; it is a
     valid alternative because the backend detects the account from the statement.
   - `no-transactions`: compact “Your account is ready” card, primary “Add transaction”,
     secondary “Import a bank statement”, plus one line: “Budgets, spending charts and recurring
     bills appear once you have transactions.”
   - Use the existing `bb-button` / token styles, not new visual language.
4. **Template gating in `MainPage.vue`:**
   - `loading` → header + loading card.
   - `error` → header + compact error card + “Try again” (calls `getAccounts`).
   - `no-accounts` → onboarding card only (plus the upload panel when the secondary action is
     used). Hide top area, budget, due, accounts, table, analytics and chart.
   - `no-transactions` → onboarding next-step card + `dashboard-top-primary` (hide
     `dashboard-top-flow`) + account summary + upload panel; budget/due only when they have
     data; hide table, analytics and chart.
   - `active` → current dashboard unchanged.
5. **`Accounts.vue`** empty state uses the new “Add your first account” action; keep “Go to
   dashboard” as a secondary link. This removes the current dead end.
6. **`Projections.vue`** (small): add an empty state for the transfer-only/zero-income case,
   matching `PieChart`, and hide the account filter/refresh controls when there is nothing to
   chart. This is only reachable in `active`, so it is polish, not the main fix.

**Done when:** a fresh user sees exactly one primary CTA and no zero-value cards, budget/due,
table, pagination or chart controls; after adding an account the screen shows only the next step
plus the account; after the first transaction the full dashboard returns; a failed accounts fetch
shows retry, not onboarding; `onboarding.check.mjs` passes.

---

### Phase 3 — transaction form: defaults, visible blockers, no dead form

1. **New `services/transactionForm.ts`** (Vue-free, with `transactionForm.check.mjs`):
   - `newTransactionDraft(accounts, today)` — type `Expense`, date `today`, account preselected
     when there is exactly one.
   - `missingTransactionFields(item, accounts)` — human labels, in form order. Rules mirror the
     current `isFormValid` (`TransactionDialog.vue:198-209`) plus:
     - transfer needs two distinct accounts; if fewer than two exist, the label is
       “a second account to record a transfer”;
     - title must be non-blank after trimming;
     - amount must be greater than zero.
   - `isTransactionFormValid(item, accounts)` — `missing...length === 0`.
2. **`TransactionDialog.vue`:**
   - Use `newTransactionDraft()` in `openCreate()`.
   - Mark required fields with Vuetify’s `required` (adds the asterisk and `aria-required`):
     type, date, title, amount, account, category. Category is not required for transfers.
   - Render a live summary above the actions: “Still needed: account, category.” Only list what
     is missing; `aria-live="polite"`; link the Create button to it with `aria-describedby`.
   - Add per-field `:error-messages` after the user has interacted or attempted submit.
   - Amount: `min="0.01"`, `step="0.01"`, `inputmode="decimal"`.
   - Transfer: if fewer than two accounts, say so in the form instead of leaving two empty
     selects and a disabled button.
   - **Do not close on failure.** Add `saving` and `saveError`; close only in `.then`; show the
     API message inside the dialog and keep the user’s input.
   - `openCreate()` with `accounts.length === 0` emits `requestAddAccount` and returns without
     opening the blank form.
   - Add the top-right close button (Phase 4).
3. **Lift `TransactionDialog` ownership from `TableData.vue` to `MainPage.vue`:**
   - `TableData` emits `create`, `edit`, `delete`; remove its dialog, its `accounts`/`userData`
     props, and its optimistic `onSaved`/`onDeleted` list mutation.
   - `MainPage` hosts the dialog, passes `accounts` and `username`, and on `saved`/`deleted`
     refetches transactions and accounts. Refetch is the source of truth; the optimistic update
     was only a local shortcut.
   - This lets the Phase 2 “Add transaction” card open the same dialog without mounting the
     empty table.
4. **`Transactions.vue` / `Transactions.script.ts`:**
   - Keep its dialog; add the same `requestAddAccount` handling.
   - If the account was created from the zero-account “New Transaction” intercept, auto-open the
     transaction dialog with the new account preselected. This is the one place auto-open is
     desirable; creating from the onboarding CTA should only advance to the next-step card.
5. **`TableData` no-data state:** if accounts are empty, show “Add an account first” and emit
   `createAccount`; otherwise keep “Add Transaction”. (The dashboard no longer renders the table
   in `no-accounts`, but the component should still be correct if reused.)

**Done when:** with zero accounts, “New Transaction” on `/transactions` opens “Create an account
first” with a primary “Add account”, not a blank disabled form; with accounts, the form opens
with Expense/today/account prefilled; the disabled Create button always has a visible reason;
a failed save keeps the dialog open; `transactionForm.check.mjs` passes.

---

### Phase 4 — modal accessibility and single-dialog discipline

**Verified root cause:** Vuetify’s `useFocusTrap` only handles Tab at the first/last focusable
element. It does not set `inert` or `aria-hidden` on the page, so screen-reader virtual cursors
and automation can still reach “Add account” behind the transaction dialog. That is exactly how
the reviewer stacked two dialogs.

1. **New `services/modalStack.ts`:**
   ```ts
   acquireModal(id: string): () => void
   modalCount: Ref<number>
   isAnyModalOpen(): boolean
   ```
   A release function is idempotent. Add a dev-only warning if a second app dialog is registered
   while one is open.
2. **New `composables/useModalA11y.ts`** (or a small mixin for the Options API components):
   watch the dialog’s open flag, acquire on open, release on close/unmount.
3. **`App.vue`:**
   ```vue
   <v-app>
     <div :inert="modalCount > 0 ? '' : undefined">
       <router-view />
       <AppFooter />
     </div>
     ...
   </v-app>
   ```
   Bind `''` / `undefined`, not a raw boolean: `inert` is not in Vue’s boolean-attribute list,
   so `:inert="false"` can render `inert="false"`, which still activates the attribute. Vuetify
   teleports overlays to `body > .v-overlay-container`, so the dialog itself stays interactive.
   Do **not** set `aria-hidden` as well; `inert` already removes the subtree from the
   accessibility tree and avoids the “aria-hidden on a focused ancestor” warning.
4. **Register the dialogs:** `TransactionDialog`, `AccountDialog`, and the remaining `v-dialog`s
   in `Budgets.vue`, `Recurring.vue`, `Statements.vue`. Menus/selects are not registered; they
   are transient overlays, not app dialogs.
5. **Single-dialog discipline:**
   - The Phase 3 intercept removes the transaction → account stacking path.
   - Hosts check `isAnyModalOpen()` before opening a second app dialog; if one is already open,
     close it first or ignore the request. Do not allow two `AccountDialog`/`TransactionDialog`
     instances to be open at once.
6. **Labels and exit:**
   - Give each dialog a stable title ID and pass `aria-labelledby` (and `aria-describedby` for
     the subtitle/helper) to the dialog. Verify on the actual accessibility tree; Vuetify puts
     `role="dialog"`/`aria-modal` on the overlay root, so confirm the name is announced.
   - Add a visible top-right close button to every dialog. Keep `persistent` to avoid losing
     typed data on a stray outside click; the close button and Cancel are the explicit exits.
   - Verify focus returns to the trigger on close (Vuetify does this in `VDialog`’s
     `onAfterLeave`); fix the trigger ref if a host replaces the button.

**Done when:** with the transaction dialog open, the dashboard is absent from the accessibility
tree and cannot be activated; Tab stays inside; the close button and Escape behavior are
explicit; focus returns to “New Transaction”; the “Add account” button behind the overlay cannot
open a second dialog.

---

### Phase 5 — verification, docs, screenshots

1. Run the build and all checks (see below).
2. Manual matrix in the in-app browser:
   - fresh user, zero accounts;
   - account created, zero transactions;
   - first transaction created, full dashboard;
   - `/transactions` with zero accounts;
   - account modal for cash, checking, credit card, investment/loan;
   - dialog accessibility tree, Tab cycle, close, focus return;
   - dark mode and 375 / 768 / 1024 px widths.
3. Update `README.md`’s docs tree and `docs/ui-overhaul-plan.md`’s “Next action” pointer.
4. Regenerate the dashboard screenshot only if the visible dashboard changes; otherwise leave
   `docs/screenshots/` alone.

**Done when:** the build, every `.check.mjs`, and the manual matrix pass; the plan status is
updated with files and verification results.

---

## Verification commands

```powershell
cd UI/home-money-management
npm run build
node --experimental-strip-types src/services/accountForm.check.mjs
node --experimental-strip-types src/services/onboarding.check.mjs
node --experimental-strip-types src/services/transactionForm.check.mjs
node --experimental-strip-types src/services/accountGroups.check.mjs
node --experimental-strip-types src/services/importReviewStatus.check.mjs
```

The existing `accountGroups.check.mjs`, `importReviewStatus.check.mjs`, `chartTheme.check.mjs`,
`calendarDate.check.mjs` and `bankLogos.check.mjs` must stay green. `npm run build` also runs
`scripts/check-build-budget.mjs`; new components may grow a chunk, so raise a budget only if the
growth is intentional and note it in the commit.

---

## Risks / open questions

1. **Extracting `AccountDialog` is the largest diff.** Move the markup and logic as close to
   verbatim as possible, keep the existing `ACCOUNT_TYPES` list, and run the build after each host
   is wired. Do not redesign the form in the same commit.
2. **Lifting `TransactionDialog` out of `TableData` removes the optimistic list update.** Refetch
   on save/delete; verify the table does not briefly show a stale row. This is acceptable because
   the dashboard already refetches via `updateIncomeExpense`.
3. **Stage gating can hide configured features.** Budget/Due must show in `no-transactions` when
   they already have data. Add `hasBudgetData` / `hasDueItems` rather than a blanket `v-if`.
4. **A failed fetch must not look like an empty state.** The accounts error path is explicit;
   the transactions error path shows an inline error and does not show the first-transaction CTA.
5. **`inert` support.** It is supported in current Chrome/Edge/Safari/Firefox. If legacy browsers
   matter, add an `aria-hidden` fallback with focus handling, but do not add both blindly.
6. **Optional bank and the API.** `bank` is NOT NULL; the UI must send `''`, not omit the key.
   If the API later validates the field, add `blank=True` and a migration.
7. **Credit-card create semantics.** `total` is *available credit*, not debt. Label it
   “Available credit” and explain “limit − used” so a new card does not accidentally show as
   fully maxed out.
8. **Open questions for sign-off:**
   - Institution optional for all types, or only non-bank types? (Recommendation: required for
     checking/savings/debit/credit, optional elsewhere.)
   - Keep “Import a bank statement instead” in `no-accounts`, or force add-account first?
     (Recommendation: keep it as a secondary link.)
   - Auto-open the transaction form after creating an account from the zero-account
     “New Transaction” intercept? (Recommendation: yes; onboarding CTA only advances to the
     next-step card.)
   - Add an empty state to `Projections` for transfer-only data? (Recommendation: yes, small.)

---

## Decisions & deviations

- **2026-11-01** — Plan created from the external review. No code changed yet.
- **2026-11-01** — Account creation moves into a shared `AccountDialog` rather than duplicating
  the form on `/accounts` and `/transactions`. This is the enabling refactor for the whole flow.
- **2026-11-01** — The transaction dialog is lifted to the page (`MainPage` / `Transactions`)
  rather than kept inside `TableData`, so the stage-2 “Add transaction” card and the
  zero-account intercept can use the same dialog without mounting an empty table.
- **2026-11-01** — The dashboard uses a single `dashboardStage()` rule instead of scattered
  `v-if`s, and the rule lives in a Vue-free service with a runnable check, matching the repo’s
  `accountGroups` / `importReviewStatus` pattern.
- **2026-11-01** — All four open questions answered as recommended: institution required only for
  checking/savings/debit/credit, statement import kept as a secondary first-run path, transaction
  form auto-opens after the zero-account intercept, `Projections` gets an empty state.
- **2026-11-01** — `AccountDialog` emits `saved` / `deleted` / `cancelled`. The `cancelled` event
  is what lets `/transactions` drop a pending auto-open intent, so a cancelled intercept does not
  surprise the user later.
- **2026-11-01** — `TableData` is presentation-only. It receives `hasAccounts` and emits
  `create` / `edit` / `delete` / `createAccount`; the page owns the dialogs and the refetch.
- **2026-11-01** — `no-transactions` is suppressed while an account filter is active, otherwise
  filtering to an empty account would claim the user has no transactions at all.
- **2026-11-01** — `inert` is bound as `''` / `undefined` (cast to `any` for `vue-tsc`) because
  Vue does not treat `inert` as a boolean attribute.
- **2026-11-01** — Vuetify 3.11.8 `VSelect` does not reliably emit `@blur`; selects mark
  themselves touched on `@update:model-value` instead.
- **2026-11-01** — `accountPayload()` sends `bank: 'Efectivo'` for cash, `''` for optional empty
  institutions, and always includes `credit_limit` (null for non-credit), so the create and edit
  payloads cannot drift.
- **2026-11-01** — `getAccounts` / `getTransactions` take `showLoading` and only set `loading` on
  first load or explicit retry. Filter changes refetch silently instead of flashing the loading
  card over the whole dashboard.
- **2026-11-01** — Deviation from the plan’s file list: `components/DashboardUploadPanel.vue` was
  extracted from `MainPage` so both onboarding cards reuse one upload panel. No behavior change.

---

## Progress log (append-only, newest first)

- **2026-11-01** — Phases 1–4 implemented; Phase 5 partially done.
  - New: `services/accountForm.ts`, `services/onboarding.ts`, `services/transactionForm.ts`,
    `services/modalStack.ts`, `composables/useModalA11y.ts`, `components/AccountDialog.vue`,
    `components/DashboardOnboarding.vue`, `components/DashboardUploadPanel.vue`, plus a runnable
    `.check.mjs` for each new rule service (`accountForm`, `onboarding`, `transactionForm`).
  - Changed: `App.vue` (inert wrapper + modal count), `MainPage.vue` (stages, shared dialogs,
    upload panel), `AccountSummary.vue` (edit-only dialog, `requestAddAccount`), `TableData.vue`
    (presentation-only), `TransactionDialog.vue` (defaults, validation, intercept, failure stays
    open), `Transactions.vue` / `Transactions.script.ts` (intercept + pending auto-open),
    `Accounts.vue` (add/edit + empty state), `Projections.vue` (empty state), `Budgets.vue`,
    `Recurring.vue`, `Statements.vue` (labels, close buttons, modal registration).
  - Verification: `npm run build` passes, including the 56-asset build budget; all
    `.check.mjs` pass (`accountForm`, `onboarding`, `transactionForm`, `accountGroups`,
    `importReviewStatus`, `chartTheme`, `calendarDate`, `bankLogos`).
  - Not done: the manual browser matrix (fresh user, created account, first transaction,
    `/transactions` with zero accounts, four account types, accessibility tree/Tab/close/focus
    return, dark mode, 375/768/1024 widths) still needs a human or browser pass.
  - Docs: `README.md` docs tree and `docs/ui-overhaul-plan.md` “Next action” point at this plan.
  - Note: `npm ci` warned that install scripts for `@parcel/watcher@2.6.0` and `esbuild@0.21.5`
    were blocked; the build still succeeded, so no action was taken.
