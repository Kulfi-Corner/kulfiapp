-- Daily tracker: stores every figure the shop enters in the daily sheet
-- (KulfiDataTracker_Digitized.xlsx, B2:O25) and calculates the rest.
--
-- Run after 20261225190000_base_schema.sql.
--
-- Sheet column                      Where it lives
-- C New Packets Bought     entered  inventory_transactions.packets
-- D New Pieces Bought      derived  daily_stock_sheet.new_pieces
-- E Old Opening Stock      entered  cart_session_items.opening_qty
-- F Total Opening Stock    derived  daily_stock_sheet.total_opening_qty
-- G Transfer to Cart       entered  cart_session_items.morning_qty
-- H Freezer Balance        derived  daily_stock_sheet.freezer_balance_qty
-- I Non-Cart Sales         entered  cart_session_items.non_cart_qty
-- J Cart Sales             entered  cart_session_items.cart_sales_qty
-- K Sales (Non-Cart+Cart)  derived  daily_stock_sheet.total_sales_qty
-- L Sales (Confirmation)   derived  cart_session_items.units_sold
-- M Reported Sales         entered  cart_session_items.notebook_sales_qty
-- N Return to Freezer      entered  cart_session_items.evening_qty
-- O Closing Stock          derived  daily_stock_sheet.closing_qty

-- ---------------------------------------------------------------
-- Packets (columns C and D)
-- ---------------------------------------------------------------

alter table flavours
  add column pieces_per_packet integer not null default 6 check (pieces_per_packet > 0);

-- quantity stays in pieces. packets is empty for deliveries of loose pieces.
-- pieces_per_packet is copied from the flavour, so a later change of packet
-- size does not alter past deliveries.
alter table inventory_transactions
  add column business_date     date,
  add column packets           integer check (packets > 0),
  add column pieces_per_packet integer check (pieces_per_packet > 0),
  add constraint inventory_transactions_packet_pieces_check check (
    (packets is null and pieces_per_packet is null)
    or (packets is not null and pieces_per_packet is not null
        and transaction_type = 'Supplier indent'
        and quantity = packets * pieces_per_packet)
  );

-- Cart and non-cart movements belong to their trading day. Other movements
-- belong to the date given, or to today in India if none is given.
create function set_movement_business_date() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.cart_session_id is not null then
    select business_date into new.business_date
      from cart_sessions where id = new.cart_session_id;
  elsif new.business_date is null then
    new.business_date := (now() at time zone 'Asia/Kolkata')::date;
  end if;
  return new;
end;
$$;

create trigger inventory_transactions_set_business_date
  before insert on inventory_transactions
  for each row execute function set_movement_business_date();

-- Only matters if movements were recorded before this file was run.
update inventory_transactions t
  set business_date = coalesce(
    (select s.business_date from cart_sessions s where s.id = t.cart_session_id),
    (t.created_at at time zone 'Asia/Kolkata')::date
  );

alter table inventory_transactions alter column business_date set not null;

create index on inventory_transactions (business_date);

-- ---------------------------------------------------------------
-- Figures entered per flavour per day (columns E, J and M)
-- ---------------------------------------------------------------
-- Empty means not entered yet, which is different from zero.

alter table cart_session_items
  add column opening_qty        integer check (opening_qty >= 0),
  add column cart_sales_qty     integer check (cart_sales_qty >= 0),
  add column notebook_sales_qty integer check (notebook_sales_qty >= 0);

comment on column cart_session_items.opening_qty is
  'Freezer count at the start of the day, before new deliveries.';
comment on column cart_session_items.non_cart_qty is
  'Pieces sold straight from the freezer. Never part of morning_qty.';
comment on column cart_session_items.cart_sales_qty is
  'Cart sales as entered. A cross-check on units_sold, which is what revenue uses.';
comment on column cart_session_items.notebook_sales_qty is
  'Total sales written in the notebook, cart and non-cart together.';

-- ---------------------------------------------------------------
-- The daily sheet, with every calculated column and check
-- ---------------------------------------------------------------
-- One row per trading day and flavour. A check is empty until both of the
-- figures it compares are available. Deliveries on a day without trading
-- appear on the next trading day.

create view daily_stock_sheet with (security_invoker = true) as
with sessions as (
  select id, business_date, status,
         lag(business_date) over (order by business_date) as previous_date
  from cart_sessions
),
deliveries as (
  select s.id as session_id, t.flavour_id,
         coalesce(sum(t.packets), 0)::integer as packets,
         sum(t.quantity)::integer as pieces
  from sessions s
  join inventory_transactions t
    on t.business_date <= s.business_date
   and (s.previous_date is null or t.business_date > s.previous_date)
  where t.transaction_type in ('Supplier indent', 'Indent correction')
  group by s.id, t.flavour_id
),
entered as (
  select s.id as session_id, s.business_date, s.status,
         f.id as flavour_id, f.name as flavour,
         coalesce(d.packets, 0) as new_packets,
         coalesce(d.pieces, 0) as new_pieces,
         i.opening_qty,
         coalesce(i.morning_qty, 0) as transfer_to_cart_qty,
         coalesce(i.non_cart_qty, 0) as non_cart_sales_qty,
         i.cart_sales_qty as cart_sales_entered_qty,
         i.notebook_sales_qty,
         -- A flavour that never went on the cart has nothing to return.
         case when coalesce(i.morning_qty, 0) = 0 then 0 else i.evening_qty end
           as return_to_freezer_qty,
         case when coalesce(i.morning_qty, 0) = 0 then 0 else i.units_sold end
           as cart_sales_confirmed_qty
  from sessions s
  cross join flavours f
  left join cart_session_items i on i.session_id = s.id and i.flavour_id = f.id
  left join deliveries d on d.session_id = s.id and d.flavour_id = f.id
  where i.id is not null or d.flavour_id is not null
),
calculated as (
  select *,
         opening_qty + new_pieces as total_opening_qty,
         opening_qty + new_pieces - transfer_to_cart_qty - non_cart_sales_qty
           as freezer_balance_qty,
         cart_sales_confirmed_qty + non_cart_sales_qty as total_sales_qty,
         opening_qty + new_pieces - transfer_to_cart_qty - non_cart_sales_qty
           + return_to_freezer_qty as closing_qty
  from entered
),
with_previous as (
  select *,
         lag(closing_qty) over (partition by flavour_id order by business_date)
           as previous_closing_qty
  from calculated
)
select session_id, business_date, status, flavour_id, flavour,
       new_packets, new_pieces, opening_qty, total_opening_qty,
       transfer_to_cart_qty, freezer_balance_qty, non_cart_sales_qty,
       cart_sales_entered_qty, cart_sales_confirmed_qty, total_sales_qty,
       notebook_sales_qty, return_to_freezer_qty, closing_qty,
       previous_closing_qty,
       opening_qty = previous_closing_qty as opening_matches_previous_closing,
       cart_sales_entered_qty = cart_sales_confirmed_qty as cart_sales_match,
       notebook_sales_qty = total_sales_qty as notebook_matches_sales
from with_previous;

revoke all on daily_stock_sheet from anon, authenticated;
grant select on daily_stock_sheet to authenticated;
