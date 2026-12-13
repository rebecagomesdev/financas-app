import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Plus,
  Trash2,
  Circle,
  CheckCircle2,
} from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Badge, Button, Card, Field, Modal, MoneyText, SectionTitle, inputClass } from '@/components/ui';
import { useFinance } from '@/lib/store';
import {
  addMonths,
  buildInvoice,
  monthKey,
  monthLabel,
  monthOverview,
  monthShortLabel,
} from '@/lib/finance';
import type { PlannedItem } from '@/lib/types';

function MonthNav({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const isCurrent = month === monthKey(new Date());
  return (
    <div className="flex items-center gap-1 rounded-xl border border-stone-200 bg-white p-1 shadow-sm">
      <button
        onClick={() => setMonth(addMonths(month, -1))}
        className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100"
        aria-label="Mês anterior"
      >
        <ChevronLeft size={18} />
      </button>
      <div className="min-w-[130px] text-center">
        <p className="text-sm font-semibold text-stone-800">{monthLabel(month)}</p>
        {isCurrent && <p className="text-[10px] font-medium uppercase tracking-wide text-emerald-600">mês atual</p>}
      </div>
      <button
        onClick={() => setMonth(addMonths(month, 1))}
        className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100"
        aria-label="Próximo mês"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

export function PlanningPage() {
  const { transactions, plannedItems, cards, categories, addPlannedItem, deletePlannedItem } = useFinance();
  const [month, setMonth] = useState(monthKey(new Date()));
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    type: 'expense' as 'income' | 'expense',
    kind: 'fixed' as 'fixed' | 'variable',
    categoryId: 'cat-moradia',
  });

  const overview = useMemo(
    () => monthOverview(month, transactions, plannedItems, cards),
    [month, transactions, plannedItems, cards],
  );

  // 6-month projection from this month on
  const projection = useMemo(() => {
    const months: { key: string; committed: number; free: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const m = addMonths(month, i);
      const o = monthOverview(m, transactions, plannedItems, cards);
      months.push({ key: m, committed: o.committedTotal, free: o.projectedFree });
    }
    return months;
  }, [month, transactions, plannedItems, cards]);
  const projMax = Math.max(...projection.map((p) => Math.abs(p.free)), 1);

  const accountTx = transactions.filter((t) => t.date.startsWith(month) && t.cardId === null);
  const invoices = cards.map((c) => buildInvoice(c, month, transactions)).filter((i) => i.charges.length > 0);
  const items = overview.plannedItems;

  const handleAdd = () => {
    if (!form.description.trim() || !form.amount) return;
    addPlannedItem({
      description: form.description.trim(),
      amount: parseFloat(form.amount),
      type: form.type,
      kind: form.kind,
      categoryId: form.categoryId,
      month,
      paid: false,
      shared: false,
      ownerShare: 1,
      cardId: null,
    });
    setModalOpen(false);
    setForm({ description: '', amount: '', type: 'expense', kind: 'fixed', categoryId: 'cat-moradia' });
  };

  const plannedList = (filter: (p: PlannedItem) => boolean, emptyMsg: string) => {
    const list = items.filter(filter);
    if (list.length === 0) return <p className="py-4 text-center text-sm text-stone-400">{emptyMsg}</p>;
    return (
      <div className="divide-y divide-stone-100">
        {list.map((p) => {
          const cat = categories.find((c) => c.id === p.categoryId);
          return (
            <div key={p.id} className="group flex items-center justify-between gap-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                {p.paid ? (
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
                ) : (
                  <Circle size={16} className="shrink-0 text-stone-300" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-stone-800">{p.description}</p>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="rounded px-1.5 text-[10px] font-medium"
                      style={{ backgroundColor: `${cat?.color}1a`, color: cat?.color }}
                    >
                      {cat?.name}
                    </span>
                    <Badge tone={p.kind === 'fixed' ? 'default' : 'info'}>
                      {p.kind === 'fixed' ? 'fixa' : 'variável'}
                    </Badge>
                    {p.shared && <Badge tone="info">compartilhada</Badge>}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <MoneyText
                  value={p.type === 'income' ? p.amount : -p.amount}
                  signed
                  tone={p.type === 'income' ? 'positive' : 'default'}
                  className="text-sm font-semibold"
                />
                <button
                  onClick={() => deletePlannedItem(p.id)}
                  className="rounded-lg p-1.5 text-stone-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100"
                  aria-label="Remover"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Planejamento mensal"
        subtitle="Tudo o que está previsto para o período"
        action={<MonthNav month={month} setMonth={setMonth} />}
      />

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            icon: TrendingUp,
            label: 'Receitas',
            value: overview.incomeReceived + overview.incomePlanned,
            tone: 'positive' as const,
          },
          {
            icon: TrendingDown,
            label: 'Despesas',
            value: overview.expensePaid + overview.expensePlanned,
            tone: 'negative' as const,
          },
          {
            icon: CreditCard,
            label: 'Faturas',
            value: overview.cardBillsOwnerShare,
            tone: 'warning' as const,
          },
          {
            icon: CalendarDays,
            label: 'Livre projetado',
            value: overview.projectedFree,
            tone: 'default' as const,
          },
        ].map(({ icon: Icon, label, value, tone }) => (
          <Card key={label} className="p-4">
            <div className="flex items-center gap-1.5 text-stone-500">
              <Icon size={14} />
              <span className="text-[11px] font-medium">{label}</span>
            </div>
            <p className="mt-1.5 text-base font-bold sm:text-lg">
              <MoneyText value={value} tone={tone} />
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* Planned items */}
        <Card className="p-5">
          <SectionTitle
            title="Previsões do mês"
            action={
              <Button variant="subtle" onClick={() => setModalOpen(true)}>
                <Plus size={15} />
                Adicionar
              </Button>
            }
          />
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone-400">
              Nenhuma previsão cadastrada para este mês.
            </p>
          ) : (
            <>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-emerald-600">Receitas</p>
              {plannedList((p) => p.type === 'income', 'Nenhuma receita prevista.')}
              <p className="mb-1 mt-4 text-xs font-medium uppercase tracking-wide text-rose-500">Despesas</p>
              {plannedList((p) => p.type === 'expense', 'Nenhuma despesa prevista.')}
            </>
          )}
        </Card>

        <div className="space-y-4">
          {/* Account movements */}
          <Card className="p-5">
            <SectionTitle title="Movimentações nas contas" />
            {accountTx.length === 0 ? (
              <p className="py-4 text-center text-sm text-stone-400">Nenhuma movimentação em conta.</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {accountTx.map((t) => {
                  const cat = categories.find((c) => c.id === t.categoryId);
                  return (
                    <div key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {t.paid ? (
                          <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
                        ) : (
                          <Circle size={16} className="shrink-0 text-stone-300" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-stone-800">{t.description}</p>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="rounded px-1.5 text-[10px] font-medium"
                              style={{ backgroundColor: `${cat?.color}1a`, color: cat?.color }}
                            >
                              {cat?.name}
                            </span>
                            {t.shared && <Badge tone="info">compartilhada</Badge>}
                          </div>
                        </div>
                      </div>
                      <MoneyText
                        value={t.type === 'income' ? t.amount : -t.amount}
                        signed
                        tone={t.type === 'income' ? 'positive' : 'default'}
                        className="shrink-0 text-sm font-semibold"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Card invoices due this month */}
          <Card className="p-5">
            <SectionTitle title="Faturas com vencimento neste mês" />
            {invoices.length === 0 ? (
              <p className="py-4 text-center text-sm text-stone-400">Nenhuma fatura vence neste mês.</p>
            ) : (
              <div className="space-y-3">
                {invoices.map((inv) => {
                  const card = cards.find((c) => c.id === inv.charges[0]?.cardId);
                  const [y, m] = inv.dueDate.split('-');
                  return (
                    <div
                      key={`${card?.id}-${inv.month}`}
                      className="flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-stone-800">{card?.name}</p>
                        <p className="text-xs text-stone-400">
                          vence em {m}/{y}
                        </p>
                      </div>
                      <div className="text-right">
                        <MoneyText value={inv.ownerTotal} tone="warning" className="text-sm font-bold" />
                        {card?.shared && inv.ownerTotal !== inv.total && (
                          <p className="text-[10px] text-stone-400">
                            fatura total {formatTotal(inv.total)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* 6-month projection */}
      <Card className="mt-4 p-5">
        <SectionTitle title="Impacto nos próximos meses" />
        <div className="scrollbar-thin overflow-x-auto">
          <div className="flex min-w-[540px] items-end gap-3" style={{ height: 160 }}>
            {projection.map((p) => {
              const isCurrent = p.key === month;
              const height = Math.max(8, (Math.abs(p.free) / projMax) * 110);
              return (
                <button
                  key={p.key}
                  onClick={() => setMonth(p.key)}
                  className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <MoneyText
                    value={p.free}
                    className={`text-[10px] font-semibold ${isCurrent ? 'text-emerald-700' : 'text-stone-500'}`}
                  />
                  <div
                    className={`w-full rounded-t-lg transition-all group-hover:opacity-80 ${
                      p.free >= 0 ? 'bg-emerald-400 group-hover:bg-emerald-500' : 'bg-rose-300'
                    } ${isCurrent ? 'ring-2 ring-emerald-600 ring-offset-1' : ''}`}
                    style={{ height }}
                  />
                  <span className="text-[10px] font-medium text-stone-400">
                    {monthShortLabel(p.key)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="mt-3 text-xs text-stone-400">
          Clique em um mês para navegarmos até ele. Valores consideram suas previsões e faturas futuras.
        </p>
      </Card>

      {/* Add planned item modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nova previsão">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setForm((f) => ({ ...f, type: 'income' }))}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                form.type === 'income'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                  : 'border-stone-200 text-stone-500 hover:border-stone-300'
              }`}
            >
              <TrendingUp size={16} /> Receita
            </button>
            <button
              onClick={() => setForm((f) => ({ ...f, type: 'expense' }))}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                form.type === 'expense'
                  ? 'border-rose-500 bg-rose-50 text-rose-600'
                  : 'border-stone-200 text-stone-500 hover:border-stone-300'
              }`}
            >
              <TrendingDown size={16} /> Despesa
            </button>
          </div>
          <Field label="Descrição">
            <input
              className={inputClass}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Ex.: Aluguel, Salário..."
            />
          </Field>
          <Field label="Valor (R$)">
            <input
              className={inputClass}
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="0,00"
            />
          </Field>
          <Field label="Tipo">
            <select
              className={inputClass}
              value={form.kind}
              onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value as 'fixed' | 'variable' }))}
            >
              <option value="fixed">Fixa</option>
              <option value="variable">Variável</option>
            </select>
          </Field>
          <Field label="Categoria">
            <select
              className={inputClass}
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
            >
              {categories
                .filter((c) => c.kind === form.type)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAdd}>Salvar previsão</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function formatTotal(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}
