-- Secure, revocable public Time Sheet links.
-- Public visitors can only read a single snapshot through the restricted RPC below.

create extension if not exists pgcrypto;

-- Same helper as supabase/admin_schema.sql (repeated so this file runs on its own).
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create table if not exists public.timesheet_shares (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  snapshot jsonb not null,
  employee_name text not null check (length(employee_name) between 1 and 120),
  client_name text check (length(client_name) <= 120),
  prepared_by text check (length(prepared_by) <= 120),
  password_hash text,
  expires_at timestamptz,
  approved_by text check (length(approved_by) <= 120),
  approved_at timestamptz,
  revoked_at timestamptz,
  view_count integer not null default 0,
  last_viewed_at timestamptz,
  created_by text not null default coalesce(auth.jwt() ->> 'email', ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.timesheet_shares enable row level security;
drop policy if exists timesheet_shares_admin_all on public.timesheet_shares;
create policy timesheet_shares_admin_all on public.timesheet_shares
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop trigger if exists timesheet_shares_touch on public.timesheet_shares;
create trigger timesheet_shares_touch before update on public.timesheet_shares
  for each row execute function public.touch_updated_at();

grant select, insert, update, delete on public.timesheet_shares to authenticated;

create or replace function public.timesheet_create_share(
  p_month text,
  p_snapshot jsonb,
  p_employee_name text,
  p_client_name text default null,
  p_prepared_by text default null,
  p_expires_at timestamptz default null,
  p_password text default null
) returns public.timesheet_shares
language plpgsql security definer set search_path = public, extensions as $$
declare result public.timesheet_shares;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_month !~ '^\d{4}-\d{2}$' or jsonb_typeof(p_snapshot -> 'days') <> 'object' then
    raise exception 'Invalid timesheet data';
  end if;
  insert into public.timesheet_shares
    (month, snapshot, employee_name, client_name, prepared_by, expires_at, password_hash)
  values
    (p_month, p_snapshot, trim(p_employee_name), nullif(trim(p_client_name), ''),
     nullif(trim(p_prepared_by), ''), p_expires_at,
     case when coalesce(length(p_password), 0) > 0 then crypt(p_password, gen_salt('bf', 10)) end)
  returning * into result;
  return result;
end $$;

create or replace function public.timesheet_public_get(p_token text, p_password text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare share public.timesheet_shares;
declare parsed_token uuid;
begin
  begin parsed_token := p_token::uuid; exception when others then return jsonb_build_object('status', 'not_found'); end;
  select * into share from public.timesheet_shares where token = parsed_token;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if share.revoked_at is not null then return jsonb_build_object('status', 'revoked'); end if;
  if share.expires_at is not null and share.expires_at <= now() then return jsonb_build_object('status', 'expired'); end if;
  if share.password_hash is not null and coalesce(p_password, '') = '' then
    return jsonb_build_object('status', 'password_required');
  end if;
  if share.password_hash is not null and share.password_hash <> crypt(coalesce(p_password, ''), share.password_hash) then
    return jsonb_build_object('status', 'invalid_password');
  end if;
  update public.timesheet_shares set view_count = view_count + 1, last_viewed_at = now() where id = share.id;
  return jsonb_build_object(
    'status', 'ok', 'month', share.month, 'snapshot', share.snapshot,
    'employee_name', share.employee_name, 'client_name', share.client_name,
    'prepared_by', share.prepared_by, 'expires_at', share.expires_at,
    'approved_by', share.approved_by, 'approved_at', share.approved_at,
    'created_at', share.created_at
  );
end $$;

create or replace function public.timesheet_public_approve(p_token text, p_password text, p_approved_by text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare share public.timesheet_shares;
declare parsed_token uuid;
begin
  begin parsed_token := p_token::uuid; exception when others then return false; end;
  select * into share from public.timesheet_shares where token = parsed_token for update;
  if not found or share.revoked_at is not null or (share.expires_at is not null and share.expires_at <= now()) then return false; end if;
  if share.password_hash is not null and share.password_hash <> crypt(coalesce(p_password, ''), share.password_hash) then return false; end if;
  if length(trim(coalesce(p_approved_by, ''))) not between 2 and 120 then return false; end if;
  update public.timesheet_shares set approved_by = trim(p_approved_by), approved_at = now() where id = share.id;
  return true;
end $$;

revoke all on function public.timesheet_create_share(text, jsonb, text, text, text, timestamptz, text) from public;
revoke all on function public.timesheet_public_get(text, text) from public;
revoke all on function public.timesheet_public_approve(text, text, text) from public;
grant execute on function public.timesheet_create_share(text, jsonb, text, text, text, timestamptz, text) to authenticated;
grant execute on function public.timesheet_public_get(text, text) to anon, authenticated;
grant execute on function public.timesheet_public_approve(text, text, text) to anon, authenticated;

-- Refresh the API schema cache so the new table and functions are available immediately.
notify pgrst, 'reload schema';
