// Runnable check for the transaction-form rules.
//   node --experimental-strip-types src/services/transactionForm.check.mjs
import assert from 'node:assert/strict';
import {
  isTransactionFormValid,
  missingTransactionFields,
  missingTransactionSummary,
  newTransactionDraft,
} from './transactionForm.ts';

const accounts = [
  { id: 1, account_name: 'Checking' },
  { id: 2, account_name: 'Savings' },
];

// A new draft is an expense dated today; the only account is preselected.
const oneAccount = newTransactionDraft([{ id: 7, account_name: 'Wallet' }], '2026-11-01');
assert.equal(oneAccount.transaction_type, 'Expense');
assert.equal(oneAccount.date, '2026-11-01');
assert.equal(oneAccount.account_id, '7');
assert.equal(oneAccount.category, '');
assert.equal(oneAccount.total, 0);

// With several accounts the user must pick one.
const many = newTransactionDraft(accounts, '2026-11-01');
assert.equal(many.account_id, '');
assert.equal(many.date, '2026-11-01');

const completeExpense = {
  transaction_type: 'Expense',
  date: '2026-11-01',
  title: 'Coffee',
  total: 4.5,
  account_id: '1',
  category: 'Food',
};

assert.deepEqual(missingTransactionFields(completeExpense, accounts), []);
assert.equal(isTransactionFormValid(completeExpense, accounts), true);

// The blockers are named in form order.
assert.deepEqual(missingTransactionFields({}, accounts), [
  'a transaction type',
  'a date',
  'a title',
  'an amount greater than zero',
  'an account',
  'a category',
]);

// Blank titles and non-positive amounts are blockers.
assert.deepEqual(
  missingTransactionFields({ ...completeExpense, title: '   ', total: 0 }, accounts),
  ['a title', 'an amount greater than zero'],
);
assert.deepEqual(
  missingTransactionFields({ ...completeExpense, total: -5 }, accounts),
  ['an amount greater than zero'],
);

// Transfers ignore the hidden category and need two distinct accounts.
const transfer = {
  transaction_type: 'Transfer',
  date: '2026-11-01',
  title: 'Move money',
  total: 100,
  from_account_id: '1',
  to_account_id: '2',
};
assert.deepEqual(missingTransactionFields(transfer, accounts), []);
assert.equal(isTransactionFormValid(transfer, accounts), true);

assert.deepEqual(missingTransactionFields({ ...transfer, to_account_id: '1' }, accounts), [
  'two different accounts',
]);
assert.deepEqual(missingTransactionFields({ ...transfer, to_account_id: '' }, accounts), [
  'a to account',
]);
// Fewer than two accounts is its own, clearer blocker.
assert.deepEqual(missingTransactionFields(transfer, [accounts[0]]), [
  'a second account to record a transfer',
]);

// The live summary lists only what is missing and reads like a sentence.
assert.equal(
  missingTransactionSummary({ transaction_type: 'Expense', date: '2026-11-01', title: 'Coffee', total: 4.5 }, accounts),
  'Still needed: an account and a category.',
);
assert.equal(missingTransactionSummary(completeExpense, accounts), '');

console.log('transactionForm: all checks passed');
