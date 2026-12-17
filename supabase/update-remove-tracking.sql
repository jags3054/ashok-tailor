-- For a project that already has customer tracking. Run once in Supabase > SQL Editor, AFTER the new app is live.
-- Removes the public tracking lookup and its codes. Customers, measurements, orders and payments all stay.

begin;

drop function if exists public.track_order(text);
drop view public.orders_view;
alter table public.orders drop column if exists track_code;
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

alter table public.shop_settings alter column bill_note set default 'Please bring this bill at delivery.';
update public.shop_settings set bill_note = replace(bill_note, 'कपडे घेताना हे बिल सोबत आणावे. ', '');

commit;
