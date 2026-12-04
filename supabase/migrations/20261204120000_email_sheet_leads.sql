-- Email Templates › "Leads from Google Sheet": every new lead in a Google Sheet (Meta lead-form
-- export) gets one branded email automatically. tools/email_campaign_sender.py reads the sheet,
-- adds each new lead as an email_sends row (meta = form name, platform, lead id) and sends it.
-- Run once in Supabase → SQL Editor.

alter table public.email_campaigns drop constraint if exists email_campaigns_audience_check;
alter table public.email_campaigns add constraint email_campaigns_audience_check
  check (audience in ('eligible', 'not_eligible', 'test', 'leads'));

alter table public.email_campaigns add column if not exists source_url text;     -- Google Sheet link
alter table public.email_campaigns add column if not exists leads_since timestamptz; -- null = every lead in the sheet

alter table public.email_sends add column if not exists meta jsonb not null default '{}'::jsonb;
