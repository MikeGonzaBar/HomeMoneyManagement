// Runnable check for the Accounts page grouping / health rules.
//   node src/services/accountGroups.check.mjs
// Fails loudly if the grouping, subtotal or badge rules that drive the page break.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  ACCOUNT_GROUPS,
  accountTypeLabel,
  availableCash,
  cardDebt,
  creditUtilization,
  dashboardSnapshot,
  filterAccounts,
  groupAccounts,
  groupByInstitution,
  groupKeyFor,
  healthBadge,
  investmentsTotal,
  monthFlow,
  netWorthContribution,
  NO_INSTITUTION,
  normalizeType,
  sortAccounts,
} from './accountGroups.ts';

const account = (overrides) => ({
  id: 1,
  account_name: 'Main',
  account_type: 'Checking',
  bank: 'BBVA',
  total: 0,
  ...overrides,
});

// Page order is part of the spec: the five documented groups, then Other.
assert.deepEqual(
  ACCOUNT_GROUPS.map((group) => group.key),
  ['cash', 'savings', 'investments', 'credit', 'loans', 'other'],
);

// Type normalisation handles the "… Account" / "… Card" suffixes the API stores.
assert.equal(normalizeType('Savings Account'), 'Savings');
assert.equal(normalizeType('Credit Card'), 'Credit');
assert.equal(accountTypeLabel('Débito'), 'Debit');
assert.equal(accountTypeLabel('Efectivo Account'), 'Cash');
assert.equal(accountTypeLabel('Crédito'), 'Credit Card');
assert.equal(accountTypeLabel('Credit Card'), 'Credit Card');

// Every documented type lands in one of the page groups.
assert.equal(groupKeyFor('Débito'), 'cash');
assert.equal(groupKeyFor('Checking Account'), 'cash');
assert.equal(groupKeyFor('Cash'), 'cash');
assert.equal(groupKeyFor('Savings'), 'savings');
assert.equal(groupKeyFor('Investment'), 'investments');
assert.equal(groupKeyFor('Retirement'), 'investments');
assert.equal(groupKeyFor('Crédito'), 'credit');
assert.equal(groupKeyFor('Credit Card'), 'credit');
assert.equal(groupKeyFor('Loan'), 'loans');
assert.equal(groupKeyFor('Mortgage'), 'loans');
assert.equal(groupKeyFor('Business'), 'other');
assert.equal(groupKeyFor(undefined), 'other');

// Net worth mirrors Account.net_worth_value, quirks included.
assert.equal(netWorthContribution(account({ total: 100 })), 100);
assert.equal(netWorthContribution(account({ account_type: 'Loan', total: 400 })), -400);
assert.equal(
  netWorthContribution(
    account({ account_type: 'Credit Card', total: 300, credit_limit: 1000 }),
  ),
  -700,
);
assert.equal(netWorthContribution(account({ account_type: 'Credit Card', total: 300 })), 0);

// Utilisation and health badges.
assert.equal(creditUtilization(account({ total: 1000 })), null);
assert.equal(
  creditUtilization(
    account({ account_type: 'Credit Card', total: 750, credit_limit: 1000 }),
  ),
  0.25,
);
assert.equal(creditUtilization(account({ account_type: 'Credit Card', total: 1000 })), null);
assert.deepEqual(
  healthBadge(account({ account_type: 'Credit Card', total: 750, credit_limit: 1000 })),
  { label: '25% used', tone: 'good' },
);
assert.deepEqual(
  healthBadge(account({ account_type: 'Credit Card', total: 450, credit_limit: 1000 })),
  { label: '55% used', tone: 'warn' },
);
assert.deepEqual(
  healthBadge(account({ account_type: 'Credit Card', total: 150, credit_limit: 1000 })),
  { label: '85% used', tone: 'bad' },
);
assert.deepEqual(healthBadge(account({ total: -20 })), { label: 'Overdrawn', tone: 'bad' });
assert.equal(healthBadge(account({ total: 20 })), null);

const accounts = [
  account({ id: 1, account_name: 'Checking', account_type: 'Checking', bank: 'BBVA', institution_name: 'BBVA', total: 100 }),
  account({
    id: 2,
    account_name: 'Credit',
    account_type: 'Credit Card',
    bank: 'BBVA',
    institution_name: 'BBVA',
    total: 300,
    credit_limit: 1000,
  }),
  account({ id: 3, account_name: 'Emergency', account_type: 'Savings', bank: 'Banorte', institution_name: 'Banorte', total: 50 }),
  account({
    id: 4,
    account_name: 'Card 2',
    account_type: 'Crédito',
    bank: 'Banorte',
    institution_name: 'Banorte',
    total: 1000,
    credit_limit: 1000,
  }),
];

// Grouping: fixed order, empty groups dropped, subtotal per group.
const groups = groupAccounts(accounts);
assert.deepEqual(
  groups.map((group) => group.key),
  ['cash', 'savings', 'credit'],
);
assert.equal(groups[0].subtotal, 100);
assert.equal(groups[1].subtotal, 50);
assert.equal(groups[2].subtotal, -700);
assert.deepEqual(groupAccounts([]), []);

// Institution grouping: one bank holds mixed types, each optional.
const byInstitution = groupByInstitution(accounts);
assert.deepEqual(byInstitution.map((group) => group.bank), ['Banorte', 'BBVA']);
assert.deepEqual(byInstitution.map((group) => group.accounts.length), [2, 2]);
assert.equal(byInstitution[0].subtotal, 50); // savings 50 + fully available card 0
assert.equal(byInstitution[1].subtotal, -600); // checking 100 + card debt -700
assert.deepEqual(groupByInstitution([]), []);

