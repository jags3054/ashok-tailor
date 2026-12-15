-- Only for a project that is already running without order tracking.
-- Adds the customer tracking page and UPI. All data stays. Run once in Supabase > SQL Editor.

begin;

alter table public.shop_settings add column upi_id text not null default '';
alter table public.orders add column track_code text not null unique default replace(gen_random_uuid()::text, '-', '');

drop view public.orders_view;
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

revoke all on public.orders_view from anon, authenticated;
grant select on public.orders_view to authenticated;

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

revoke execute on function public.track_order(text) from public;
grant execute on function public.track_order(text) to anon, authenticated;

commit;
