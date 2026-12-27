-- Kulfi Corner base schema: the 12 tables named in BRD section 6.5.
--
-- Run this on an empty database, before rpc_functions.sql.
-- Remove the "SCHEMA CHANGE REQUIRED" block at the top of rpc_functions.sql
-- first: it re-creates the transaction_type check with only four values and
-- would drop 'Opening stock' and 'Non-cart sale', which are allowed here.
--
-- Quantities are single pieces, never packets. Money is in rupees.

-- ---------------------------------------------------------------
-- Master data and stock
-- ---------------------------------------------------------------

create table flavours (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique check (btrim(name) <> ''),
  purchase_cost numeric(10,2) not null check (purchase_cost >= 0),
  selling_price numeric(10,2) not null check (selling_price >= 0),
  reorder_level integer not null default 0 check (reorder_level >= 0),
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table freezer_inventory (
  flavour_id uuid primary key references flavours (id),
  quantity   integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Trading day
-- ---------------------------------------------------------------

create table cart_sessions (
  id            uuid primary key default gen_random_uuid(),
  business_date date not null unique,
  status        text not null default 'open' check (status in ('open', 'closed')),
  created_at    timestamptz not null default now(),
  closed_at     timestamptz,
  check ((status = 'closed') = (closed_at is not null))
);

create table cart_session_items (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null references cart_sessions (id),
  flavour_id    uuid not null references flavours (id),
  morning_qty   integer not null default 0 check (morning_qty >= 0),
  evening_qty   integer check (evening_qty >= 0),
  units_sold    integer check (units_sold >= 0),
  -- Pieces sold straight from the freezer. They count as revenue, so expected
  -- revenue is (units_sold + non_cart_qty) * selling_price. No function writes
  -- this yet. A flavour that was not on the cart has a row with morning_qty 0.
  non_cart_qty  integer not null default 0 check (non_cart_qty >= 0),
  -- Price when the flavour was first loaded, so later price edits do not
  -- change past days (FR-ADM-02).
  selling_price numeric(10,2) not null check (selling_price >= 0),
  unique (session_id, flavour_id),
  -- units_sold cannot be a generated column: save_evening_return writes it.
  constraint cart_session_items_units_sold_matches check (
    (evening_qty is null and units_sold is null)
    or (evening_qty is not null and units_sold is not null
        and units_sold = morning_qty - evening_qty)
  )
);

-- Signed stock movements: positive adds to the freezer, negative removes.
-- Cart movements can have either sign, because a corrected quantity is saved
-- as the difference from the earlier one.
create table inventory_transactions (
  id               uuid primary key default gen_random_uuid(),
  flavour_id       uuid not null references flavours (id),
  transaction_type text not null,
  quantity         integer not null check (quantity <> 0),
  cart_session_id  uuid references cart_sessions (id),
  remarks          text,
  created_at       timestamptz not null default now(),
  constraint inventory_transactions_transaction_type_check check (
    transaction_type in (
      'Supplier indent',
      'Transfer to cart',
      'Return from cart',
      'Indent correction',
      'Opening stock',
      'Non-cart sale'
    )
  ),
  constraint inventory_transactions_sign_check check (
    transaction_type not in ('Supplier indent', 'Opening stock') or quantity > 0
  ),
  constraint inventory_transactions_session_check check (
    (transaction_type in ('Transfer to cart', 'Return from cart', 'Non-cart sale'))
    = (cart_session_id is not null)
  )
);

-- ---------------------------------------------------------------
-- End of day
-- ---------------------------------------------------------------

create table daily_reconciliation (
  id               uuid primary key default gen_random_uuid(),
  -- One per day. save_reconciliation relies on this to be safe to retry.
  session_id       uuid not null unique references cart_sessions (id),
  expected_revenue numeric(12,2) not null check (expected_revenue >= 0),
  phonepe_received numeric(12,2) not null default 0 check (phonepe_received >= 0),
  cash_received    numeric(12,2) not null default 0 check (cash_received >= 0),
  credit_given     numeric(12,2) not null default 0 check (credit_given >= 0),
  net_collections  numeric(12,2) not null,
  diff             numeric(12,2) not null,
  audit_status     text not null check (audit_status in ('balanced', 'surplus', 'shortfall')),
  created_at       timestamptz not null default now()
);

create table expenses (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references cart_sessions (id),
  description    text not null check (btrim(description) <> ''),
  amount         numeric(10,2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('cash', 'phonepe')),
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Credit book
-- ---------------------------------------------------------------

create table credit_customers (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null unique check (btrim(name) <> ''),
  balance_outstanding numeric(12,2) not null default 0 check (balance_outstanding >= 0),
  created_at          timestamptz not null default now()
);

create table credit_transactions (
  id                uuid primary key default gen_random_uuid(),
  customer_id       uuid not null references credit_customers (id),
  reconciliation_id uuid references daily_reconciliation (id),
  transaction_type  text not null check (
    transaction_type in ('Credit sale', 'Repayment', 'Opening balance')
  ),
  amount            numeric(10,2) not null check (amount > 0),
  payment_method    text check (payment_method in ('cash', 'phonepe')),
  -- The paper credit book records flavour and pieces. No function writes
  -- these two yet.
  flavour_id        uuid references flavours (id),
  quantity          integer check (quantity > 0),
  created_at        timestamptz not null default now(),
  constraint credit_transactions_payment_method_only_on_repayment check (
    (transaction_type = 'Repayment') = (payment_method is not null)
  )
);

-- ---------------------------------------------------------------
-- Cash, PhonePe and credit receivable
-- ---------------------------------------------------------------

-- Balances may go below zero. save_reconciliation subtracts the day's expenses
-- before it adds the day's collections, so a "balance >= 0" check would reject
-- a valid day whose expenses were paid out of that day's sales.
create table account_balances (
  account    text primary key check (account in ('cash', 'phonepe', 'credit_receivable')),
  balance    numeric(12,2) not null default 0,
  updated_at timestamptz not null default now()
);

-- The functions only ever update these rows, so they must already exist.
insert into account_balances (account) values ('cash'), ('phonepe'), ('credit_receivable');

create table financial_ledger (
  id             uuid primary key default gen_random_uuid(),
  account        text not null references account_balances (account),
  description    text not null,
  amount         numeric(12,2) not null,
  balance_after  numeric(12,2) not null,
  reference_type text not null check (
    reference_type in ('setup', 'reconciliation', 'expense', 'credit_transaction', 'cash_deposit')
  ),
  -- Id of the originating row, in the table that reference_type names.
  reference_id   uuid,
  created_at     timestamptz not null default now(),
  constraint financial_ledger_reference_required check (
    (reference_type = 'setup') = (reference_id is null)
  )
);

-- Two opening balance setups sent at the same moment cannot both succeed.
create unique index financial_ledger_one_setup_per_account
  on financial_ledger (account) where reference_type = 'setup';

create table cash_deposits (
  id            uuid primary key default gen_random_uuid(),
  deposit_date  date not null,
  amount        numeric(12,2) not null check (amount > 0),
  cash_after    numeric(12,2) not null,
  phonepe_after numeric(12,2) not null,
  remarks       text,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Indexes for foreign keys and history screens
-- ---------------------------------------------------------------

create index on cart_session_items (flavour_id);
create index on inventory_transactions (flavour_id, created_at);
create index on inventory_transactions (cart_session_id);
create index on inventory_transactions (created_at);
create index on expenses (session_id);
create index on credit_transactions (customer_id, created_at);
create index on credit_transactions (reconciliation_id);
create index on credit_transactions (flavour_id);
create index on financial_ledger (account, created_at);

-- ---------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------

create function set_updated_at() returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger flavours_set_updated_at before update on flavours
  for each row execute function set_updated_at();
create trigger freezer_inventory_set_updated_at before update on freezer_inventory
  for each row execute function set_updated_at();
create trigger account_balances_set_updated_at before update on account_balances
  for each row execute function set_updated_at();

-- FR-ADM-04: every new flavour starts with a freezer stock row of zero.
create function create_freezer_row() returns trigger
language plpgsql
set search_path = public
as $$
begin
  insert into freezer_inventory (flavour_id) values (new.id);
  return new;
end;
$$;

create trigger flavours_create_freezer_row after insert on flavours
  for each row execute function create_freezer_row();

-- ---------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------
-- Signed-in users have full operational access (BRD section 3). Visitors who
-- are not signed in have none. Nobody can delete through the app, and the
-- history tables cannot be updated either (FR-INV-03, BR-05).
-- The functions run as the signed-in user, so these grants must cover every
-- write they make.

do $$
declare
  t text;
  updatable constant text[] := array[
    'flavours', 'freezer_inventory', 'cart_sessions', 'cart_session_items',
    'credit_customers', 'account_balances'
  ];
  append_only constant text[] := array[
    'inventory_transactions', 'daily_reconciliation', 'expenses',
    'credit_transactions', 'financial_ledger', 'cash_deposits'
  ];
begin
  foreach t in array updatable || append_only loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select, insert on %I to authenticated', t);
    execute format('create policy "Signed-in users can read" on %I for select to authenticated using (true)', t);
    execute format('create policy "Signed-in users can add" on %I for insert to authenticated with check (true)', t);
  end loop;

  foreach t in array updatable loop
    execute format('grant update on %I to authenticated', t);
    execute format('create policy "Signed-in users can change" on %I for update to authenticated using (true) with check (true)', t);
  end loop;
end;
$$;