// Cash is held nowhere, so it lands in its own bucket, always last.
assert.deepEqual(
  groupByInstitution([
    account({ id: 9, institution_name: '' }),
    account({ id: 10, institution_name: 'BBVA' }),
    account({ id: 11, institution_name: '   ' }),
  ]).map((group) => group.bank),
  ['BBVA', NO_INSTITUTION],
);

// Search spans name / bank / type; the group filter narrows to one bucket.
assert.equal(filterAccounts(accounts, 'banorte').length, 2);
assert.equal(filterAccounts(accounts, 'card').length, 2); // matches name *and* type
assert.equal(filterAccounts(accounts, '', 'credit').length, 2);
assert.equal(filterAccounts(accounts, '', 'savings').length, 1);
assert.equal(filterAccounts(accounts, 'nothing').length, 0);
assert.equal(filterAccounts(accounts, '', 'all').length, 4);

// Sorting by name and by net worth contribution.
assert.deepEqual(
  sortAccounts(accounts, 'name').map((item) => item.account_name),
  ['Card 2', 'Checking', 'Credit', 'Emergency'],
);
assert.deepEqual(sortAccounts(accounts, '-networth').map((item) => item.id), [1, 3, 4, 2]);
assert.deepEqual(sortAccounts(accounts, 'bank').map((item) => item.id), [3, 4, 1, 2]);

// --- Dashboard top area -------------------------------------------------
// Available cash counts checking + savings, never a card's available credit.
assert.equal(availableCash(accounts), 150); // 100 checking + 50 savings
assert.equal(availableCash([account({ account_type: 'Credit Card', total: 300, credit_limit: 1000 })]), 0);

// Investments cover both Investment and Retirement.
assert.equal(
  investmentsTotal([
    account({ account_type: 'Investment', total: 900 }),
    account({ account_type: 'Retirement', total: 400 }),
    account({ account_type: 'Savings', total: 50 }),
  ]),
  1300,
);

// Card debt: only cards with a limit count, and overpayment never shows as credit.
assert.deepEqual(
  cardDebt([
    account({ account_type: 'Credit Card', total: 300, credit_limit: 1000 }),
    account({ account_type: 'Credit Card', total: 300 }), // no limit recorded
    account({ account_type: 'Loan', total: 400, credit_limit: 9000 }), // not a card
    account({ account_type: 'Credit Card', total: 1200, credit_limit: 1000 }), // overpaid
  ]),
  { limit: 2000, used: 700, cards: 2 },
);

// Month flow: scoped to the month of `at`, transfers excluded from both sides.
const at = new Date(2026, 9, 15); // October 2026, local time
const flow = monthFlow(
  [
    { transaction_type: 'Income', total: 1000, date: '2026-10-02' },
    { transaction_type: 'Expense', total: -250, date: '2026-10-04' },
    { transaction_type: 'Transfer', total: 500, date: '2026-10-05' },
    { transaction_type: 'Income', total: 9999, date: '2026-09-30' },
    { transaction_type: 'Expense', total: -1, date: 'garbage' },
  ],
  at,
);
assert.deepEqual(flow, { income: 1000, expense: 250, net: 750 });

// Undated transactions must not blank the cards: the whole list is the fallback.
assert.deepEqual(
  monthFlow(
    [
      { transaction_type: 'Income', total: 10, date: 'garbage' },
      { transaction_type: 'Expense', total: -4, date: '' },
    ],
    at,
  ),
  { income: 10, expense: 4, net: 6 },
);
assert.deepEqual(monthFlow([], at), { income: 0, expense: 0, net: 0 });

// Regression: a month with no activity is a verified zero, never
// all-time activity presented under the current-month label (the
// audited snapshot showed every transaction's totals as "October").
const earlierMonthsOnly = [
  { transaction_type: 'Income', total: 31498.56, date: '2026-08-15' },
  { transaction_type: 'Expense', total: -35140.46, date: '2026-09-20' },
  { transaction_type: 'Transfer', total: 3000, date: '2026-09-17' },
];
assert.deepEqual(
  monthFlow(earlierMonthsOnly, at),
  { income: 0, expense: 0, net: 0 },
  'an empty month must not fall back to all-time activity',
);

// Month attribution uses calendar semantics: boundary days stay in
// their own month even where midnight UTC lands on the previous day
// for viewers west of UTC. Pinned to America/Mexico_City (UTC-6).
const boundaryProbe = "import {monthFlow} from './accountGroups.ts';"
  + "const rows = ["
  + "  {transaction_type:'Income',total:5,date:'2026-10-01'},"
  + "  {transaction_type:'Income',total:7,date:'2026-09-30'},"
  + "];"
  + "process.stdout.write(String(monthFlow(rows, new Date(2026, 9, 15)).income));";
const boundaryOut = execFileSync(process.execPath, ['-e', boundaryProbe], {
  cwd: import.meta.dirname,
  env: { ...process.env, TZ: 'America/Mexico_City' },
  encoding: 'utf8',
});
assert.equal(boundaryOut, '5', 'a month-boundary day was attributed to the wrong month');

// Snapshot = net worth (100 + 50 - 700 - 0), not the sum of raw balances.
const snapshot = dashboardSnapshot(accounts, [], at);
assert.equal(snapshot.netWorth, -550);
assert.equal(snapshot.availableCash, 150);
assert.deepEqual(snapshot.card, { limit: 2000, used: 700, cards: 2 }); // id 4 is fully available credit
assert.equal(snapshot.investments, 0);
assert.deepEqual(snapshot.flow, { income: 0, expense: 0, net: 0 });

console.log('accountGroups: all checks passed');
