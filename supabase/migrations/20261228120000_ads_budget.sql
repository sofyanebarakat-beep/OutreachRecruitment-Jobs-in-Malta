-- Admin › Ads Budget: money received for ads (e.g. Nikki via Wise) and Meta Ads invoices.
-- Run once in Supabase → SQL Editor (project atcitaqyraeqngcsaeun). Safe to re-run.
--
-- Data: seo_settings key "ads-budget" (admin-only by existing RLS) →
--   { currency, funds: [{id,date,amount,from,method,note}], invoices: [{id,date,amount,description,invoice_no,file_path,file_url,file_name}] }
-- Files: storage bucket "ads-invoices" (single files readable by link so the shared page can open them;
--   only admins can list, upload or delete).
-- Sharing: ads_budget_shares holds revocable public links; ads_budget_public_get returns the LIVE budget for a valid link.

create extension if not exists pgcrypto;

-- ── Invoice files ──
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ads-invoices', 'ads-invoices', true, 10485760,
        array['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ads invoices admin read" on storage.objects;
create policy "ads invoices admin read" on storage.objects
  for select to authenticated using (bucket_id = 'ads-invoices' and public.is_admin());
drop policy if exists "ads invoices admin insert" on storage.objects;
create policy "ads invoices admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'ads-invoices' and public.is_admin());
drop policy if exists "ads invoices admin update" on storage.objects;
create policy "ads invoices admin update" on storage.objects
  for update to authenticated using (bucket_id = 'ads-invoices' and public.is_admin())
  with check (bucket_id = 'ads-invoices' and public.is_admin());
drop policy if exists "ads invoices admin delete" on storage.objects;
create policy "ads invoices admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'ads-invoices' and public.is_admin());

-- ── Public share links ──
create table if not exists public.ads_budget_shares (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  title text not null default 'Ads budget' check (length(title) between 1 and 120),
  revoked_at timestamptz,
  view_count integer not null default 0,
  last_viewed_at timestamptz,
  created_by text not null default coalesce(auth.jwt() ->> 'email', ''),
  created_at timestamptz not null default now()
);

alter table public.ads_budget_shares enable row level security;
drop policy if exists ads_budget_shares_admin_all on public.ads_budget_shares;
create policy ads_budget_shares_admin_all on public.ads_budget_shares
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.ads_budget_shares to authenticated;

create or replace function public.ads_budget_public_get(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare share public.ads_budget_shares;
declare parsed_token uuid;
declare budget jsonb;
begin
  begin parsed_token := p_token::uuid; exception when others then return jsonb_build_object('status', 'not_found'); end;
  select * into share from public.ads_budget_shares where token = parsed_token;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if share.revoked_at is not null then return jsonb_build_object('status', 'revoked'); end if;
  select value into budget from public.seo_settings where key = 'ads-budget';
  update public.ads_budget_shares set view_count = view_count + 1, last_viewed_at = now() where id = share.id;
  return jsonb_build_object('status', 'ok', 'title', share.title,
    'budget', coalesce(budget, '{}'::jsonb), 'shared_at', share.created_at);
end $$;

revoke all on function public.ads_budget_public_get(text) from public;
grant execute on function public.ads_budget_public_get(text) to anon, authenticated;
