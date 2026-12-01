-- Email campaigns sent to job-alert subscribers through Google Workspace.
-- Admin › Email Templates queues a campaign; tools/email_campaign_sender.py (Mac launch agent,
-- every minute) sends it one email at a time with a pause between emails; Admin › Email Tracking
-- reads the results. Clicks are recorded by /email/click/ and unsubscribes by /email/unsubscribe/.
-- Run once in Supabase → SQL Editor.

create table if not exists public.email_campaigns (
  id uuid primary key default gen_random_uuid(),
  template text not null,
  subject text not null check (length(subject) between 1 and 200),
  preheader text,
  html text not null,
  audience text not null check (audience in ('eligible', 'not_eligible', 'test')),
  test_email text,
  jobs text[] not null default '{}',
  status text not null default 'queued' check (status in ('queued', 'sending', 'paused', 'sent', 'cancelled')),
  gap_seconds int not null default 30 check (gap_seconds between 10 and 3600),
  daily_cap int not null default 300 check (daily_cap between 1 and 1500),
  total int not null default 0,
  created_by text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.email_sends (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.email_campaigns(id) on delete cascade,
  subscriber_id uuid references public.job_alert_subscribers(id) on delete set null,
  email text not null,
  full_name text,
  token uuid not null unique default gen_random_uuid(),
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'skipped')),
  error text,
  sent_at timestamptz,
  clicks int not null default 0,
  first_click_at timestamptz,
  last_click_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (campaign_id, email)
);
create index if not exists email_sends_campaign_idx on public.email_sends (campaign_id, status);
create index if not exists email_sends_sent_at_idx on public.email_sends (sent_at desc);

create table if not exists public.email_clicks (
  id bigint generated always as identity primary key,
  send_id uuid not null references public.email_sends(id) on delete cascade,
  campaign_id uuid not null references public.email_campaigns(id) on delete cascade,
  url text not null,
  clicked_at timestamptz not null default now()
);
create index if not exists email_clicks_campaign_idx on public.email_clicks (campaign_id, clicked_at desc);

alter table public.email_campaigns enable row level security;
alter table public.email_sends enable row level security;
alter table public.email_clicks enable row level security;

drop policy if exists email_campaigns_admin_all on public.email_campaigns;
create policy email_campaigns_admin_all on public.email_campaigns
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists email_sends_admin_all on public.email_sends;
create policy email_sends_admin_all on public.email_sends
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists email_clicks_admin_all on public.email_clicks;
create policy email_clicks_admin_all on public.email_clicks
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop trigger if exists email_campaigns_touch on public.email_campaigns;
create trigger email_campaigns_touch before update on public.email_campaigns
  for each row execute function public.touch_updated_at();

-- Public: record a click from the /email/click/ redirect page (token = one recipient of one campaign).
create or replace function public.email_track_click(p_token uuid, p_url text)
returns void language plpgsql security definer set search_path = public as $$
declare s record;
begin
  if p_url is null or p_url !~* '^https?://' then return; end if;
  update public.email_sends
     set clicks = clicks + 1, first_click_at = coalesce(first_click_at, now()), last_click_at = now()
   where token = p_token and clicks < 500
  returning id, campaign_id into s;
  if found then
    insert into public.email_clicks (send_id, campaign_id, url) values (s.id, s.campaign_id, left(p_url, 2000));
  end if;
end $$;

-- Public: unsubscribe from the /email/unsubscribe/ page.
create or replace function public.email_unsubscribe(p_token uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare s record;
begin
  update public.email_sends set unsubscribed_at = coalesce(unsubscribed_at, now())
   where token = p_token returning subscriber_id, email into s;
  if not found then return false; end if;
  update public.job_alert_subscribers set status = 'unsubscribed'
   where id = s.subscriber_id or email = lower(s.email);
  return true;
end $$;

revoke all on function public.email_track_click(uuid, text) from public;
revoke all on function public.email_unsubscribe(uuid) from public;
grant execute on function public.email_track_click(uuid, text) to anon, authenticated;
grant execute on function public.email_unsubscribe(uuid) to anon, authenticated;
