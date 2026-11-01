// Runnable check for the shared account-form rules.
//   node --experimental-strip-types src/services/accountForm.check.mjs
// Fails loudly if the institution rules, required-field list or payload drift.
import assert from 'node:assert/strict';
import {
  accountPayload,
  institutionRequiredFor,
  isAccountFormValid,
  isCashAccount,
  isCreditAccount,
  missingAccountFields,
  missingAccountSummary,
  showsInstitutionField,
} from './accountForm.ts';

// Bank-issued accounts need an institution.
for (const type of ['Checking', 'Savings', 'Débito', 'Debit', 'Credit Card', 'Crédito']) {
  assert.equal(institutionRequiredFor(type), true, `${type} should require an institution`);
}
// Everything else does not.
for (const type of ['Efectivo', 'Cash', 'Investment', 'Retirement', 'Loan', 'Mortgage', 'Business', 'Other']) {
  assert.equal(institutionRequiredFor(type), false, `${type} should not require an institution`);
}

// Cash hides the field entirely; the rest show it.
assert.equal(showsInstitutionField('Efectivo'), false);
assert.equal(showsInstitutionField('Investment'), true);
assert.equal(isCashAccount('cash'), true);
assert.equal(isCreditAccount('Credit Card'), true);
assert.equal(isCreditAccount('Savings'), false);

// Required fields, in form order.
assert.deepEqual(missingAccountFields({}), ['an account type', 'an account name']);
assert.deepEqual(
  missingAccountFields({ account_type: 'Checking', account_name: 'Main' }),
  ['a bank or institution'],
);
assert.deepEqual(missingAccountFields({ account_type: 'Investment', account_name: 'Broker' }), []);
assert.deepEqual(missingAccountFields({ account_type: 'Checking', account_name: '   ', bank: '  ' }), [
  'an account name',
  'a bank or institution',
]);
assert.equal(isAccountFormValid({ account_type: 'Checking', account_name: 'Main' }), false);
assert.equal(isAccountFormValid({ account_type: 'Checking', account_name: 'Main', bank: 'BBVA' }), true);

// The live summary lists only what is missing and reads like a sentence.
assert.equal(missingAccountSummary({}), 'Still needed: an account type and an account name.');
assert.equal(
  missingAccountSummary({ account_type: 'Checking', account_name: 'Main' }),
  'Still needed: a bank or institution.',
);
assert.equal(missingAccountSummary({ account_type: 'Investment', account_name: 'Broker' }), '');

// Optional institution is sent as '' (the column is NOT NULL, so never omit it).
const investment = accountPayload({ account_type: 'Investment', account_name: ' Broker ', total: '120.5' });
assert.equal(investment.bank, '');
assert.equal(investment.account_name, 'Broker');
assert.equal(investment.total, 120.5);
assert.equal(investment.credit_limit, null);

// Cash keeps its historical institution label.
assert.equal(accountPayload({ account_type: 'Efectivo', account_name: 'Wallet' }).bank, 'Efectivo');

// Credit cards send the limit; non-credit accounts clear it.
const card = accountPayload({
  account_type: 'Credit Card',
  account_name: 'Visa',
  bank: 'BBVA',
  total: '3000',
  credit_limit: '5000',
});
assert.equal(card.credit_limit, 5000);
assert.equal(card.total, 3000);
assert.equal(
  accountPayload({ account_type: 'Checking', account_name: 'Main', bank: 'BBVA', credit_limit: 5000 }).credit_limit,
  null,
);
// A card without a limit sends null, not NaN.
assert.equal(
  accountPayload({ account_type: 'Credit Card', account_name: 'Visa', bank: 'BBVA', credit_limit: '' }).credit_limit,
  null,
);

console.log('accountForm: all checks passed');
