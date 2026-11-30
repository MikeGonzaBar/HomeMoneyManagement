export interface CategorySpendingMonth {
  categories: Record<string, number>;
}

export function spendingMonthTotal(month: CategorySpendingMonth): number {
  return Object.values(month.categories).reduce(
    (total, amount) => total + Math.max(0, Number(amount) || 0),
    0,
  );
}

export function maxSpendingMonthTotal(months: CategorySpendingMonth[]): number {
  return months.reduce((maximum, month) => Math.max(maximum, spendingMonthTotal(month)), 0);
}

export function categoryMonthHeight(month: CategorySpendingMonth, maximum: number): string {
  return `${maximum > 0 ? (spendingMonthTotal(month) / maximum) * 100 : 0}%`;
}

export function categoryBarHeight(month: CategorySpendingMonth, category: string): string {
  const total = spendingMonthTotal(month);
  const amount = Math.max(0, Number(month.categories[category]) || 0);
  return `${total > 0 ? (amount / total) * 100 : 0}%`;
}
