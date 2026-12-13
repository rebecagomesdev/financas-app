import { useState } from 'react';
import { Layout } from '@/components/Layout';
import type { PageKey } from '@/components/Layout';
import { FinanceProvider } from '@/lib/store';
import { DashboardPage } from '@/pages/DashboardPage';
import { PlanningPage } from '@/pages/PlanningPage';
import { CardsPage } from '@/pages/CardsPage';
import { AccountsPage } from '@/pages/AccountsPage';
import { TransactionsPage } from '@/pages/TransactionsPage';

function Shell() {
  const [page, setPage] = useState<PageKey>('dashboard');

  return (
    <Layout page={page} onNavigate={setPage}>
      {page === 'dashboard' && <DashboardPage onNavigate={setPage} />}
      {page === 'planning' && <PlanningPage />}
      {page === 'cards' && <CardsPage />}
      {page === 'accounts' && <AccountsPage />}
      {page === 'transactions' && <TransactionsPage />}
    </Layout>
  );
}

export default function App() {
  return (
    <FinanceProvider>
      <Shell />
    </FinanceProvider>
  );
}
