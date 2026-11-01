/**
 * Pure first-run stage rules for the dashboard.
 *
 * The dashboard used to treat "still loading" and "genuinely empty" as the same
 * thing, so a fresh user saw a full page of zeros. One stage decision keeps the
 * template honest: loading, fetch error, no accounts, no transactions, or the
 * full dashboard. See onboarding.check.mjs.
 */

export type LoadState = 'loading' | 'ready' | 'error'

export type DashboardStage = 'loading' | 'error' | 'no-accounts' | 'no-transactions' | 'active'

export interface DashboardStageInput {
  accountsState: LoadState
  transactionsState: LoadState
  accountCount: number
  transactionCount: number
  /** True when the list is scoped to one account, where an empty result is normal. */
  accountFilterActive?: boolean
}

export function dashboardStage(input: DashboardStageInput): DashboardStage {
  // Never flash onboarding or zeros while a fetch is still in flight.
  if (input.accountsState === 'loading' || input.transactionsState === 'loading') return 'loading'
  // A failed accounts fetch must not look like an empty account list.
  if (input.accountsState === 'error') return 'error'
  if (input.accountCount === 0) return 'no-accounts'
  // A failed transactions fetch keeps the dashboard; the view shows an inline
  // error instead of pretending the user has no transactions.
  if (input.transactionsState === 'error') return 'active'
  if (input.transactionCount === 0 && !input.accountFilterActive) return 'no-transactions'
  return 'active'
}

/** The month flow is three zeros until a transaction exists. */
export function showMonthFlow(stage: DashboardStage): boolean {
  return stage === 'active'
}

export function showTransactionTable(stage: DashboardStage, transactionsState: LoadState): boolean {
  return stage === 'active' && transactionsState === 'ready'
}

export function showAnalytics(stage: DashboardStage): boolean {
  return stage === 'active'
}

/**
 * A configured budget or recurring rule is real data: keep showing it in
 * `no-transactions` so onboarding does not hide a feature the user set up.
 */
export function showBudgetPanel(stage: DashboardStage, hasData: boolean): boolean {
  if (stage === 'active') return true
  return stage === 'no-transactions' && hasData
}

export function showDuePanel(stage: DashboardStage, hasItems: boolean): boolean {
  if (stage === 'active') return true
  return stage === 'no-transactions' && hasItems
}
