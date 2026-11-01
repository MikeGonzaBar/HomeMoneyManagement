/**
 * Pure transaction-form rules shared by the dialog's Create button and its
 * live "Still needed" summary. See transactionForm.check.mjs.
 */
import { toMoneyNumber } from './money.ts'

export interface TransactionDraft {
  id: number
  owner_id: string
  account_id: string
  title: string
  category: string
  date: string
  total: number | string
  transaction_type: string
  from_account_id: string
  to_account_id: string
}

export interface AccountChoice {
  id: number
  account_name: string
}

export function blankTransactionDraft(): TransactionDraft {
  return {
    id: 0,
    owner_id: '',
    account_id: '',
    title: '',
    category: '',
    date: '',
    total: 0,
    transaction_type: '',
    from_account_id: '',
    to_account_id: '',
  }
}

/**
 * A new expense dated today, with the account preselected when there is only
 * one. Everything else stays blank so the form never guesses a category.
 */
export function newTransactionDraft(accounts: AccountChoice[], today: string): TransactionDraft {
  const draft = blankTransactionDraft()
  draft.transaction_type = 'Expense'
  draft.date = today
  const [onlyAccount] = accounts
  if (accounts.length === 1 && onlyAccount) draft.account_id = String(onlyAccount.id)
  return draft
}

function joinLabels(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? ''
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`
}

/** Human labels for exactly what is missing, in form order. */
export function missingTransactionFields(
  item: Partial<TransactionDraft>,
  accounts: AccountChoice[],
): string[] {
  const missing: string[] = []
  const type = item.transaction_type ?? ''

  if (!type) missing.push('a transaction type')
  if (!item.date) missing.push('a date')
  if (!(item.title ?? '').trim()) missing.push('a title')
  if (!(toMoneyNumber(item.total) > 0)) missing.push('an amount greater than zero')

  if (type === 'Transfer') {
    // Transfers never show a category selector; the API assigns the ledger
    // category, so an empty category is not a blocker here.
    if (accounts.length < 2) {
      missing.push('a second account to record a transfer')
    } else {
      if (!item.from_account_id) missing.push('a from account')
      if (!item.to_account_id) missing.push('a to account')
      if (
        item.from_account_id
        && item.to_account_id
        && String(item.from_account_id) === String(item.to_account_id)
      ) {
        missing.push('two different accounts')
      }
    }
  } else {
    if (!item.account_id) missing.push('an account')
    if (!item.category) missing.push('a category')
  }

  return missing
}

export function isTransactionFormValid(
  item: Partial<TransactionDraft>,
  accounts: AccountChoice[],
): boolean {
  return missingTransactionFields(item, accounts).length === 0
}

/** "Still needed: an account and a category." — empty when the form is valid. */
export function missingTransactionSummary(
  item: Partial<TransactionDraft>,
  accounts: AccountChoice[],
): string {
  const missing = missingTransactionFields(item, accounts)
  if (missing.length === 0) return ''
  return `Still needed: ${joinLabels(missing)}.`
}
