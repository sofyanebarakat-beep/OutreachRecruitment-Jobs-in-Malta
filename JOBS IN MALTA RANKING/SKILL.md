---
name: jobs-in-malta-ranking
description: Work on ranking https://outreachrecruitment.net/jobs/ #1 for "jobs in Malta" (SEO + GEO). Use when the user asks about ranking /jobs/, the "jobs in Malta" keyword, the jobs hub, homepage-vs-/jobs/ cannibalisation, AI-search visibility for jobs, or the weekly Jobs in Malta KPIs.
---

# Jobs in Malta ranking skill

## The one rule
**/jobs/ is the only page that targets "jobs in Malta".** Every other page supports it and must not compete with it:

| Page | Targets | Links to /jobs/ with |
|---|---|---|
| `/` homepage | "recruitment agency Malta", brand | one clear "jobs in Malta" link in the jobs section |
| `/jobs/` | **jobs in Malta**, malta jobs, job vacancies Malta, vacancies Malta, careers Malta | — |
| Sector hubs (`/hospitality-jobs-in-malta/` …) | "<sector> jobs in Malta" | breadcrumb + "all jobs in Malta" |
| Job pages (`/jobs/<slug>/`) | "<title> jobs in Malta" | breadcrumb "Jobs in Malta" |
| Blog / campaign articles | long-tail questions | one contextual "jobs in Malta" link |

## Before any change
1. Run `python3 "JOBS IN MALTA RANKING/track_kpis.py"` to get today's numbers. Never guess positions.
2. Follow the repo rules: `git fetch`, a clean tree, push to main right after (GitHub Pages = live).
3. `jobs/index.html` grid, counts and sitemap are **regenerated from `tools/jobs_registry.json`** by
   `tools/update_jobs_listing.py`. Put content changes to /jobs/ **in the generator/template**, or they are wiped
   by the next daily sync. Hand edits to the card grid are always lost.
4. Sitewide HTML changes go through idempotent `tools/*.py` scripts (there is no include system).

## Never
- Never invent salaries, statistics, legal facts or quotes. Every figure on /jobs/ must come from
  `jobs_registry.json` (live counts) or an official source that you link (Identità, Jobsplus, EURES, MFHEA).
- Never add "jobs in Malta" to more page titles or H1s (that creates cannibalisation). Never stuff keywords.
- Never put JobPosting schema on list pages (`/`, `/jobs/`, hubs). It belongs only on single job pages (Google policy).
- Never mass-reopen closed jobs to inflate the count: closed status is real (see the ATS sync).
- Never put candidate or subscriber names or emails in commits: the repo is public.

## Order of work
Technical blockers → /jobs/ content → internal links → supporting content → authority → CTR tests.
Details and checkboxes: [02-seo-plan.md](02-seo-plan.md). AI search: [03-geo-plan.md](03-geo-plan.md).
