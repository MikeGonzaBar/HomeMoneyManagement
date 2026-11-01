// Runnable check for the dashboard first-run stage rules.
//   node --experimental-strip-types src/services/onboarding.check.mjs
import assert from 'node:assert/strict';
import {
  dashboardStage,
  showAnalytics,
  showBudgetPanel,
  showDuePanel,
  showMonthFlow,
  showTransactionTable,
} from './onboarding.ts';

const base = {
  accountsState: 'ready',
  transactionsState: 'ready',
  accountCount: 1,
  transactionCount: 1,
};

// Any in-flight fetch wins over every other state.
assert.equal(
  dashboardStage({ ...base, accountsState: 'loading', accountCount: 0, transactionCount: 0 }),
  'loading',
);
assert.equal(
  dashboardStage({ ...base, transactionsState: 'loading', accountCount: 0, transactionCount: 0 }),
  'loading',
);

// A failed accounts fetch is an error, not an empty account list.
assert.equal(
  dashboardStage({ ...base, accountsState: 'error', accountCount: 0, transactionCount: 0 }),
  'error',
);
assert.equal(dashboardStage({ ...base, accountsState: 'error' }), 'error');

// Zero accounts always means onboarding, even if a stale list still has rows.
assert.equal(
  dashboardStage({ ...base, accountCount: 0, transactionCount: 0 }),
  'no-accounts',
);

// Accounts but no transactions is the next step, not the full dashboard.
assert.equal(dashboardStage({ ...base, transactionCount: 0 }), 'no-transactions');

// A failed transactions fetch keeps the dashboard (inline error) rather than
// claiming the user has no transactions.
assert.equal(
  dashboardStage({ ...base, transactionsState: 'error', transactionCount: 0 }),
  'active',
);

// An account-scoped empty result is normal: do not drop back to onboarding.
assert.equal(
  dashboardStage({ ...base, transactionCount: 0, accountFilterActive: true }),
  'active',
);

// The full dashboard once there is data.
assert.equal(dashboardStage(base), 'active');

// Visibility helpers: zeros, table and charts only in the full dashboard.
assert.equal(showMonthFlow('active'), true);
assert.equal(showMonthFlow('no-transactions'), false);
assert.equal(showMonthFlow('no-accounts'), false);

assert.equal(showTransactionTable('active', 'ready'), true);
assert.equal(showTransactionTable('active', 'error'), false);
assert.equal(showTransactionTable('no-transactions', 'ready'), false);

assert.equal(showAnalytics('active'), true);
assert.equal(showAnalytics('no-transactions'), false);

// Configured budgets / recurring rules survive the first-transaction stage.
assert.equal(showBudgetPanel('active', false), true);
assert.equal(showBudgetPanel('no-transactions', true), true);
assert.equal(showBudgetPanel('no-transactions', false), false);
assert.equal(showBudgetPanel('no-accounts', true), false);

assert.equal(showDuePanel('active', false), true);
assert.equal(showDuePanel('no-transactions', true), true);
assert.equal(showDuePanel('no-transactions', false), false);
assert.equal(showDuePanel('no-accounts', true), false);

console.log('onboarding: all checks passed');
