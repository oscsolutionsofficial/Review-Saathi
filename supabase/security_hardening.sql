-- Review Saathi security hardening. Safe to run more than once.
-- Run it in the Supabase SQL Editor after final_schema.sql and production_final.sql.
--
-- Supabase gives the browser roles (anon, authenticated) access to every new
-- function and table in the public schema. `revoke ... from public` does not
-- remove that access, so it is removed here by role name.

-- 1. Functions that create accounts, locations or scans are for the server only.
do $$
declare fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('create_client_account', 'create_location', 'create_public_scan')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', fn.signature);
    execute format('grant execute on function %s to service_role', fn.signature);
  end loop;
end $$;

-- 2. Signed-in clients need these; visitors do not.
revoke all on function public.current_tenant_id() from public, anon;
revoke all on function public.is_superadmin() from public, anon;
revoke all on function public.current_tenant_has_feature(text) from public, anon;
revoke all on function public.get_tenant_dashboard_stats() from public, anon;

-- 3. The app writes through the server, so browser roles only need to read.
revoke all on public.tenants, public.profiles, public.users, public.plans, public.subscriptions,
  public.renewal_requests, public.payments_log, public.scans, public.private_feedback,
  public.audit_log, public.settings, public.locations
  from anon;
grant select on public.plans to anon;
revoke insert, update, delete, truncate, references, trigger on public.tenants, public.profiles, public.users, public.plans, public.subscriptions,
  public.renewal_requests, public.payments_log, public.scans, public.private_feedback,
  public.audit_log, public.settings, public.locations
  from authenticated;
drop policy if exists profiles_update_own on public.profiles;

-- 4. A client may only send a new, open renewal request for their own business.
grant insert (tenant_id, requested_plan_id, message) on public.renewal_requests to authenticated;
drop policy if exists renewals_insert_own on public.renewal_requests;
create policy renewals_insert_own on public.renewal_requests for insert to authenticated
with check (tenant_id = public.current_tenant_id() and status = 'pending' and admin_reply is null and resolved_at is null);

-- 5. Row level security must stay on for every table of this app.
do $$
declare tbl text;
begin
  foreach tbl in array array['tenants', 'profiles', 'users', 'plans', 'subscriptions', 'renewal_requests', 'payments_log', 'scans', 'private_feedback', 'audit_log', 'settings', 'locations'] loop
    execute format('alter table public.%I enable row level security', tbl);
  end loop;
end $$;

-- 6. Do not open future functions and tables to browser roles by default.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- Check: every row must say false.
select p.oid::regprocedure::text as server_only_function,
  has_function_privilege('anon', p.oid, 'execute') as open_to_visitors,
  has_function_privilege('authenticated', p.oid, 'execute') as open_to_logged_in_users
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('create_client_account', 'create_location', 'create_public_scan');
