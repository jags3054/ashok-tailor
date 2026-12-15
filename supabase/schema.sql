-- Ashok Tailor - complete database. Run once in a NEW Supabase project (SQL Editor > New query > Run).

begin;

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text,
  role text not null default 'staff' check (role in ('owner','staff')),
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.shop_settings (
  id int primary key default 1 check (id = 1),
  name text not null default 'Ashok Tailor',
  name_mr text not null default 'अशोक टेलर',
  address text not null default '',
  phone text not null default '',
  gst_enabled boolean not null default false,
  gst_rate numeric(5,2) not null default 5 check (gst_rate between 0 and 50),
  gstin text not null default '',
  bill_note text not null default 'कपडे घेताना हे बिल सोबत आणावे. Please bring this bill at delivery.',
  default_days int not null default 8 check (default_days between 0 and 365),
  wa_language text not null default 'mr' check (wa_language in ('mr','en')),
  bill_paper text not null default 'A5' check (bill_paper in ('A5','A4','80mm')),
  slip_paper text not null default 'A4' check (slip_paper in ('A5','A4','80mm')),
  next_bill_no int not null default 1 check (next_bill_no > 0),
  upi_id text not null default '',
  last_backup_at timestamptz
);
insert into public.shop_settings (id) values (1);

create table public.garment_rates (
  garment text primary key,
  rate numeric(10,2) not null default 0 check (rate >= 0)
);
insert into public.garment_rates (garment) values
  ('shirt'),('pant'),('two_piece'),('three_piece'),('sherwani'),('safari'),('blazer'),('vjacket'),('other');

create table public.style_options (
  id bigint generated always as identity primary key,
  field text not null,
  label text not null check (length(trim(label)) > 0),
  unique (field, label)
);
insert into public.style_options (field, label) values
  ('shirt_type','Apple Cut'),('shirt_type','Straight Cut'),
  ('pant_type','No Plate Pant'),('pant_type','Plate Pant'),
  ('cuff_style','Cuff 2 1/2 inch'),('cuff_style','Cuff 2 inch'),
  ('collar_style','Regular'),('collar_style','Chinese'),('collar_style','Button Down'),
  ('front_patti','Patti'),('front_patti','Plain'),
  ('fitting','Slim'),('fitting','Regular'),('fitting','Loose'),
  ('position','High'),('position','Medium'),('position','Low'),
  ('back_pocket','हुक'),('back_pocket','1'),('back_pocket','2'),('back_pocket','None'),
  ('hook_button','1'),('hook_button','2'),
  ('blazer_cut','Side Cut'),('blazer_cut','Centre Cut'),('blazer_cut','No Cut'),
  ('safari_cut','Side Cut'),('safari_cut','No Cut');

create table public.karigars (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name)) > 0),
  phone text not null default '',
  active boolean not null default true
);

create table public.customers (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name)) > 0),
  phone text not null default '',
  address text not null default '',
  note text not null default '',
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.customers (lower(name));
create index on public.customers (phone);

-- Every change is a new row, so the measurement history is never lost.
create table public.measurements (
  id bigint generated always as identity primary key,
  customer_id bigint not null references public.customers(id) on delete cascade,
  set_key text not null,
  sizes jsonb not null default '{}',
  styles jsonb not null default '{}',
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default clock_timestamp()
);
create index on public.measurements (customer_id, set_key, id desc);

create table public.orders (
  id bigint generated always as identity primary key,
  bill_no int not null unique,
  client_key uuid unique,
  customer_id bigint not null references public.customers(id) on delete restrict,
  order_date date not null,
  trial_date date,
  delivery_date date not null,
  urgent boolean not null default false,
  note text not null default '',
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0 check (discount >= 0),
  gst_rate numeric(5,2) not null default 0,
  gst_amount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  delivered_on date,
  cancelled_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  track_code text not null unique default replace(gen_random_uuid()::text, '-', '')
);
create index on public.orders (customer_id);
create index on public.orders (delivery_date);
create index on public.orders (order_date);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  garment text not null,
  description text not null default '',
  design_no text not null default '',
  quantity int not null check (quantity between 1 and 999),
  rate numeric(10,2) not null check (rate >= 0),
  amount numeric(12,2) generated always as (quantity * rate) stored,
  note text not null default '',
  measurements jsonb not null default '[]',
  stage text not null default 'cutting' check (stage in ('cutting','stitching','trial','ready','delivered')),
  karigar_id bigint references public.karigars(id) on delete set null
);
create index on public.order_items (order_id);
create index on public.order_items (stage);

