import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Plus, Search, Trash2, Repeat } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Badge, Button, Card, Field, Modal, MoneyText, inputClass } from '@/components/ui';
import { makeCardPurchase, useFinance } from '@/lib/store';
import { monthKey, monthLabel } from '@/lib/finance';
import type { Transaction, TransactionType } from '@/lib/types';

type FilterKind = 'all' | 'income' | 'expense' | 'transfer' | 'shared' | 'card';

const FILTERS: { key: FilterKind; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'income', label: 'Receitas' },
  { key: 'expense', label: 'Despesas' },
  { key: 'card', label: 'Cartão' },
  { key: 'shared', label: 'Compartilhadas' },
];

export function TransactionsPage() {
  const { accounts, cards, categories, transactions, addTransaction, deleteTransaction, toggleTransactionPaid } =
    useFinance();
  const [filter, setFilter] = useState<FilterKind>('all');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    type: 'expense' as TransactionType,
    categoryId: 'cat-mercado',
    accountId: accounts[0]?.id ?? '',
    cardId: '',
    date: new Date().toISOString().slice(0, 10),
    recurrence: false,
    shared: false,
    ownerShare: '50',
  });

  const filtered = useMemo(() => {
    let list = [...transactions];
    if (filter === 'income') list = list.filter((t) => t.type === 'income');
    else if (filter === 'expense') list = list.filter((t) => t.type === 'expense' && t.cardId === null);
    else if (filter === 'card') list = list.filter((t) => t.cardId !== null);
    else if (filter === 'shared') list = list.filter((t) => t.shared);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((t) => t.description.toLowerCase().includes(q));
    }
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, filter, search]);

  const handleAdd = () => {
    if (!form.description.trim() || !form.amount) return;
    const isCard = form.type === 'expense' && form.cardId !== '';
    const card = cards.find((c) => c.id === form.cardId);
    const shared = form.shared;
    const ownerShare = shared ? parseInt(form.ownerShare) / 100 : 1;
    if (isCard && card) {
      addTransaction(
        makeCardPurchase({
          description: form.description.trim(),
          amount: parseFloat(form.amount),
          categoryId: form.categoryId,
          cardId: card.id,
          date: form.date,
          closingDay: card.closingDay,
          paid: false,
          shared,
          ownerShare,
        }),
      );
    } else {
      addTransaction({
        description: form.description.trim(),
        amount: parseFloat(form.amount),
        type: form.type,
        categoryId: form.categoryId,
        accountId: form.accountId || accounts[0]?.id || null,
        cardId: null,
        date: form.date,
        invoiceMonth: null,
        paid: form.type === 'income',
        shared,
        ownerShare,
        recurrence: form.recurrence ? 'monthly' : null,
      });
    }
    setOpen(false);
    setForm((f) => ({
      ...f,
      description: '',
      amount: '',
      recurrence: false,
      shared: false,
    }));
  };

  const typeIcon = (t: Transaction) => {
    if (t.type === 'income') return <ArrowDownLeft size={15} />;
    if (t.type === 'transfer') return <ArrowLeftRight size={15} />;
    return <ArrowUpRight size={15} />;
  };

  const sourceLabel = (t: Transaction) => {
    if (t.cardId) return cards.find((c) => c.id === t.cardId)?.name ?? 'Cartão';
    return accounts.find((a) => a.id === t.accountId)?.name ?? '—';
  };

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of filtered) {
      const key = t.date.slice(0, 7);
      const arr = map.get(key) ?? [];
      arr.push(t);
      map.set(key, arr);
    }
    return [...map.entries()];
  }, [filtered]);

  const currentMonth = monthKey(new Date());

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Movimentações"
        subtitle="Receitas, despesas e transferências"
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus size={16} />
            Nova movimentação
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              filter === f.key
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
                : 'bg-white text-stone-500 ring-1 ring-stone-200 hover:bg-stone-50'
            }`}
          >
            {f.label}
          </button>
        ))}
        <div className="relative ml-auto">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            className={`${inputClass} w-52 pl-8`}
            placeholder="Buscar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {grouped.length === 0 ? (
        <Card className="p-8 text-center text-sm text-stone-400">Nenhuma movimentação encontrada.</Card>
      ) : (
        <div className="space-y-4">
          {grouped.map(([m, list]) => (
            <Card key={m} className="p-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
                {m === currentMonth ? monthLabel(m) + ' · mês atual' : monthLabel(m)}
              </p>
              <div className="divide-y divide-stone-100">
                {list.map((t) => {
                  const cat = categories.find((c) => c.id === t.categoryId);
                  return (
                    <div key={t.id} className="group flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            t.type === 'income'
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'bg-stone-100 text-stone-500'
                          }`}
                        >
                          {typeIcon(t)}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 truncate text-sm font-medium text-stone-800">
                            {t.description}
                            {t.recurrence === 'monthly' && (
                              <Repeat size={12} className="shrink-0 text-emerald-500" />
                            )}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span
                              className="rounded px-1.5 text-[10px] font-medium"
                              style={{ backgroundColor: `${cat?.color}1a`, color: cat?.color }}
                            >
                              {cat?.name}
                            </span>
                            <span className="text-[10px] text-stone-400">{sourceLabel(t)}</span>
                            {t.shared && (
                              <Badge tone="info">
                                {Math.round(t.ownerShare * 100)}% seu
                              </Badge>
                            )}
                            {t.installments && (
                              <Badge tone="default">
                                {t.installments.current}/{t.installments.total}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          onClick={() => toggleTransactionPaid(t.id)}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                            t.paid
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-stone-100 text-stone-400 hover:bg-stone-200'
                          }`}
                        >
                          {t.paid ? 'paga' : 'pendente'}
                        </button>
                        <MoneyText
                          value={t.type === 'income' ? t.amount : -t.amount}
                          signed
                          tone={t.type === 'income' ? 'positive' : 'default'}
                          className="text-sm font-semibold"
                        />
                        <button
                          onClick={() => deleteTransaction(t.id)}
                          className="rounded-lg p-1.5 text-stone-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100"
                          aria-label="Excluir"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* New transaction modal */}
      <Modal open={open} onClose={() => setOpen(false)} title="Nova movimentação">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { key: 'expense', label: 'Despesa' },
                { key: 'income', label: 'Receita' },
                { key: 'transfer', label: 'Transferência' },
              ] as const
            ).map(({ key, label }) => (
              <button
                key={key}
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    type: key,
                    categoryId: key === 'income' ? 'cat-salario' : 'cat-mercado',
                  }))
                }
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  form.type === key
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-stone-200 text-stone-500 hover:border-stone-300'
                } ${key === 'transfer' ? 'col-span-2' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>
          <Field label="Descrição">
            <input
              className={inputClass}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Ex.: Mercado, Salário..."
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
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
            <Field label="Data">
              <input
                className={inputClass}
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              />
            </Field>
          </div>
          <Field label="Categoria">
            <select
              className={inputClass}
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
            >
              {categories
                .filter((c) => (form.type === 'income' ? c.kind === 'income' : c.kind === 'expense'))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </Field>
          {form.type === 'expense' && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Conta">
                <select
                  className={inputClass}
                  value={form.cardId ? '' : form.accountId}
                  onChange={(e) => setForm((f) => ({ ...f, accountId: e.target.value, cardId: '' }))}
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ou cartão">
                <select
                  className={inputClass}
                  value={form.cardId}
                  onChange={(e) => setForm((f) => ({ ...f, cardId: e.target.value }))}
                >
                  <option value="">Na conta</option>
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}
          {form.type !== 'transfer' && (
            <>
              <label className="flex items-center gap-2 text-sm text-stone-600">
                <input
                  type="checkbox"
                  checked={form.recurrence}
                  onChange={(e) => setForm((f) => ({ ...f, recurrence: e.target.checked }))}
                  className="h-4 w-4 rounded border-stone-300 accent-emerald-600"
                />
                Recorrente (repete todo mês)
              </label>
              <label className="flex items-center gap-2 text-sm text-stone-600">
                <input
                  type="checkbox"
                  checked={form.shared}
                  onChange={(e) => setForm((f) => ({ ...f, shared: e.target.checked }))}
                  className="h-4 w-4 rounded border-stone-300 accent-emerald-600"
                />
                Despesa compartilhada
              </label>
              {form.shared && (
                <Field label={`Sua parte: ${form.ownerShare}%`}>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={form.ownerShare}
                    onChange={(e) => setForm((f) => ({ ...f, ownerShare: e.target.value }))}
                    className="w-full accent-emerald-600"
                  />
                </Field>
              )}
            </>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAdd}>Salvar</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
