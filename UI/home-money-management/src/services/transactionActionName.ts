export interface TransactionActionRow {
  id: number;
  description: string;
  date: string;
  account: string;
  amount: string;
}

export function transactionIdentityLabel(
  row: TransactionActionRow,
  visibleRows: TransactionActionRow[],
): string {
  const sameRows = visibleRows.filter((candidate) =>
    candidate.description === row.description
    && candidate.date === row.date
    && candidate.account === row.account
    && candidate.amount === row.amount,
  );
  const occurrence = sameRows.length > 1
    ? sameRows.findIndex((candidate) => candidate.id === row.id) + 1
    : 0;
  return `${row.description}, ${row.date}, ${row.account}, ${row.amount}${occurrence > 0 ? `, occurrence ${occurrence}` : ''}`;
}

export function transactionActionName(
  action: 'Edit' | 'Delete',
  row: TransactionActionRow,
  visibleRows: TransactionActionRow[],
): string {
  return `${action} transaction, ${transactionIdentityLabel(row, visibleRows)}`;
}
