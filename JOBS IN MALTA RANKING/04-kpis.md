# KPIs: tracking /jobs/ for "jobs in Malta"

**Automatic every day:** `track_kpis.py --commit` runs after the morning job sync. It adds a row to `kpi-tracker.csv`,
writes `reports/jobs-in-malta-kpis/latest.md` (a dated copy on Mondays), and pushes. View it in **Admin › Jobs in Malta KPIs**
(`/admin/#/jobs-kpis`). Search Console data lags about 3 days; the script handles that. Make decisions on Mondays using the
28-day numbers; daily changes are mostly noise.

## Main KPIs

| # | KPI | Where it comes from | Baseline 2026-12-09 | Target |
|---|---|---|---|---|
| 1 | **Page Google ranks for "jobs in malta"** | GSC query+page | `/` (homepage) | `/jobs/` |
| 2 | **/jobs/ position for "jobs in malta"** | GSC | 24.0 | ≤ 10 → ≤ 3 → 1 |
| 3 | "jobs in malta" clicks / CTR | GSC | 0 / 0 % | ≥ 10 % CTR once top 3 |
| 4 | Core variants: impressions / clicks / /jobs/ average position (malta jobs, job vacancies malta, vacancies malta, careers malta…) | GSC | 305 / 0 / 28.8 | /jobs/ ≤ 5 |
| 5 | **Jobs + Malta cluster** (all job/work/vacancy + Malta queries): queries / impressions / clicks | GSC | 316 / 3,156 / 91 | clicks +25 % a month |
| 6 | /jobs/ page clicks / impressions / CTR / position | GSC page | 63 / 2,067 / 3.05 % / 17.3 | CTR ≥ 5 %, position ≤ 8 |
| 7 | /jobs/ queries in the top 10 | GSC | 32 of 189 | rising every month |

## Supporting KPIs (inputs we control)

| # | KPI | Baseline | Target |
|---|---|---|---|
| 8 | Open jobs (live) | 131 | stable or rising (real jobs only) |
| 9 | Open jobs showing salary | 41 (31 %) | ≥ 60 % |
| 10 | /jobs/ words of explanatory text (not filters/cards). The script counts all words: baseline total 1,752 | ≈ 50 words of explanation | 900–1,300 words of explanation |
| 11 | Exact-anchor "jobs in Malta" links to /jobs/ | 1,836 | keep (don't inflate) |
| 12 | Google Job postings valid (GSC → Enhancements) | check | 100 % of open jobs valid, 0 errors |
| 13 | Google Business Profile reviews | check | +5 a month |
| 14 | Referring domains linking to /jobs/ or hubs | check (GSC → Links) | +3 a month |
| 15 | AI prompt check: mentioned / linked (6 prompts × 4 engines) | to measure in Jan | mentioned in ≥ 8/24, linked in ≥ 4/24 by March |
| 16 | GA4 sessions from AI referrers (chatgpt.com, perplexity.ai…) | check | rising |
| 17 | Applications started from /jobs/ (GA4 event `job_apply` / apply click) | check | rising (rankings must bring applicants) |

## Checkpoints

| Date | What should be true | If not |
|---|---|---|
| **2026-12-16** | Phase 1 shipped; /jobs/ starts appearing for core variants | Request indexing again; check the canonical in URL Inspection |
| **2027-01-06** | KPI 1 = `/jobs/`; KPI 2 ≤ 10 | Apply the Jan 6 decision in the SEO plan |
| **2027-02-03** | KPI 2 ≤ 5; cluster clicks ≥ 200 / 28 days; salary ≥ 50 % | Expand the /jobs/ guide; push authority tasks |
| **2027-03-03** | KPI 2 ≤ 3; KPI 3 CTR ≥ 10 %; AI mentions ≥ 8/24 | Title/description test; more PR and data posts |
| **2027-05/06** | KPI 2 = 1 | Authority is the remaining gap: links and brand mentions |

## How to read the numbers
- Position is an **average**. A move from 24 to 12 is real progress even with 0 clicks. Clicks start below position 5.
- Impressions for "jobs in malta" are small (~150 a month) because Search Console shows only searches where we appeared. As the ranking
  improves, **impressions rise too**. Watch both.
- When the page swaps from `/` to `/jobs/`, the position can dip for 1–2 weeks. Don't change things back during a swap.
- Compare 28-day windows (the default) for decisions. Use `--days 7` only to spot sudden drops.
