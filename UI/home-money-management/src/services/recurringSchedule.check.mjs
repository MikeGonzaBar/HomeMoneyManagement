// Runnable check for the recurring schedule wording and range rule.
//   node --experimental-strip-types src/services/recurringSchedule.check.mjs
import assert from 'node:assert/strict';
import {
  advanceCalendarDate,
  isRecurrenceRangeValid,
  scheduleLabel,
  schedulePreview,
} from './recurringSchedule.ts';

assert.equal(scheduleLabel('monthly', 1, null), 'Every month · forever');
assert.equal(scheduleLabel('monthly', 2), 'Every 2 months · forever');
assert.equal(scheduleLabel('weekly', 3), 'Every 3 weeks · forever');
assert.equal(scheduleLabel('daily', 1, '2027-01-01'), 'Every day · until Jan 1, 2027');
assert.equal(scheduleLabel('yearly', 1), 'Every year · forever');
// Bad input falls back to a readable default instead of "Every NaN undefineds".
assert.equal(scheduleLabel('monthly', 0), 'Every month · forever');

// start_date is the first occurrence; the following occurrence advances one interval.
assert.equal(advanceCalendarDate('2026-11-26', 'monthly', 1), 'Dec 26, 2026');
assert.equal(advanceCalendarDate('2026-11-26', 'monthly', 2), 'Jan 26, 2027');
assert.equal(advanceCalendarDate('2026-11-26', 'yearly', 1), 'Nov 26, 2027');
assert.equal(advanceCalendarDate('2026-11-26', 'weekly', 2), 'Dec 10, 2026');
assert.equal(advanceCalendarDate('2026-11-26', 'daily', 3), 'Nov 29, 2026');

// Month-end clamp policy mirrors the server: Jan 31 + 1 month -> Feb 28.
assert.equal(advanceCalendarDate('2026-01-31', 'monthly', 1), 'Feb 28, 2026');
assert.equal(advanceCalendarDate('2026-01-31', 'monthly', 2), 'Mar 31, 2026');
// Leap year: Jan 31 + 1 month -> Feb 29 in a leap year.
assert.equal(advanceCalendarDate('2024-01-31', 'monthly', 1), 'Feb 29, 2024');
// Bad input degrades to null instead of a bogus date.
assert.equal(advanceCalendarDate('not-a-date', 'monthly', 1), null);
assert.equal(advanceCalendarDate('2026-11-26', 'unknown', 1), null);

// Auditable preview labels first due and next occurrence separately.
assert.equal(
  schedulePreview('2026-11-26', 'monthly', 1, null),
  'First due Nov 26, 2026 · then Dec 26, 2026 · repeats monthly forever.',
);
assert.equal(
  schedulePreview('2026-11-26', 'monthly', 2, null),
  'First due Nov 26, 2026 · then Jan 26, 2027 · repeats every 2 months forever.',
);
assert.equal(
  schedulePreview('2026-11-26', 'monthly', 1, '2027-01-01'),
  'First due Nov 26, 2026 · then Dec 26, 2026 · repeats monthly until Jan 1, 2027.',
);
assert.equal(
  schedulePreview('2026-01-31', 'monthly', 1, null),
  'First due Jan 31, 2026 · then Feb 28, 2026 · repeats monthly forever.',
);

assert.equal(isRecurrenceRangeValid('2026-11-26', ''), true);
assert.equal(isRecurrenceRangeValid('2026-11-26', null), true);
assert.equal(isRecurrenceRangeValid('2026-11-26', '2026-11-26'), true);
assert.equal(isRecurrenceRangeValid('2026-11-26', '2026-11-25'), false);
assert.equal(isRecurrenceRangeValid('', '2026-11-25'), false);

console.log('recurringSchedule: all checks passed');
