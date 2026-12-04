-- Email Tracking: opens, "clicked Apply" and "applied" per recipient.
--  * opens    — /functions/v1/email-open pixel (Edge Function, see supabase/functions/email-open)
--  * apply    — the person came from the email and clicked Apply on a job page
--  * applied  — the embedded application form (careers-page.com) reported a submitted application
-- Job pages call email_track_event() from /assets/analytics-events.js with the email token that
-- /email/click/ adds to the link (?et=…). Run once in Supabase → SQL Editor.

alter table public.email_sends add column if not exists opens int not null default 0;
alter table public.email_sends add column if not exists first_open_at timestamptz;
alter table public.email_sends add column if not exists last_open_at timestamptz;
alter table public.email_sends add column if not exists apply_clicks int not null default 0;
alter table public.email_sends add column if not exists first_apply_at timestamptz;
alter table public.email_sends add column if not exists applied_at timestamptz;
alter table public.email_sends add column if not exists applied_jobs text[] not null default '{}';

alter table public.email_clicks add column if not exists kind text not null default 'click';

create or replace function public.email_track_event(p_token uuid, p_kind text, p_url text default null, p_job text default null)
returns void language plpgsql security definer set search_path = public as $$
declare s record;
begin
  if p_kind = 'open' then
    update public.email_sends set opens = opens + 1, first_open_at = coalesce(first_open_at, now()), last_open_at = now()
     where token = p_token and opens < 200;
    return;
  end if;
  if p_kind = 'apply' then
    update public.email_sends set apply_clicks = apply_clicks + 1, first_apply_at = coalesce(first_apply_at, now())
     where token = p_token and apply_clicks < 100 returning id, campaign_id into s;
  elsif p_kind = 'applied' then
    update public.email_sends set applied_at = coalesce(applied_at, now()),
           applied_jobs = (select array_agg(distinct j) from unnest(applied_jobs || array[left(coalesce(p_job, ''), 200)]) j where j <> '')
     where token = p_token and cardinality(applied_jobs) < 50 returning id, campaign_id into s;
  else
    return;
  end if;
  if found then
    insert into public.email_clicks (send_id, campaign_id, url, kind)
    values (s.id, s.campaign_id, left(coalesce(p_url, ''), 2000), p_kind);
  end if;
end $$;

revoke all on function public.email_track_event(uuid, text, text, text) from public;
grant execute on function public.email_track_event(uuid, text, text, text) to anon, authenticated;
