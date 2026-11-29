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

// Adverbial forms for the preview text: "repeats monthly", "repeats weekly"
const FREQUENCY_ADVERBS: Record<string, string> = {
  daily: 'daily',
  weekly: 'weekly',
  monthly: 'monthly',
  yearly: 'yearly',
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

/** Advance a YYYY-MM-DD date by the given frequency/interval. Returns formatted "MMM D, YYYY" or null. */
export function advanceCalendarDate(
  startDate: string,
  frequency: string,
  interval: number,
): string | null {
  const count = Number.isFinite(interval) && interval > 0 ? Math.floor(interval) : 1
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  if (!year || month < 0 || month > 11 || day < 1) return null

  const clampMonth = (targetYear: number, targetMonth: number, sourceDay: number): Date => {
    const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate()
    return new Date(Date.UTC(targetYear, targetMonth, Math.min(sourceDay, lastDay)))
  }
  let result: Date

  switch (frequency) {
    case 'daily':
      result = new Date(Date.UTC(year, month, day + count))
      break
    case 'weekly':
      result = new Date(Date.UTC(year, month, day + count * 7))
      break
    case 'monthly': {
      const targetIndex = year * 12 + month + count
      result = clampMonth(Math.floor(targetIndex / 12), ((targetIndex % 12) + 12) % 12, day)
      break
    }
    case 'yearly':
      result = clampMonth(year + count, month, day)
      break
    default:
      return null
  }

  return result.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/**
 * Auditable preview: "First due <start> · then <next> · repeats <label> [until <end>|forever]."
 * The start_date is the first occurrence; the following occurrence advances one interval.
 */
export function schedulePreview(
  startDate: string,
  frequency: string,
  interval: number,
  endDate?: string | null,
): string {
  const count = Number.isFinite(interval) && interval > 0 ? Math.floor(interval) : 1
  const unit = UNITS[frequency] ?? frequency
  const adverb = FREQUENCY_ADVERBS[frequency] ?? frequency

  const next = advanceCalendarDate(startDate, frequency, count)
  const startMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate)
  const startFmt = startMatch
    ? new Date(Date.UTC(Number(startMatch[1]), Number(startMatch[2]) - 1, Number(startMatch[3]))).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    })
    : 'Invalid date'

  const repeatPart = count === 1 ? `repeats ${adverb}` : `repeats every ${count} ${unit}s`
  const untilPart = endDate ? `until ${formatCalendarDate(endDate)}` : 'forever'

  return `First due ${startFmt} · then ${next} · ${repeatPart} ${untilPart}.`
}