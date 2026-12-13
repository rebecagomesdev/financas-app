export type TransactionType = 'income' | 'expense' | 'transfer';

export interface Account {
  id: string;
  name: string;
  institution: string;
  color: string;
  balance: number;
}

export interface CreditCard {
  id: string;
  name: string;
  brand: string;
  color: string;
  closingDay: number;
  dueDay: number;
  limit: number;
  /** 0..1 — share of this card's spending paid by the owner in shared use */
  ownerShare: number;
  shared: boolean;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  kind: TransactionType;
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  /** null when paid with a credit card */
  accountId: string | null;
  cardId: string | null;
  /** Real world date the purchase/income happened */
  date: string;
  /** Month the credit card charge lands on the invoice (YYYY-MM), computed from closing day */
  invoiceMonth: string | null;
  paid: boolean;
  shared: boolean;
  /** 0..1 share of the amount paid by the owner when shared */
  ownerShare: number;
  installments?: {
    total: number;
    current: number;
    groupId: string;
  };
  recurrence?: 'monthly' | null;
}

export interface PlannedItem {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  kind: 'fixed' | 'variable';
  categoryId: string;
  /** YYYY-MM */
  month: string;
  paid: boolean;
  shared: boolean;
  ownerShare: number;
  cardId: string | null;
}
