/**
 * Pure account-form rules shared by the create/edit dialog.
 *
 * Kept free of Vue so the same rules drive the Create button, the live
 * "Still needed" summary and the request payload, and can be checked without
 * mounting the dialog. See accountForm.check.mjs.
 *
 * Balance contract follows the API: `total` is the balance for assets,
 * *available* credit for credit cards and the amount owed for loans.
 */
import { normalizeType } from './accountGroups.ts'
import { toMoneyNumber } from './money.ts'

export interface AccountFormValues {
  account_type: string
  account_name: string
  bank: string
  total: number | string
  credit_limit?: number | string | null
}

export interface AccountPayload {
  account_type: string
  account_name: string
  bank: string
  total: number
  credit_limit: number | null
}

/** Institution is meaningful (and required) only for bank-issued accounts. */
const INSTITUTION_REQUIRED = new Set(['checking', 'savings', 'débito', 'debit', 'credit', 'crédito'])
const CASH_TYPES = new Set(['efectivo', 'cash'])

export function isCashAccount(accountType?: string): boolean {
  return CASH_TYPES.has(normalizeType(accountType).toLowerCase())
}

export function isCreditAccount(accountType?: string): boolean {
  return ['credit', 'crédito'].includes(normalizeType(accountType).toLowerCase())
}

/**
 * Checking, savings, debit and credit accounts belong to an institution, so a
 * bank name is required. Cash, investments, loans, retirement, business and
 * "other" accounts can exist without one.
 */
export function institutionRequiredFor(accountType?: string): boolean {
  return INSTITUTION_REQUIRED.has(normalizeType(accountType).toLowerCase())
}

/** Cash has no institution at all; a disabled empty field is just noise. */
export function showsInstitutionField(accountType?: string): boolean {
  return !isCashAccount(accountType)
}

export function institutionHelperText(accountType?: string): string {
  if (!showsInstitutionField(accountType)) return ''
  if (institutionRequiredFor(accountType)) return 'Required for checking, savings, debit and card accounts.'
  return 'Optional for this account type.'
}

/** Human labels for exactly the fields that are still missing, in form order. */
export function missingAccountFields(form: Partial<AccountFormValues>): string[] {
  const missing: string[] = []
  const accountType = (form.account_type ?? '').trim()
  if (!accountType) missing.push('an account type')
  if (!(form.account_name ?? '').trim()) missing.push('an account name')
  if (institutionRequiredFor(accountType) && !(form.bank ?? '').trim()) {
    missing.push('a bank or institution')
  }
  return missing
}

export function isAccountFormValid(form: Partial<AccountFormValues>): boolean {
  return missingAccountFields(form).length === 0
}

function joinLabels(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? ''
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`
}

/** "Still needed: an account name and a bank or institution." — empty when valid. */
export function missingAccountSummary(form: Partial<AccountFormValues>): string {
  const missing = missingAccountFields(form)
  if (missing.length === 0) return ''
  return `Still needed: ${joinLabels(missing)}.`
}

/**
 * Request body for POST /accounts/ and PATCH /accounts/details/:user/:id/.
 *
 * `bank` is a NOT NULL column, so an optional/empty institution is sent as `''`
 * rather than omitted. Cash keeps the historical "Efectivo" label so grouped
 * lists still have something to show. `credit_limit` is always present so
 * changing a card into a non-card account clears the old limit.
 */
export function accountPayload(form: Partial<AccountFormValues>): AccountPayload {
  const accountType = (form.account_type ?? '').trim()
  const rawLimit = form.credit_limit
  const hasLimit = rawLimit !== null && rawLimit !== undefined && String(rawLimit).trim() !== ''
  return {
    account_type: accountType,
    account_name: (form.account_name ?? '').trim(),
    bank: isCashAccount(accountType) ? 'Efectivo' : (form.bank ?? '').trim(),
    total: toMoneyNumber(form.total),
    credit_limit: isCreditAccount(accountType) && hasLimit ? toMoneyNumber(rawLimit) : null,
  }
}
