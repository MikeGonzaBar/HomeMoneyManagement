/**
 * Human wording for a recurring rule's cadence, shared by the Recurring page
 * and the repeat option in the transaction dialog. See recurringSchedule.check.mjs.
 */
import { formatCalendarDate } from './calendarDate.ts'

const UNITS: Record<string, string> = {
  daily: 'day',
  weekly: 'week',
  monthly: 'month',
  yearly: 'year',
}

/** "Every 2 months · until Jan 1, 2027", or "Every month · forever". */
export function scheduleLabel(
  frequency: string,
  interval: number,
  endDate?: string | null,
): string {
  const count = Number.isFinite(interval) && interval > 0 ? Math.floor(interval) : 1
  const unit = UNITS[frequency] ?? frequency
  const every = count === 1 ? `Every ${unit}` : `Every ${count} ${unit}s`
  return endDate ? `${every} · until ${formatCalendarDate(endDate)}` : `${every} · forever`
}

/** True when the optional end date is empty or on/after the start date. */
export function isRecurrenceRangeValid(startDate: string, endDate?: string | null): boolean {
  if (!endDate) return true
  if (!startDate) return false
  // Both are YYYY-MM-DD, so a string comparison is a date comparison.
  return endDate >= startDate
}