create table public.payments (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  client_key uuid unique,
  amount numeric(12,2) not null check (amount <> 0),
  method text not null check (method in ('cash','upi','card')),
  kind text not null check (kind in ('advance','payment','refund')),
  paid_on date not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.payments (order_id);
create index on public.payments (paid_on);

-- ---------- Helpers ----------
create function public.today_ist() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'Asia/Kolkata')::date $$;

create function public.is_active() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and active) $$;

create function public.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and active and role = 'owner') $$;

-- The shop has one login. The first one created is the owner, and every later attempt is refused.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(740211);
  if exists (select 1 from public.profiles) then raise exception 'The shop login already exists'; end if;
  insert into public.profiles (id, name, email, role, active)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''), new.email, 'owner', true);
  return new;
end $$;

-- Tells the login page whether to show "Create the shop login". Nothing else is visible without a login.
create or replace function public.setup_needed() returns boolean language sql stable security definer set search_path = '' as
$$ select not exists (select 1 from public.profiles) $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- An order counts as delivered on the day its last garment is delivered.
create function public.refresh_delivery(p_order bigint) returns void language sql security definer set search_path = '' as $$
  update public.orders o set delivered_on = case
    when exists (select 1 from public.order_items i where i.order_id = o.id and i.stage <> 'delivered') then null
    else coalesce(o.delivered_on, public.today_ist()) end
  where o.id = p_order;
$$;
create function public.item_stage_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.orders where id = new.order_id and cancelled_at is not null) then
    raise exception 'This order is cancelled';
  end if;
  perform public.refresh_delivery(new.order_id);
  return new;
end $$;
create trigger item_stage_changed after update of stage on public.order_items
  for each row when (old.stage is distinct from new.stage) execute function public.item_stage_changed();

-- ---------- Save an order (new or edited) in one step ----------
create function public.save_order(p jsonb) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint := nullif(p->>'id','')::bigint;
  v_key uuid := nullif(p->>'client_key','')::uuid;
  v_customer bigint := (p->>'customer_id')::bigint;
  v_discount numeric := coalesce(nullif(p->>'discount','')::numeric, 0);
  v_advance numeric := coalesce(nullif(p->>'advance','')::numeric, 0);
  v_order_date date := coalesce(nullif(p->>'order_date','')::date, public.today_ist());
  v_trial date := nullif(p->>'trial_date','')::date;
  v_delivery date := nullif(p->>'delivery_date','')::date;
  v_rate numeric; v_bill int; v_sub numeric; v_gst numeric; v_total numeric; v_paid numeric;
  s public.shop_settings; it jsonb; m jsonb; v_item bigint; v_keep bigint[] := '{}';
  v_old jsonb; v_last public.measurements;
