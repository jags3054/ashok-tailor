-- Only for a project that is already running without the backup button.
-- All data stays. Run once in Supabase > SQL Editor, after update-tracking.sql.

begin;

alter table public.shop_settings add column last_backup_at timestamptz;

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

revoke execute on function public.owner_backup(), public.restore_backup(jsonb) from public, anon, authenticated;
grant execute on function public.owner_backup(), public.restore_backup(jsonb) to authenticated;

commit;
