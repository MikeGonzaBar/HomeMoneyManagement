// Runnable check for the recurring schedule wording and range rule.
//   node --experimental-strip-types src/services/recurringSchedule.check.mjs
import assert from 'node:assert/strict';
import { isRecurrenceRangeValid, scheduleLabel } from './recurringSchedule.ts';

assert.equal(scheduleLabel('monthly', 1, null), 'Every month · forever');
assert.equal(scheduleLabel('monthly', 2), 'Every 2 months · forever');
assert.equal(scheduleLabel('weekly', 3), 'Every 3 weeks · forever');
assert.equal(scheduleLabel('daily', 1, '2027-01-01'), 'Every day · until Jan 1, 2027');
assert.equal(scheduleLabel('yearly', 1), 'Every year · forever');
// Bad input falls back to a readable default instead of "Every NaN undefineds".
assert.equal(scheduleLabel('monthly', 0), 'Every month · forever');

assert.equal(isRecurrenceRangeValid('2026-11-26', ''), true);
assert.equal(isRecurrenceRangeValid('2026-11-26', null), true);
assert.equal(isRecurrenceRangeValid('2026-11-26', '2026-11-26'), true);
assert.equal(isRecurrenceRangeValid('2026-11-26', '2026-11-25'), false);
assert.equal(isRecurrenceRangeValid('', '2026-11-25'), false);

console.log('recurringSchedule: all checks passed');
