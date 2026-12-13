# Project memory

## Product intent & audience

- "Meu Financeiro" — personal finance management web app (Vite + React + Tailwind) built in Portuguese (pt-BR UI), single-user, for the requester's own finances.
- Core pillars: dashboard, monthly planning, credit cards, bank accounts, transactions. Later phases: shared finances (split with a partner), Pluggy API integration (Python data layer), persistence/login (Supabase).
- Philosophy: gradual evolution — avoid hard-coded rules (card counts, fixed budgets, mandatory 50/50 splits); categories, cards, accounts, and split percentages are data, not code.
- Card purchase vs. invoice payment must be distinguished to avoid double-counting expenses; card purchases auto-assign to invoices by closing date; installments generate future invoice entries.

## Brand personality & voice

- Friendly, calm, daily-use companion — explicitly "not a spreadsheet/dashboard feel."
- UI copy in Portuguese, concise and human.

## Visual design & UX direction

- Minimalist, elegant, functional; soft palette dominated by green with stone/white as neutrals.
- Progressive disclosure: details on demand via expandable/clickable indicators; dashboard widgets customizable ("Personalizar" toggle for visible widgets).
- Sidebar navigation (responsive mobile drawer); month navigation via arrows on planning page.
- Cards page shows a credit-card-style visual per card with invoice month navigation; 6-month projection bar chart with clickable bars linking to months.
- Transactions grouped by month with filters, search, paid/pending toggles; shared-split adjustable via percentage slider.

## Decisions, constraints & rationale

- Data layer with fictional seed data structured to later swap in Supabase + Python/Pluggy backend.
- State shared via a React context; finance calc logic separated from UI.
- Bank credentials never exposed in frontend (future integrations server-side); keep auth requirements in mind for later login/persistence step.
- Stack constraints (JSX, Tailwind, lucide-react icons, `@/` path alias) per `.bolt/prompt` — not restated here.
- Typecheck and production build pass.

## Open questions & assumptions

- Persistence currently in-memory (fictional data); next step: add database persistence, then authentication.
- Pluggy integration planned via Python; exact API/edge-function architecture undecided.
- Shared-finance features (partner splits, shared cards) deferred to a later phase; split model design still open.