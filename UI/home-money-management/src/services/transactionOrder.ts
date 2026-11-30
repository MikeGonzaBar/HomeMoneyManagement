export interface OrderedTransaction {
  id: number;
  date: string;
  title: string;
  category: string;
}

export function filterAndOrderTransactions<T extends OrderedTransaction>(
  transactions: T[],
  searchQuery: string,
): T[] {
  const query = searchQuery.trim().toLowerCase();
  return transactions
    .filter((transaction) => !query
      || transaction.title.toLowerCase().includes(query)
      || transaction.category.toLowerCase().includes(query))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}
