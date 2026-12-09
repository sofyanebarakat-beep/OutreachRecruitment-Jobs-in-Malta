# Why /jobs/ does not rank for "jobs in Malta" (diagnosis, 2026-12-09)

Source: Google Search Console, 28 days 2026-11-09 → 2026-12-06 (`track_kpis.py`), plus a review of the code.

## The numbers

| Signal | Value |
|---|---|
| Page Google shows for "jobs in malta" | **Homepage `/`, average position 5.3** (between 4.7 and 6.0 every week since October) |
| /jobs/ for "jobs in malta" | position 24 (shown only a few times) |
| "jobs in malta" impressions / clicks | 155 / **0** |
| Close variants (malta jobs, job vacancies malta, vacancies malta, careers malta…) | 305 impressions, 0 clicks, **all won by the homepage** |
| Queries /jobs/ appears for | mostly **brand and "recruitment"** queries: "outreach recruitment" (pos 1.8), "recruitment malta" (40), "recruitment agency" (52) |
| /jobs/ page overall | 63 clicks, 2,067 impressions, CTR 3.05 %, average position 17.3 |
| Wider Jobs + Malta cluster | 316 queries, 3,156 impressions, 91 clicks (hospitality, bus driver and visa-sponsorship pages bring most clicks) |

## Root causes (in order of impact)

1. **Google sees the homepage as the "jobs in Malta" page.** It has the most authority and links. Until Dec 2 it had
   the title, H2 and copy about jobs in Malta, and it still carries a "Jobs in Malta" H2, 17 mentions and
   **2 JobPosting schemas**. Google picks one page per query, and today it picks `/`.
   *The Dec 2 changes (canonical → `/jobs/`, homepage retitled "Recruitment Agency in Malta") have not been processed yet.*

2. **Google sees /jobs/ as a brand / agency page, not a jobs page.** Its queries are "outreach recruitment",
   "recruitment malta" and "recruitment agency". The page carries `EmploymentAgency` organisation schema and almost no text
   about *jobs in Malta*. Its 1,576 words are filter labels and 131 job cards.

3. **/jobs/ has no useful explanatory content.** There is no intro answering "how do I find a job in Malta", no
   EU / non-EU guidance, no salary overview, no FAQ, and "Malta and Europe" in the subtitle dilutes the topic.
   Searchers and AI engines have nothing to quote.

4. **Quality and duplication problems in the jobs cluster:**
   - The location filter, labelled "Country", lists duplicates: "St Julian'S / St. Julian / St. Julian'S", "Valetta / Valletta", "Malta, Malta".
   - Sector hubs have **no canonical tag**, and `/hospitality-jobs-in-malta` and `/hospitality-jobs-in-malta/` are two different
     live files splitting impressions (2,241 + 248).
   - Hubs that compete with each other: `engineering-jobs-in-malta` vs `engineering-and-maintenance-jobs-in-malta` (both around position 35),
     `manufacturing-jobs-in-malta` vs `factory-jobs-malta-foreigners`.
   - Only **41 of 131** open jobs show a salary.

5. **Competition.** jobsinmalta.com has an exact-match domain and about 1,900 listings, alongside Jobsplus, EURES and
   international boards. We cannot win on volume. We win on **freshness, salaries, EU / non-EU clarity, sector hubs
   and helpful guidance**, which large boards don't give.

## What is *not* the problem
- Internal links: 6,257 links already point to /jobs/, 1,836 of them with the anchor "jobs in Malta" (nav and footer). Don't add more sitewide.
- Indexing and crawling: /jobs/ is indexed, canonical to itself, in the sitemaps, and the grid is in the HTML (not JS-only).
- Title / H1: "Jobs in Malta – 131 Vacancies, Updated Daily" + H1 "Jobs in Malta" are already right.
