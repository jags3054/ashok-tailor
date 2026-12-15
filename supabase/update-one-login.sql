-- Only for a project where the FIRST version of schema.sql was already run.
-- Keeps all customers, orders and bills. Run once in Supabase > SQL Editor.
-- It removes every old email login. Afterwards open the app and create the new login with mobile number and password.

begin;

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

grant execute on function public.setup_needed() to anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

delete from auth.users where id in (select id from public.profiles);

commit;
