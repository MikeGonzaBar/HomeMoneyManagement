import assert from 'node:assert/strict';
import { transactionActionName, transactionIdentityLabel } from './transactionActionName.ts';

const duplicateDescriptionRows = [
  { id: 1, description: 'Transfer', date: '12 November', account: 'Everyday', amount: '-$50.00' },
  { id: 2, description: 'Transfer', date: '12 November', account: 'Savings', amount: '-$25.00' },
];

const firstEdit = transactionActionName('Edit', duplicateDescriptionRows[0], duplicateDescriptionRows);
const secondEdit = transactionActionName('Edit', duplicateDescriptionRows[1], duplicateDescriptionRows);
const firstDelete = transactionActionName('Delete', duplicateDescriptionRows[0], duplicateDescriptionRows);
const secondDelete = transactionActionName('Delete', duplicateDescriptionRows[1], duplicateDescriptionRows);

assert.equal(firstEdit, 'Edit transaction, Transfer, 12 November, Everyday, -$50.00');
assert.equal(secondEdit, 'Edit transaction, Transfer, 12 November, Savings, -$25.00');
assert.equal(firstDelete, 'Delete transaction, Transfer, 12 November, Everyday, -$50.00');
assert.equal(secondDelete, 'Delete transaction, Transfer, 12 November, Savings, -$25.00');
assert.equal(transactionIdentityLabel(duplicateDescriptionRows[0], duplicateDescriptionRows), 'Transfer, 12 November, Everyday, -$50.00');
assert.equal(new Set([firstEdit, secondEdit, firstDelete, secondDelete]).size, 4);
const reversedRows = [...duplicateDescriptionRows].reverse();
assert.equal(transactionActionName('Edit', reversedRows[0], reversedRows), secondEdit);
assert.equal(transactionActionName('Delete', reversedRows[1], reversedRows), firstDelete);

const indistinguishableRows = [
  { id: 3, description: 'Transfer', date: '12 November', account: 'Everyday', amount: '-$50.00' },
  { id: 4, description: 'Transfer', date: '12 November', account: 'Everyday', amount: '-$50.00' },
];
assert.match(transactionActionName('Edit', indistinguishableRows[0], indistinguishableRows), /occurrence 1$/);
assert.match(transactionActionName('Edit', indistinguishableRows[1], indistinguishableRows), /occurrence 2$/);
assert.match(transactionIdentityLabel(indistinguishableRows[0], indistinguishableRows), /occurrence 1$/);
assert.match(transactionIdentityLabel(indistinguishableRows[1], indistinguishableRows), /occurrence 2$/);

console.log('transactionActionName: all checks passed');