begin
  if not public.is_active() then raise exception 'Not allowed'; end if;
  if jsonb_array_length(coalesce(p->'items','[]')) = 0 then raise exception 'Add at least one garment'; end if;
  if v_delivery is null then raise exception 'Choose a delivery date'; end if;
  if v_delivery < v_order_date then raise exception 'Delivery date is before the order date'; end if;
  if v_trial is not null and (v_trial < v_order_date or v_trial > v_delivery) then
    raise exception 'Trial date must be between the order date and the delivery date'; end if;
  if v_discount < 0 or v_advance < 0 then raise exception 'Amount cannot be negative'; end if;

  if v_id is null then
    -- The lock makes bill numbers run one by one even when two people save together.
    select * into s from public.shop_settings where id = 1 for update;
    if v_key is not null then
      select id into v_id from public.orders where client_key = v_key;
      if v_id is not null then return v_id; end if;   -- same form sent twice on a slow connection
    end if;
    select greatest(s.next_bill_no, coalesce(max(bill_no), 0) + 1) into v_bill from public.orders;
    v_rate := case when s.gst_enabled then s.gst_rate else 0 end;
    insert into public.orders (bill_no, client_key, customer_id, order_date, trial_date, delivery_date, urgent, note, discount, gst_rate, created_by)
    values (v_bill, v_key, v_customer, v_order_date, v_trial, v_delivery, coalesce((p->>'urgent')::boolean,false),
            coalesce(p->>'note',''), v_discount, v_rate, auth.uid())
    returning id into v_id;
    update public.shop_settings set next_bill_no = v_bill + 1 where id = 1;
  else
    select customer_id, gst_rate into v_customer, v_rate from public.orders
      where id = v_id and cancelled_at is null for update;
    if not found then raise exception 'Order not found or cancelled'; end if;
    v_advance := 0;
    update public.orders set order_date = v_order_date, trial_date = v_trial, delivery_date = v_delivery,
      urgent = coalesce((p->>'urgent')::boolean,false), note = coalesce(p->>'note',''), discount = v_discount
      where id = v_id;
  end if;

  for it in select * from jsonb_array_elements(p->'items') loop
    v_old := null;
    v_item := nullif(it->>'id','')::bigint;
    if v_item is not null then
      select measurements into v_old from public.order_items where id = v_item and order_id = v_id;
      if not found then raise exception 'A garment in this order was removed. Reload the page.'; end if;
      update public.order_items set garment = it->>'garment', description = coalesce(it->>'description',''),
        design_no = coalesce(it->>'design_no',''), quantity = (it->>'quantity')::int, rate = (it->>'rate')::numeric,
        note = coalesce(it->>'note',''), measurements = coalesce(it->'measurements','[]'),
        karigar_id = nullif(it->>'karigar_id','')::bigint
        where id = v_item;
    else
      insert into public.order_items (order_id, garment, description, design_no, quantity, rate, note, measurements, karigar_id)
      values (v_id, it->>'garment', coalesce(it->>'description',''), coalesce(it->>'design_no',''), (it->>'quantity')::int,
              (it->>'rate')::numeric, coalesce(it->>'note',''), coalesce(it->'measurements','[]'), nullif(it->>'karigar_id','')::bigint)
      returning id into v_item;
    end if;
    v_keep := v_keep || v_item;

    -- Remember changed measurements for this customer's next order.
    for m in select * from jsonb_array_elements(coalesce(it->'measurements','[]')) loop
      continue when coalesce(m->'sizes','{}') = '{}';
      continue when v_old is not null and exists (select 1 from jsonb_array_elements(v_old) o where o = m);
      select * into v_last from public.measurements
        where customer_id = v_customer and set_key = m->>'set' order by id desc limit 1;
      if not found or v_last.sizes <> m->'sizes' or v_last.styles <> coalesce(m->'styles','{}') then
        insert into public.measurements (customer_id, set_key, sizes, styles, created_by)
        values (v_customer, m->>'set', m->'sizes', coalesce(m->'styles','{}'), auth.uid());
      end if;
    end loop;
  end loop;
  delete from public.order_items where order_id = v_id and not (id = any(v_keep));

  select sum(amount) into v_sub from public.order_items where order_id = v_id;
  if v_discount > v_sub then raise exception 'Discount is more than the bill amount'; end if;
  v_gst := round((v_sub - v_discount) * v_rate / 100, 2);
  v_total := round(v_sub - v_discount + v_gst, 0);
  update public.orders set subtotal = v_sub, gst_amount = v_gst, total = v_total where id = v_id;

  if v_advance > v_total then raise exception 'Advance is more than the bill amount'; end if;
  if v_advance > 0 then
    insert into public.payments (order_id, amount, method, kind, paid_on, created_by)
    values (v_id, v_advance, coalesce(p->>'advance_method','cash'), 'advance', public.today_ist(), auth.uid());
  end if;
  select coalesce(sum(amount),0) into v_paid from public.payments where order_id = v_id;
  if v_paid > v_total then raise exception 'The customer has already paid more than this new total'; end if;
  perform public.refresh_delivery(v_id);
  return v_id;
