import { useMemo, useState } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Plus,
  Eye,
  EyeOff,
  Users,
} from 'lucide-react';
import type { PageKey } from '@/components/Layout';
import { PageHeader } from '@/components/Layout';
import { Badge, Button, Card, MoneyText, SectionTitle } from '@/components/ui';
import { useFinance } from '@/lib/store';
import {
  buildInvoice,
  expenseByCategory,
  monthKey,
  monthLabel,
  monthOverview,
  totalBalance,
} from '@/lib/finance';

type WidgetKey = 'balance' | 'income' | 'expense' | 'cards' | 'free' | 'byCategory' | 'shared' | 'accounts';

const WIDGET_CATALOG: { key: WidgetKey; label: string; defaultOn: boolean }[] = [
  { key: 'balance', label: 'Saldo em contas', defaultOn: true },
  { key: 'income', label: 'Receitas do mês', defaultOn: true },
  { key: 'expense', label: 'Despesas do mês', defaultOn: true },
  { key: 'cards', label: 'Faturas do mês', defaultOn: true },
  { key: 'free', label: 'Dinheiro livre projetado', defaultOn: true },
  { key: 'byCategory', label: 'Despesas por categoria', defaultOn: true },
  { key: 'shared', label: 'Finanças compartilhadas', defaultOn: false },
  { key: 'accounts', label: 'Contas', defaultOn: true },
];

