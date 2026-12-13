import type { Account, CreditCard, PlannedItem, Transaction } from './types';

/** YYYY-MM key from a Date */
export function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function addMonths(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return monthKey(d);
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} de ${y}`;
}

export function monthShortLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTH_NAMES[m - 1].slice(0, 3)} ${String(y).slice(2)}`;
}

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/**
 * Which invoice month (YYYY-MM) does a purchase on `date` land on,
 * given the card's closing day? Purchases after the closing day fall
 * into the following invoice.
 */
export function invoiceMonthFor(date: string, closingDay: number): string {
  const d = new Date(`${date}T12:00:00`);
  if (d.getDate() > closingDay) {
    d.setMonth(d.getMonth() + 1);
  }
  return monthKey(d);
}

/** Due date of the invoice for a given invoice month */
export function invoiceDueDate(invoiceMonth: string, dueDay: number): string {
  return `${invoiceMonth}-${String(Math.min(dueDay, 28)).padStart(2, '0')}`;
}

export interface InvoiceSummary {
  month: string;
  charges: Transaction[];
  total: number;
  ownerTotal: number;
  dueDate: string;
  paid: boolean;
}

export function buildInvoice(
  card: CreditCard,
  invoiceMonth: string,
  transactions: Transaction[],
): InvoiceSummary {
  const charges = transactions.filter(
    (t) => t.cardId === card.id && t.invoiceMonth === invoiceMonth && t.type === 'expense',
  );
  const total = charges.reduce((s, t) => s + t.amount, 0);
  const ownerTotal = charges.reduce((s, t) => s + t.amount * (t.shared ? t.ownerShare : 1), 0);
  return {
    month: invoiceMonth,
    charges,
    total,
    ownerTotal: card.shared ? ownerTotal : total,
    dueDate: invoiceDueDate(invoiceMonth, card.dueDay),
    paid: charges.length > 0 && charges.every((c) => c.paid),
  };
}

export interface MonthOverview {
  incomeReceived: number;
  incomePlanned: number;
  expensePaid: number;
  expensePlanned: number;
  cardBills: number;
  cardBillsOwnerShare: number;
  plannedItems: PlannedItem[];
  committedTotal: number;
  projectedFree: number;
}

/**
 * Full financial picture for one month: account transactions with a
 * real date in the month, card invoices due in the month, and planning items.
 */
export function monthOverview(
  month: string,
  transactions: Transaction[],
  planned: PlannedItem[],
  cards: CreditCard[],
): MonthOverview {
  const inMonth = transactions.filter((t) => t.date.startsWith(month));

  const incomeReceived = inMonth
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const expensePaid = inMonth
    .filter((t) => t.type === 'expense' && t.cardId === null)
    .reduce((s, t) => s + t.amount, 0);

  // Card invoices whose due date falls in this month
  let cardBills = 0;
  let cardBillsOwnerShare = 0;
  for (const card of cards) {
    const invoice = buildInvoice(card, month, transactions);
    cardBills += invoice.total;
    cardBillsOwnerShare += invoice.ownerTotal;
  }

  const items = planned.filter((p) => p.month === month);
  const incomePlanned = items.filter((p) => p.type === 'income').reduce((s, p) => s + p.amount, 0);
  const expensePlanned = items
    .filter((p) => p.type === 'expense')
    .reduce((s, p) => s + p.amount * (p.shared ? p.ownerShare : 1), 0);

  const committedTotal = expensePaid + cardBillsOwnerShare + expensePlanned;

  return {
    incomeReceived,
    incomePlanned,
    expensePaid,
    expensePlanned,
    cardBills,
    cardBillsOwnerShare,
    plannedItems: items,
    committedTotal,
    projectedFree: incomeReceived + incomePlanned - committedTotal,
  };
}

export function totalBalance(accounts: Account[]): number {
  return accounts.reduce((s, a) => s + a.balance, 0);
}

export function expenseByCategory(
  transactions: Transaction[],
  month: string,
): { categoryId: string; total: number }[] {
  const map = new Map<string, number>();
  for (const t of transactions) {
    if (t.type !== 'expense' || !t.date.startsWith(month)) continue;
    map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
  }
  return [...map.entries()]
    .map(([categoryId, total]) => ({ categoryId, total }))
    .sort((a, b) => b.total - a.total);
}

let seq = 0;
export function uid(prefix = 'id'): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}