end $$;

-- Take a payment and/or deliver everything in the order.
create function public.settle_order(p_order bigint, p_amount numeric, p_method text, p_deliver boolean, p_key uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders; v_paid numeric;
begin
  if not public.is_active() then raise exception 'Not allowed'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found or o.cancelled_at is not null then raise exception 'Order not found or cancelled'; end if;
  if exists (select 1 from public.payments where client_key = p_key) then return; end if;
  if coalesce(p_amount,0) < 0 then raise exception 'Amount cannot be negative'; end if;
  if coalesce(p_amount,0) > 0 then
    select coalesce(sum(amount),0) into v_paid from public.payments where order_id = p_order;
    if p_amount > o.total - v_paid then raise exception 'Amount is more than the balance'; end if;
    insert into public.payments (order_id, client_key, amount, method, kind, paid_on, created_by)
    values (p_order, p_key, p_amount, p_method, 'payment', public.today_ist(), auth.uid());
  end if;
  if p_deliver then update public.order_items set stage = 'delivered' where order_id = p_order and stage <> 'delivered'; end if;
end $$;

-- Owner only. p_refund = the money already taken was given back (recorded as a refund).
create function public.cancel_order(p_order bigint, p_refund boolean, p_method text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_paid numeric;
begin
  if not public.is_owner() then raise exception 'Only the owner can cancel an order'; end if;
  perform 1 from public.orders where id = p_order and cancelled_at is null for update;
  if not found then raise exception 'Order not found or already cancelled'; end if;
  select coalesce(sum(amount),0) into v_paid from public.payments where order_id = p_order;
  if p_refund and v_paid > 0 then
    insert into public.payments (order_id, amount, method, kind, paid_on, created_by)
    values (p_order, -v_paid, p_method, 'refund', public.today_ist(), auth.uid());
  end if;
  update public.orders set cancelled_at = now() where id = p_order;
end $$;

create view public.orders_view with (security_invoker = true) as
select o.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address,
  coalesce(pay.paid, 0) as paid,
  case when o.cancelled_at is null then o.total - coalesce(pay.paid, 0) else 0 end as balance,
  coalesce(it.items, '[]') as items,
  coalesce(it.all_ready, false) as all_ready
from public.orders o
join public.customers c on c.id = o.customer_id
left join lateral (select sum(amount) as paid from public.payments p where p.order_id = o.id) pay on true
left join lateral (
  select jsonb_agg(jsonb_build_object('garment', i.garment, 'description', i.description, 'quantity', i.quantity, 'stage', i.stage) order by i.id) as items,
         bool_and(i.stage in ('ready','delivered')) as all_ready
  from public.order_items i where i.order_id = o.id) it on true;

-- What a customer sees after scanning the bill. The long random code is the key.
-- Never returns the mobile number, address, measurements, rates or any other order.
create or replace function public.track_order(p_code text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'shop', jsonb_build_object('name', s.name, 'name_mr', s.name_mr, 'phone', s.phone, 'address', s.address, 'upi_id', s.upi_id, 'language', s.wa_language),
    'bill_no', o.bill_no, 'name', split_part(trim(o.customer_name), ' ', 1), 'order_date', o.order_date, 'trial_date', o.trial_date,
    'delivery_date', o.delivery_date, 'delivered_on', o.delivered_on, 'cancelled', o.cancelled_at is not null,
    'total', o.total, 'paid', o.paid, 'balance', o.balance,
    'items', (select jsonb_agg(jsonb_build_object('garment', i->>'garment', 'description', '', 'quantity', (i->>'quantity')::int, 'stage', i->>'stage')) from jsonb_array_elements(o.items) i))
  from public.orders_view o cross join public.shop_settings s
  where s.id = 1 and length(p_code) = 32 and o.track_code = p_code
$$;

create function public.owner_report(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Only the owner can see reports'; end if;
  return jsonb_build_object(
    'booked', (select jsonb_build_object('count', count(*), 'value', coalesce(sum(total),0)) from public.orders
               where order_date between p_from and p_to and cancelled_at is null),
    'delivered', (select count(*) from public.orders where delivered_on between p_from and p_to and cancelled_at is null),
    'collected', (select coalesce(sum(amount),0) from public.payments where paid_on between p_from and p_to),
    'pending', (select coalesce(sum(balance),0) from public.orders_view where cancelled_at is null),
    'methods', (select coalesce(jsonb_object_agg(method, amt), '{}') from
               (select method, sum(amount) amt from public.payments where paid_on between p_from and p_to group by method) x),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date,
                'orders', (select count(*) from public.orders where order_date = d::date and cancelled_at is null),
                'delivered', (select count(*) from public.orders where delivered_on = d::date and cancelled_at is null),
                'collected', (select coalesce(sum(amount),0) from public.payments where paid_on = d::date)) order by d), '[]')
             from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') d),
    'garments', (select coalesce(jsonb_agg(jsonb_build_object('garment', garment, 'pieces', q, 'value', v) order by v desc), '[]') from
               (select i.garment, sum(i.quantity) q, sum(i.amount) v from public.order_items i join public.orders o on o.id = i.order_id
                where o.order_date between p_from and p_to and o.cancelled_at is null group by i.garment) g)
  );
