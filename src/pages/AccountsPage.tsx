import { useMemo, useState } from 'react';
import { Landmark, Plus, PlusCircle, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Badge, Button, Card, Field, Modal, MoneyText, SectionTitle, inputClass } from '@/components/ui';
import { useFinance } from '@/lib/store';
import { formatBRL, monthKey, totalBalance } from '@/lib/finance';

const ACCOUNT_COLORS = ['#059669', '#0ea5e9', '#f59e0b', '#ef4444', '#8b5cf6', '#0d9488'];

export function AccountsPage() {
  const { accounts, cards, transactions, addAccount } = useFinance();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', institution: '', balance: '', color: ACCOUNT_COLORS[0] });

  const month = monthKey(new Date());
  const monthTx = useMemo(
    () => transactions.filter((t) => t.date.startsWith(month) && t.accountId !== null),
    [transactions, month],
  );

  const handleAdd = () => {
    if (!form.name.trim()) return;
    addAccount({
      name: form.name.trim(),
      institution: form.institution.trim() || 'Conta própria',
      balance: parseFloat(form.balance) || 0,
      color: form.color,
    });
    setOpen(false);
    setForm({ name: '', institution: '', balance: '', color: ACCOUNT_COLORS[0] });
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Contas"
        subtitle="Saldos e movimentações por conta"
        action={
          <Button onClick={() => setOpen(true)}>
            <Plus size={16} />
            Nova conta
          </Button>
        }
      />

      <Card className="mb-6 flex items-center gap-4 p-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Wallet size={20} />
        </div>
        <div>
          <p className="text-xs font-medium text-stone-500">Saldo total em contas</p>
          <p className="text-2xl font-bold tracking-tight text-stone-900">{formatBRL(totalBalance(accounts))}</p>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {accounts.map((a) => {
          const aTx = monthTx.filter((t) => t.accountId === a.id);
          const income = aTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
          const expense = aTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
          return (
            <Card key={a.id} className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${a.color}1a`, color: a.color }}
                  >
                    <Landmark size={18} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-800">{a.name}</p>
                    <p className="text-xs text-stone-400">{a.institution}</p>
                  </div>
                </div>
                <Badge tone="default">este mês</Badge>
              </div>
              <p className="mt-4 text-xl font-bold tracking-tight">
                <MoneyText value={a.balance} />
              </p>
              <div className="mt-3 flex gap-4 border-t border-stone-100 pt-3 text-xs">
                <div>
                  <p className="text-stone-400">Entradas</p>
                  <MoneyText value={income} tone="positive" className="font-semibold" />
                </div>
                <div>
                  <p className="text-stone-400">Saídas</p>
                  <MoneyText value={expense} tone="negative" className="font-semibold" />
                </div>
              </div>
            </Card>
          );
        })}

        <button
          onClick={() => setOpen(true)}
          className="flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stone-200 p-5 text-stone-400 transition hover:border-emerald-300 hover:text-emerald-600"
        >
          <PlusCircle size={24} />
          <span className="text-sm font-medium">Adicionar nova conta</span>
        </button>
      </div>

      <Card className="mt-6 p-5">
        <SectionTitle title="Integração futura" />
        <p className="text-sm leading-relaxed text-stone-500">
          Em breve você poderá conectar suas contas automaticamente via Pluggy. A coleta e o
          tratamento dos dados acontecerão fora do navegador, mantendo suas credenciais seguras.
          Os cartões cadastrados já ficam disponíveis para uso compartilhado.
        </p>
        {cards.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {cards.map((c) => (
              <Badge key={c.id} tone="info">
                {c.name} · {c.brand}
              </Badge>
            ))}
          </div>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Nova conta">
        <div className="space-y-4">
          <Field label="Nome da conta">
            <input
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ex.: Banco do Brasil"
            />
          </Field>
          <Field label="Instituição / tipo">
            <input
              className={inputClass}
              value={form.institution}
              onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))}
              placeholder="Ex.: Banco tradicional, Carteira..."
            />
          </Field>
          <Field label="Saldo atual (R$)">
            <input
              className={inputClass}
              type="number"
              step="0.01"
              value={form.balance}
              onChange={(e) => setForm((f) => ({ ...f, balance: e.target.value }))}
              placeholder="0,00"
            />
          </Field>
          <Field label="Cor de identificação">
            <div className="flex gap-2">
              {ACCOUNT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setForm((f) => ({ ...f, color: c }))}
                  className={`h-8 w-8 rounded-lg transition ${form.color === c ? 'ring-2 ring-stone-400 ring-offset-2' : ''}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Cor ${c}`}
                />
              ))}
            </div>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleAdd}>Criar conta</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
