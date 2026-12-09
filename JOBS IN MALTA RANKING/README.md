# Jobs in Malta: ranking playbook for /jobs/

**Goal:** https://outreachrecruitment.net/jobs/ ranks **#1 on Google for "jobs in Malta"** and is the page
AI assistants (Google AI Overviews, ChatGPT, Perplexity, Copilot) cite when people ask where to find jobs in Malta.

| File | What it is |
|---|---|
| [SKILL.md](SKILL.md) | Rules for Claude (and anyone) working on this goal. Read first. |
| [01-diagnosis.md](01-diagnosis.md) | Why /jobs/ doesn't rank today, with Search Console evidence |
| [02-seo-plan.md](02-seo-plan.md) | The 12-week SEO plan, week by week, with owners |
| [03-geo-plan.md](03-geo-plan.md) | GEO: how to get /jobs/ cited by AI search |
| [04-kpis.md](04-kpis.md) | KPIs, targets, checkpoints and how to read them |
| [05-jobs-page-content-brief.md](05-jobs-page-content-brief.md) | Exact content blocks to add to /jobs/ (intro, guide, FAQ) |
| [06-day-by-day-plan.md](06-day-by-day-plan.md) | **Day-by-day plan**: 10 Dec 2026 → 5 Mar 2027, on-page and off-page tasks for every working day |
| [07-backlinks-offpage.md](07-backlinks-offpage.md) | Backlinks and off-page: rules, anchor mix, target list by tier, 6 email templates |
| [backlink-tracker.csv](backlink-tracker.csv) | One row per link requested or earned |
| [track_kpis.py](track_kpis.py) | Weekly KPI pull (Search Console + repo). Writes `reports/jobs-in-malta-kpis/<date>.md` |
| [kpi-tracker.csv](kpi-tracker.csv) | One row per weekly run, for charts |

## Daily, automatic

Every morning, after the 07:00 job sync, `tools/run_sync_agent.sh` runs `track_kpis.py --commit`:
- adds today's row to `kpi-tracker.csv` (one row per day; a re-run replaces that day),
- writes `reports/jobs-in-malta-kpis/latest.md` (plus a dated copy every Monday),
- commits and pushes, so **Admin › Jobs in Malta KPIs** (`/admin/#/jobs-kpis`) shows the latest numbers, the trend chart and the daily history.

Manual run (any time):
```bash
python3 "JOBS IN MALTA RANKING/track_kpis.py"          # 28-day window
python3 "JOBS IN MALTA RANKING/track_kpis.py" --days 7 # short-term check (not saved in the history)
```

Each Monday, compare the numbers with the checkpoint in [04-kpis.md](04-kpis.md), then do
that day's tasks in [06-day-by-day-plan.md](06-day-by-day-plan.md).

Baseline (2026-12-09): "jobs in Malta" is ranked by the **homepage at position 5.3** (0 clicks).
/jobs/ is at **position 24**.