end $$;

-- ---------- Backup ----------
-- One complete, consistent copy of the shop's records. Owner only.
create function public.owner_backup() returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb;
begin
  if not public.is_owner() then raise exception 'Not allowed'; end if;
  select jsonb_build_object('app', 'ashok-tailor', 'version', 1, 'taken_at', now(),
    'shop_settings', (select jsonb_agg(to_jsonb(x)) from public.shop_settings x),
    'garment_rates', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.garment_rates x),
    'style_options', (select coalesce(jsonb_agg(to_jsonb(x) order by id), '[]') from public.style_options x),
    'karigars', (select coalesce(jsonb_agg(to_jsonb(x) order by id), '[]') from public.karigars x),
    'customers', (select coalesce(jsonb_agg(to_jsonb(x) order by id), '[]') from public.customers x),
    'measurements', (select coalesce(jsonb_agg(to_jsonb(x) order by id), '[]') from public.measurements x),
    'orders', (select coalesce(jsonb_agg(to_jsonb(x) order by id), '[]') from public.orders x),
    'order_items', (select coalesce(jsonb_agg(to_jsonb(x) order by id), '[]') from public.order_items x),
    'payments', (select coalesce(jsonb_agg(to_jsonb(x) order by id), '[]') from public.payments x)) into out;
  update public.shop_settings set last_backup_at = now() where id = 1;
  return out;
end $$;