export function DashboardPage({ onNavigate }: { onNavigate: (p: PageKey) => void }) {
  const { accounts, cards, categories, transactions, plannedItems } = useFinance();
  const month = monthKey(new Date());
  const [expanded, setExpanded] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [visible, setVisible] = useState<Record<WidgetKey, boolean>>(
    () => Object.fromEntries(WIDGET_CATALOG.map((w) => [w.key, w.defaultOn])) as Record<WidgetKey, boolean>,
  );

  const overview = useMemo(
    () => monthOverview(month, transactions, plannedItems, cards),
    [month, transactions, plannedItems, cards],
  );

  const byCategory = useMemo(() => expenseByCategory(transactions, month), [transactions, month]);
  const catMax = byCategory[0]?.total ?? 1;
  const balance = totalBalance(accounts);

  const invoices = cards.map((c) => buildInvoice(c, month, transactions));
  const invoiceTotal = invoices.reduce((s, i) => s + i.ownerTotal, 0);

  const sharedTx = transactions.filter((t) => t.shared && t.date.startsWith(month));
  const owedToMe = sharedTx.reduce((s, t) => s + t.amount * (1 - t.ownerShare), 0);

  const stats = {
    balance: {
      icon: Wallet,
      label: 'Saldo disponível',
      value: balance,
      tone: 'default' as const,
      detail: accounts.map((a) => ({ label: a.name, value: a.balance })),
      footer: `${accounts.length} contas ativas`,
    },
    income: {
      icon: TrendingUp,
      label: 'Receitas do mês',
      value: overview.incomeReceived + overview.incomePlanned,
      tone: 'positive' as const,
      detail: [
        { label: 'Recebido', value: overview.incomeReceived },
        { label: 'Previsto', value: overview.incomePlanned },
      ],
      footer: 'Inclui valores previstos',
    },
    expense: {
      icon: TrendingDown,
      label: 'Despesas do mês',
      value: overview.expensePaid + overview.expensePlanned,
      tone: 'negative' as const,
      detail: [
        { label: 'Pagas (contas)', value: overview.expensePaid },
        { label: 'Previstas', value: overview.expensePlanned },
      ],
      footer: 'Sem faturas de cartão',
    },
    cards: {
      icon: CreditCard,
      label: 'Cartões este mês',
      value: invoiceTotal,
      tone: 'warning' as const,
      detail: invoices.map((i) => ({
        label: cards.find((c) => c.id === i.charges[0]?.cardId)?.name ?? 'Cartão',
        value: i.ownerTotal,
      })),
      footer: 'Sua parte nas faturas',
    },
    free: {
      icon: Sparkles,
      label: 'Dinheiro livre projetado',
      value: overview.projectedFree,
      tone: 'default' as const,
      detail: [
        { label: 'Entradas', value: overview.incomeReceived + overview.incomePlanned },
        { label: 'Comprometido', value: overview.committedTotal },
      ],
      footer: 'Receitas menos compromissos',
    },
  } as const;

  const statWidgets: WidgetKey[] = ['balance', 'income', 'expense', 'cards', 'free'];
  const visibleStats = statWidgets.filter((k) => visible[k]);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Visão geral"
        subtitle={monthLabel(month)}
        action={
          <Button variant="subtle" onClick={() => setCustomizeOpen((v) => !v)}>
            {customizeOpen ? <EyeOff size={16} /> : <Eye size={16} />}
            Personalizar
          </Button>
        }
      />

      {customizeOpen && (
        <Card className="mb-6 p-4">
          <SectionTitle title="Indicadores exibidos" />
          <div className="flex flex-wrap gap-2">
            {WIDGET_CATALOG.map((w) => (
              <button
                key={w.key}
                onClick={() => setVisible((v) => ({ ...v, [w.key]: !v[w.key] }))}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  visible[w.key]
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                }`}
              >
                {visible[w.key] ? 'Ocultar' : 'Mostrar'} {w.label.toLowerCase()}
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Stat cards */}
      <div
        className={`grid gap-4 ${
          visibleStats.length <= 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {visibleStats.map((key) => {
          const s = stats[key as keyof typeof stats];
          if (!s) return null;
          const Icon = s.icon;
          const isOpen = expanded === key;
          return (
            <Card key={key} className="p-5">
              <button
                className="w-full text-left"
                onClick={() => setExpanded(isOpen ? null : key)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2 text-stone-500">
                    <Icon size={16} />
                    <span className="text-xs font-medium">{s.label}</span>
                  </div>
                  {isOpen ? <ChevronUp size={16} className="text-stone-400" /> : <ChevronDown size={16} className="text-stone-400" />}
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight">
                  <MoneyText value={s.value} tone={s.tone} />
                </p>
                <p className="mt-1 text-xs text-stone-400">{s.footer}</p>
                {isOpen && (
                  <div className="mt-3 space-y-1.5 border-t border-stone-100 pt-3">
                    {s.detail.map((d) => (
                      <div key={d.label} className="flex items-center justify-between text-xs">
                        <span className="text-stone-500">{d.label}</span>
                        <MoneyText value={d.value} className="font-medium" />
                      </div>
                    ))}
                  </div>
                )}
              </button>
            </Card>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {visible.byCategory && (
          <Card className="p-5">
            <SectionTitle
              title="Despesas por categoria"
              action={
                <button
                  onClick={() => onNavigate('transactions')}
                  className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
                >
                  Ver movimentações
                </button>
              }
            />
            {byCategory.length === 0 ? (
              <p className="py-6 text-center text-sm text-stone-400">Sem despesas neste mês.</p>
            ) : (
              <div className="space-y-3">
                {byCategory.map(({ categoryId, total }) => {
                  const cat = categories.find((c) => c.id === categoryId);
                  return (
                    <div key={categoryId}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-stone-600">{cat?.name ?? 'Outros'}</span>
                        <MoneyText value={total} className="text-stone-500" />
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${(total / catMax) * 100}%`,
                            backgroundColor: cat?.color ?? '#94a3b8',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        {visible.accounts && (
          <Card className="p-5">
            <SectionTitle
              title="Minhas contas"
              action={
                <button
                  onClick={() => onNavigate('accounts')}
                  className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
                >
                  Gerenciar
                </button>
              }
            />
            <div className="space-y-2">
              {accounts.map((a) => (
                <button
                  key={a.id}
                  onClick={() => onNavigate('accounts')}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-stone-50"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="h-8 w-8 rounded-lg"
                      style={{ backgroundColor: `${a.color}1a`, border: `1px solid ${a.color}40` }}
                    />
                    <div>
                      <p className="text-sm font-medium text-stone-800">{a.name}</p>
                      <p className="text-xs text-stone-400">{a.institution}</p>
                    </div>
                  </div>
                  <MoneyText value={a.balance} className="text-sm font-semibold" />
                </button>
              ))}
            </div>
          </Card>
        )}
      </div>

      {visible.shared && (
        <Card className="mt-4 p-5">
          <SectionTitle title="Finanças compartilhadas" />
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Users size={18} />
            </div>
            <div className="flex-1">
              <p className="text-sm text-stone-600">
                Sua parte a receber de despesas compartilhadas deste mês
              </p>
            </div>
            <MoneyText value={owedToMe} tone="positive" className="text-lg font-bold" />
          </div>
          {sharedTx.length > 0 && (
            <div className="mt-3 space-y-1 border-t border-stone-100 pt-3">
              {sharedTx.slice(0, 4).map((t) => (
                <div key={t.id} className="flex items-center justify-between text-xs">
                  <span className="text-stone-500">{t.description}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone="info">
                      {Math.round(t.ownerShare * 100)}% seu
                    </Badge>
                    <MoneyText value={t.amount} className="text-stone-600" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {customizeOpen && (
        <Card className="mt-6 border-dashed p-4">
          <div className="flex items-center gap-2 text-sm text-stone-500">
            <Plus size={16} />
            Em breve: novos widgets e gráficos poderão ser adicionados aqui conforme o app evolui.
          </div>
        </Card>
      )}
    </div>
  );
}
