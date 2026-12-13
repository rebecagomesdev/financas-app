import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Account, Category, CreditCard, PlannedItem, Transaction } from './types';
import { invoiceMonthFor, uid } from './finance';
import * as seed from './seed';

interface FinanceState {
  accounts: Account[];
  cards: CreditCard[];
  categories: Category[];
  transactions: Transaction[];
  plannedItems: PlannedItem[];

  addTransaction: (t: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  toggleTransactionPaid: (id: string) => void;

  addPlannedItem: (p: Omit<PlannedItem, 'id'>) => void;
  deletePlannedItem: (id: string) => void;

  addAccount: (a: Omit<Account, 'id'>) => void;
  addCard: (c: Omit<CreditCard, 'id'>) => void;
}

const FinanceContext = createContext<FinanceState | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<Account[]>(seed.accounts);
  const [cards, setCards] = useState<CreditCard[]>(seed.cards);
  const [categories] = useState<Category[]>(seed.categories);
  const [transactions, setTransactions] = useState<Transaction[]>(seed.transactions);
  const [plannedItems, setPlannedItems] = useState<PlannedItem[]>(seed.plannedItems);

  const addTransaction = useCallback((t: Omit<Transaction, 'id'>) => {
    setTransactions((prev) => [
      { ...t, id: uid('tx') },
      ...prev,
    ]);
  }, []);

  const updateTransaction = useCallback((id: string, patch: Partial<Transaction>) => {
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleTransactionPaid = useCallback((id: string) => {
    setTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, paid: !t.paid } : t)));
  }, []);

  const addPlannedItem = useCallback((p: Omit<PlannedItem, 'id'>) => {
    setPlannedItems((prev) => [...prev, { ...p, id: uid('plan') }]);
  }, []);

  const deletePlannedItem = useCallback((id: string) => {
    setPlannedItems((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const addAccount = useCallback((a: Omit<Account, 'id'>) => {
    setAccounts((prev) => [...prev, { ...a, id: uid('acc') }]);
  }, []);

  const addCard = useCallback((c: Omit<CreditCard, 'id'>) => {
    setCards((prev) => [...prev, { ...c, id: uid('card') }]);
  }, []);

  const value = useMemo<FinanceState>(
    () => ({
      accounts,
      cards,
      categories,
      transactions,
      plannedItems,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      toggleTransactionPaid,
      addPlannedItem,
      deletePlannedItem,
      addAccount,
      addCard,
    }),
    [
      accounts,
      cards,
      categories,
      transactions,
      plannedItems,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      toggleTransactionPaid,
      addPlannedItem,
      deletePlannedItem,
      addAccount,
      addCard,
    ],
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceState {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}

/** Creates a card purchase, computing the invoice month from the card's closing day */
export function makeCardPurchase(input: {
  description: string;
  amount: number;
  categoryId: string;
  cardId: string;
  date: string;
  closingDay: number;
  paid?: boolean;
  shared?: boolean;
  ownerShare?: number;
  installments?: Transaction['installments'];
}): Omit<Transaction, 'id'> {
  return {
    description: input.description,
    amount: input.amount,
    type: 'expense',
    categoryId: input.categoryId,
    accountId: null,
    cardId: input.cardId,
    date: input.date,
    invoiceMonth: invoiceMonthFor(input.date, input.closingDay),
    paid: input.paid ?? false,
    shared: input.shared ?? false,
    ownerShare: input.ownerShare ?? 1,
    installments: input.installments,
    recurrence: null,
  };
}