-- Puts a backup into an EMPTY shop. It refuses to run when there are customers, so it can never overwrite records.
create function public.restore_backup(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare tbl text; cols text; seq text;
begin
  if not public.is_owner() then raise exception 'Not allowed'; end if;
  perform pg_advisory_xact_lock(740212);
  if p->>'app' is distinct from 'ashok-tailor' or jsonb_typeof(p->'customers') is distinct from 'array' or jsonb_typeof(p->'orders') is distinct from 'array' then
    raise exception 'This is not a backup file of this app'; end if;
  if exists (select 1 from public.customers) then raise exception 'A backup can be restored only into an empty shop'; end if;
  delete from public.karigars; delete from public.style_options; delete from public.garment_rates; delete from public.shop_settings;
  foreach tbl in array array['shop_settings','garment_rates','style_options','karigars','customers','measurements','orders','order_items','payments'] loop
    -- Login ids differ in a new project, so "created by" is left empty.
    select string_agg(quote_ident(a.attname), ',' order by a.attnum) into cols from pg_catalog.pg_attribute a
      where a.attrelid = ('public.' || tbl)::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
        and a.attname <> 'created_by' and (p->tbl->0) ? a.attname::text;
    continue when cols is null;
    if tbl in ('customers','measurements') then   -- these would otherwise be stamped with the person restoring
      execute format('insert into public.%I (%s, created_by) overriding system value select %s, null from jsonb_populate_recordset(null::public.%I, $1)', tbl, cols, cols, tbl) using p->tbl;
    else
      execute format('insert into public.%I (%s) overriding system value select %s from jsonb_populate_recordset(null::public.%I, $1)', tbl, cols, cols, tbl) using p->tbl;
    end if;
  end loop;
  foreach tbl in array array['style_options','karigars','customers','measurements','orders','order_items','payments'] loop
    seq := pg_get_serial_sequence('public.' || tbl, 'id');
    execute format('select setval(%L, coalesce((select max(id) from public.%I), 0) + 1, false)', seq, tbl);
  end loop;
end $$;

-- ---------- Security ----------
alter table public.profiles enable row level security;
alter table public.shop_settings enable row level security;
alter table public.garment_rates enable row level security;
alter table public.style_options enable row level security;
alter table public.karigars enable row level security;
alter table public.customers enable row level security;
alter table public.measurements enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.shop_settings, public.garment_rates, public.style_options, public.karigars,
  public.customers, public.measurements, public.orders, public.order_items, public.payments, public.orders_view to authenticated;
grant update (name, role, active) on public.profiles to authenticated;
grant update on public.shop_settings, public.garment_rates to authenticated;
grant insert, update, delete on public.karigars to authenticated;
grant insert, delete on public.style_options to authenticated;
grant insert, delete on public.customers to authenticated;
grant update (name, phone, address, note) on public.customers to authenticated;
grant insert on public.measurements to authenticated;
grant update (stage, karigar_id) on public.order_items to authenticated;   -- never the price
grant delete on public.payments to authenticated;

create policy read_profiles on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_active()));
create policy owner_profiles on public.profiles for update to authenticated
  using ((select public.is_owner()) and id <> (select auth.uid())) with check ((select public.is_owner()));
create policy read_settings on public.shop_settings for select to authenticated using ((select public.is_active()));
create policy owner_settings on public.shop_settings for update to authenticated using ((select public.is_owner()));
create policy read_rates on public.garment_rates for select to authenticated using ((select public.is_active()));
create policy owner_rates on public.garment_rates for update to authenticated using ((select public.is_owner()));
create policy read_options on public.style_options for select to authenticated using ((select public.is_active()));
create policy owner_options_add on public.style_options for insert to authenticated with check ((select public.is_owner()));
create policy owner_options_del on public.style_options for delete to authenticated using ((select public.is_owner()));
create policy read_karigars on public.karigars for select to authenticated using ((select public.is_active()));
create policy owner_karigars on public.karigars for all to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy read_customers on public.customers for select to authenticated using ((select public.is_active()));
create policy add_customers on public.customers for insert to authenticated with check ((select public.is_active()));
create policy edit_customers on public.customers for update to authenticated using ((select public.is_active()));
create policy owner_customers on public.customers for delete to authenticated using ((select public.is_owner()));
create policy read_measurements on public.measurements for select to authenticated using ((select public.is_active()));
create policy add_measurements on public.measurements for insert to authenticated with check ((select public.is_active()));
create policy read_orders on public.orders for select to authenticated using ((select public.is_active()));
create policy read_items on public.order_items for select to authenticated using ((select public.is_active()));
create policy edit_items on public.order_items for update to authenticated using ((select public.is_active()));
create policy read_payments on public.payments for select to authenticated using ((select public.is_active()));
create policy owner_payments on public.payments for delete to authenticated using ((select public.is_owner()) and kind <> 'refund');

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.today_ist(), public.is_active(), public.is_owner(), public.save_order(jsonb),
  public.settle_order(bigint,numeric,text,boolean,uuid), public.cancel_order(bigint,boolean,text),
  public.owner_report(date,date), public.owner_backup(), public.restore_backup(jsonb) to authenticated;
grant execute on function public.setup_needed(), public.track_order(text) to anon, authenticated;

commit;
