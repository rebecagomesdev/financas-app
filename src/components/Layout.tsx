import { useState } from 'react';
import {
  CreditCard,
  Landmark,
  ArrowLeftRight,
  CalendarDays,
  LayoutDashboard,
  Menu,
  X,
  Sprout,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export type PageKey = 'dashboard' | 'planning' | 'cards' | 'accounts' | 'transactions';

const NAV: { key: PageKey; label: string; icon: LucideIcon }[] = [
  { key: 'dashboard', label: 'Visão geral', icon: LayoutDashboard },
  { key: 'planning', label: 'Planejamento', icon: CalendarDays },
  { key: 'cards', label: 'Cartões', icon: CreditCard },
  { key: 'accounts', label: 'Contas', icon: Landmark },
  { key: 'transactions', label: 'Movimentações', icon: ArrowLeftRight },
];

export function Layout({
  page,
  onNavigate,
  children,
}: {
  page: PageKey;
  onNavigate: (p: PageKey) => void;
  children: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = NAV.map(({ key, label, icon: Icon }) => {
    const active = page === key;
    return (
      <button
        key={key}
        onClick={() => {
          onNavigate(key);
          setMenuOpen(false);
        }}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
          active
            ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
            : 'text-stone-600 hover:bg-emerald-50 hover:text-emerald-700'
        }`}
      >
        <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
        {label}
      </button>
    );
  });

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-stone-200/70 bg-white px-4 py-6 lg:flex">
        <div className="mb-8 flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Sprout size={20} />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight text-stone-900">Meu Financeiro</p>
            <p className="text-xs text-stone-400">gestão pessoal</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1">{navItems}</nav>
        <div className="mt-auto rounded-xl bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-800">
          Dados de demonstração. Pronto para conectar suas contas via Pluggy no futuro.
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-stone-200/70 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Sprout size={16} />
          </div>
          <span className="text-sm font-semibold text-stone-900">Meu Financeiro</span>
        </div>
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="rounded-lg p-2 text-stone-600 transition hover:bg-stone-100"
          aria-label="Menu"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-30 lg:hidden" onClick={() => setMenuOpen(false)}>
          <div className="absolute inset-0 bg-stone-950/30 backdrop-blur-sm" />
          <nav
            className="absolute left-0 top-[57px] w-64 space-y-1 border-r border-stone-200 bg-white p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {navItems}
          </nav>
        </div>
      )}

      <main className="w-full flex-1 px-4 pb-24 pt-20 lg:ml-60 lg:max-w-[calc(100%-15rem)] lg:px-8 lg:pt-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
