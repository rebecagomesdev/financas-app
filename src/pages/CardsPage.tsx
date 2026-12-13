import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, CreditCard as CardIcon, CalendarClock } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Badge, Button, Card, Field, Modal, MoneyText, Progress, SectionTitle, inputClass } from '@/components/ui';
import { makeCardPurchase, useFinance } from '@/lib/store';
import { addMonths, formatBRL, invoiceMonthFor, monthKey, monthLabel, monthShortLabel } from '@/lib/finance';


export function CardsPage() {
  const { cards, categories, transactions, addTransaction, deleteTransaction, toggleTransactionPaid } = useFinance();
  const [selectedCardId, setSelectedCardId] = useState<string | null>(cards[0]?.id ?? null);
  const [invoiceMonth, setInvoiceMonth] = useState(monthKey(new Date()));
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    categoryId: 'cat-mercado',
    date: new Date().toISOString().slice(0, 10),
    installments: '1',
    shared: false,
  });

  const card = cards.find((c) => c.id === selectedCardId) ?? cards[0];

  const invoice = useMemo(
    () =>
      card
        ? {
            charges: transactions.filter(
              (t) => t.cardId === card.id && t.invoiceMonth === invoiceMonth && t.type === 'expense',
            ),
          }
        : null,
    [card, transactions, invoiceMonth],
  );

  const charges = invoice?.charges ?? [];
  const total = charges.reduce((s, t) => s + t.amount, 0);
  const ownerTotal = charges.reduce((s, t) => s + t.amount * (t.shared ? t.ownerShare : 1), 0);
  const paidTotal = charges.filter((t) => t.paid).reduce((s, t) => s + t.amount, 0);

  const futureByCard = useMemo(() => {
    return cards.map((c) => {
      const future = transactions
        .filter((t) => t.cardId === c.id && t.invoiceMonth && t.invoiceMonth > monthKey(new Date()))
        .reduce((s, t) => s + t.amount, 0);
      return { card: c, future };
    });
  }, [cards, transactions]);

  const handleAddPurchase = () => {
    if (!card || !form.description.trim() || !form.amount) return;
    const amount = parseFloat(form.amount);
    const installments = Math.max(1, parseInt(form.installments) || 1);
    const first = makeCardPurchase({
      description: form.description.trim(),
      amount,
      categoryId: form.categoryId,
      cardId: card.id,
      date: form.date,
      closingDay: card.closingDay,
      shared: form.shared,
      ownerShare: card.shared ? card.ownerShare : 1,
      installments: installments > 1 ? { total: installments, current: 1, groupId: `group-${Date.now()}` } : undefined,
    });
    addTransaction(first);
    // Register the upcoming installment charges as future invoice entries
    for (let i = 1; i < installments; i++) {
      const purchaseDate = new Date(`${form.date}T12:00:00`);
      purchaseDate.setMonth(purchaseDate.getMonth() + i);
      const dateStr = purchaseDate.toISOString().slice(0, 10);
      addTransaction({
        ...makeCardPurchase({
          description: form.description.trim(),
          amount,
          categoryId: form.categoryId,
          cardId: card.id,
          date: dateStr,
          closingDay: card.closingDay,
          shared: form.shared,
          ownerShare: card.shared ? card.ownerShare : 1,
        }),
        installments: { total: installments, current: i + 1, groupId: first.installments?.groupId ?? '' },
        invoiceMonth: invoiceMonthFor(dateStr, card.closingDay),
      });
    }
    setPurchaseOpen(false);
    setForm({
      description: '',
      amount: '',
      categoryId: 'cat-mercado',
      date: new Date().toISOString().slice(0, 10),
      installments: '1',
      shared: false,
    });
  };

  if (!card) {
    return (
      <div className="animate-fade-up">
        <PageHeader title="Cartões de crédito" />
        <Card className="p-8 text-center text-sm text-stone-400">Nenhum cartão cadastrado.</Card>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Cartões de crédito"
        subtitle="Faturas, compras e compromissos futuros"
        action={
          <Button onClick={() => setPurchaseOpen(true)}>
            <Plus size={16} />
            Nova compra
          </Button>
        }
      />

      {/* Card selector */}
      <div className="scrollbar-thin flex gap-3 overflow-x-auto pb-2">
        {cards.map((c) => {
          const active = c.id === card.id;
          return (
            <button
              key={c.id}
              onClick={() => setSelectedCardId(c.id)}
              className={`shrink-0 rounded-2xl p-4 text-left transition ${
                active ? 'shadow-lg' : 'opacity-70 hover:opacity-100'
              }`}
              style={{
                width: 210,
                background: `linear-gradient(135deg, ${c.color} 0%, ${c.color}cc 100%)`,
              }}
            >
              <div className="flex items-center justify-between text-white/80">
                <CardIcon size={16} />
                <span className="text-[10px] font-medium uppercase tracking-wider">{c.brand}</span>
              </div>
              <p className="mt-4 text-sm font-semibold text-white">{c.name}</p>
              <p className="text-[11px] text-white/70">
                fecha dia {c.closingDay} · vence dia {c.dueDay}
              </p>
              {c.shared && (
                <span className="mt-2 inline-block rounded-full bg-white/20 px-2 py-0.5 text-[10px] text-white">
                  compartilhado · {Math.round(c.ownerShare * 100)}% seu
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Invoice month nav + summary */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-stone-200 bg-white p-1 shadow-sm">
          <button
            onClick={() => setInvoiceMonth(addMonths(invoiceMonth, -1))}
            className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100"
            aria-label="Fatura anterior"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="min-w-[120px] text-center text-sm font-semibold text-stone-800">
            Fatura de {monthLabel(invoiceMonth)}
          </span>
          <button
            onClick={() => setInvoiceMonth(addMonths(invoiceMonth, 1))}
            className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100"
            aria-label="Próxima fatura"
          >
            <ChevronRight size={18} />
          </button>
        </div>
        {invoiceMonth === monthKey(new Date()) && (
          <Badge tone="info">fatura atual</Badge>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <SectionTitle
            title="Compras nesta fatura"
            action={
              <span className="text-xs text-stone-400">
                fecha dia {card.closingDay} · vence dia {card.dueDay}
              </span>
            }
          />
          {charges.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-400">
              Nenhuma compra nesta fatura.
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {charges.map((t) => {
                const cat = categories.find((c) => c.id === t.categoryId);
                return (
                  <div key={t.id} className="group flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-medium text-stone-800">
                        {t.description}
                        {t.installments && (
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-500">
                            {t.installments.current}/{t.installments.total}
                          </span>
                        )}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className="rounded px-1.5 text-[10px] font-medium"
                          style={{ backgroundColor: `${cat?.color}1a`, color: cat?.color }}
                        >
                          {cat?.name}
                        </span>
                        <span className="text-[10px] text-stone-400">
                          {t.date.slice(8)}/{t.date.slice(5, 7)}
                        </span>
                        {t.shared && <Badge tone="info">compartilhada</Badge>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleTransactionPaid(t.id)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                          t.paid ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-400 hover:bg-stone-200'
                        }`}
                      >
                        {t.paid ? 'paga' : 'pendente'}
                      </button>
                      <MoneyText value={t.amount} className="text-sm font-semibold" />
                      <button
                        onClick={() => deleteTransaction(t.id)}
                        className="rounded-lg p-1.5 text-stone-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100"
                        aria-label="Excluir compra"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <SectionTitle title="Resumo da fatura" />
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-500">Total da fatura</span>
                <MoneyText value={total} className="font-bold" />
              </div>
              {card.shared && ownerTotal !== total && (
                <div className="flex justify-between">
                  <span className="text-stone-500">Sua parte ({Math.round(card.ownerShare * 100)}%)</span>
                  <MoneyText value={ownerTotal} tone="warning" className="font-bold" />
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-stone-500">Já pago</span>
                <MoneyText value={paidTotal} tone="positive" />
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Limite do cartão</span>
                <span className="font-medium">{formatBRL(card.limit)}</span>
              </div>
            </div>
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-[11px] text-stone-400">
                <span>Limite usado</span>
                <span>{Math.round((total / card.limit) * 100)}%</span>
              </div>
              <Progress value={(total / card.limit) * 100} color={card.color} />
            </div>
          </Card>

          <Card className="p-5">
            <SectionTitle title="Próximos compromissos" />
            <div className="space-y-2">
              {(() => {
                const future = [1, 2, 3].map((i) => {
                  const m = addMonths(monthKey(new Date()), i);
                  const monthCharges = transactions.filter(
                    (t) => t.cardId === card.id && t.invoiceMonth === m,
                  );
                  return {
                    month: m,
                    total: monthCharges.reduce((s, t) => s + t.amount, 0),
                  };
                });
                if (future.every((f) => f.total === 0)) {
                  return <p className="py-3 text-center text-sm text-stone-400">Nenhum compromisso futuro.</p>;
                }
                return future.map((f) => (
                  <button
                    key={f.month}
                    onClick={() => setInvoiceMonth(f.month)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-stone-50"
                  >
                    <span className="flex items-center gap-2 text-sm text-stone-600">
                      <CalendarClock size={14} className="text-stone-400" />
                      {monthShortLabel(f.month)}
                    </span>
                    <MoneyText value={f.total} tone={f.total > 0 ? 'warning' : 'muted'} className="text-sm font-semibold" />
                  </button>
                ));
              })()}
            </div>
          </Card>
        </div>
      </div>

      {/* All cards future totals */}
      <Card className="mt-4 p-5">
        <SectionTitle title="Compromissos futuros por cartão" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {futureByCard.map(({ card: c, future }) => (
            <div key={c.id} className="rounded-xl bg-stone-50 p-4">
              <p className="text-xs font-medium text-stone-500">{c.name}</p>
              <MoneyText value={future} tone="warning" className="text-lg font-bold" />
              <p className="text-[10px] text-stone-400">em faturas futuras</p>
            </div>
          ))}
        </div>
      </Card>

      {/* New purchase modal */}
      <Modal open={purchaseOpen} onClose={() => setPurchaseOpen(false)} title={`Nova compra — ${card.name}`}>
        <div className="space-y-4">
          <Field label="Descrição">
            <input
              className={inputClass}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Ex.: Supermercado, Notebook..."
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
            <Field label="Parcelas">
              <input
                className={inputClass}
                type="number"
                min="1"
                max="24"
                value={form.installments}
                onChange={(e) => setForm((f) => ({ ...f, installments: e.target.value }))}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Data da compra">
              <input
                className={inputClass}
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              />
            </Field>
            <Field label="Categoria">
              <select
                className={inputClass}
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              >
                {categories
                  .filter((c) => c.kind === 'expense')
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </Field>
          </div>
          {card.shared && (
            <label className="flex items-center gap-2 text-sm text-stone-600">
              <input
                type="checkbox"
                checked={form.shared}
                onChange={(e) => setForm((f) => ({ ...f, shared: e.target.checked }))}
                className="h-4 w-4 rounded border-stone-300 accent-emerald-600"
              />
              Despesa compartilhada (sua parte: {Math.round(card.ownerShare * 100)}%)
            </label>
          )}
          <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
            A compra entra automaticamente na fatura correta, considerando o fechamento no dia {card.closingDay}.
          </p>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => setPurchaseOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAddPurchase}>Lançar compra</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
