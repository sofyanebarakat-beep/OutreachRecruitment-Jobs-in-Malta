# Day 6: /jobs/ landing page, on-page SEO for "Jobs in Malta"

Branch `seo/day6-jobs-landing-page`, from `main` at 7651eb072. Not merged, not pushed. Checked 29 December 2026.

## 1. Keyword ranking comparison (Search Console; latest data 27 Dec)

Figures are clicks / impressions / CTR / average position.

| Query | Page | 7 days | 28 days | 90 days |
|---|---|---|---|---|
| jobs in malta | / | 0 / 17 / 0% / 3.3 | 1 / 125 / 0.8% / 4.0 | 3 / 495 / 0.6% / 6.3 |
| jobs in malta | /jobs/ | 6 / 37 / 16.2% / 24.7 | 10 / 62 / 16.1% / 24.2 | 10 / 63 / 15.9% / 24.1 |
| malta jobs | / | 0 / 5 / – / 3.2 | 0 / 8 / – / 3.6 | 0 / 32 / – / 10.2 |
| malta jobs | /jobs/ | 0 / 2 / – / 29.5 | 0 / 21 / – / 24.6 | 0 / 23 / – / 25.5 |
| job vacancies in malta | / | 0 / 1 / – / 3.0 | 0 / 1 / – / 3.0 | 0 / 1 / – / 3.0 |
| job vacancies in malta | /jobs/ | 0 / 1 / – / 21.0 | 0 / 9 / – / 30.8 | 0 / 9 / – / 30.8 |
| find a job in malta | / | 0 / 2 / – / 13.0 | 0 / 2 / – / 13.0 | 0 / 9 / – / 7.4 |
| find a job in malta | /jobs/ | – | 0 / 2 / – / 22.5 | 0 / 2 / – / 22.5 |
| jobs in malta for foreigners | / | – | – | 1 / 1 / – / 19.0 |
| jobs in malta for foreigners | /jobs/ | 0 / 1 / – / 91.0 | 0 / 1 / – / 91.0 | 0 / 1 / – / 91.0 |
| latest jobs in malta | – | no impressions in any period | | |

Weekly trend for "jobs in malta", impressions (position):

| Week | / | /jobs/ |
|---|---|---|
| 30 Nov | 38 (4.7) | 2 (24.0) |
| 7 Dec | 28 (4.4) | 6 (20.8) |
| 14 Dec | 42 (3.5) | 17 (24.5) |
| 21 Dec | 17 (3.3) | 37 (24.7) |

**Finding.** Since the homepage was de-optimised on 9 Dec, Google has been showing /jobs/ more often for "jobs in Malta". /jobs/ now gets most of the impressions, but it ranks around 24 against the homepage's 3–4.

- The risk is real: if the swap completes at today's /jobs/ strength, the query falls from page 1 to page 3.
- /jobs/ has no CTR problem (16% when shown). The gap is ranking strength.
- The homepage is unchanged on this branch, as required.
- Of the 28-day impressions, 143 come from Malta (homepage average 6.4) and 16 from France.

## 2. Competitor analysis

Search results were collected from a US index, so they are not a Malta-localised results page. Leading results: Jobsplus, Indeed, NextMove, Careerjet, JobHound, UniRecruit, VacanciesMT, Angel-Jobs. I also reviewed jobsinmalta.com and keepmeposted.com.mt directly.

| Site | Listings | Filters | Salaries | Guidance for candidates | FAQ |
|---|---|---|---|---|---|
| jobsinmalta.com | "1344 Jobs" link, none on the page | category chips | no (calculator link) | blog teasers, testimonials from 2021 | no (separate /faqs) |
| keepmeposted.com.mt | did not render ("Loading…") | category chips, part-time | not seen | ~200 words | 5 account/CV questions |
| jobsplus.gov.mt | 3 cards | locality, industry, job type | no | funding schemes, courses | no |
| nextmove.mt | claims 12,336; 9 cards | none on the page; 24 category counts | no | recruiter marketing | 4 platform questions |
| jobhound.mt/jobs | 36 cards per page, 15 pages | type, level, workplace | some cards | ~100 words | no |
| **outreachrecruitment.net/jobs/** | **133 (130 Malta + 3 France)** | **keyword, category (17), town (27), sort** | **50 published** | **EU/EEA/Swiss and non-EU guidance with official sources, process, salary basis** | **11 candidate questions** |

Competitors win on volume, and one H1 pattern is shared ("Jobs in Malta" / "Find Your Next Job in Malta"). None explains work eligibility for non-EU candidates, none states its salary basis, and their FAQs are about using the platform rather than finding a job. Outreach's advantage is trust and depth: verified roles, published pay, permit guidance, and town and sector browsing.

## 3. Content gaps found on /jobs/

- **Wrong statistic:** "range €360–€70,000 a year (annualised)". €360 is a weekly wage that wasn't annualised. The same bug was in the "By the numbers" generator.
- **Broken internal link:** "Healthcare (2)" linked to `/healthcare-jobs-in-malta/`, which returns 404. That page has never existed.
- **Missed hub link:** "Retail (1)" linked to a filter, although an indexable `/retail-jobs-in-malta/` hub exists.
- **No contextual links** from the guide's "Sectors hiring now" text to the sector hubs.
- **Missing FAQs** from the brief: which industries are hiring, whether full-time jobs are available, how often vacancies are updated.
- **Non-EU guidance** had no processing-time information. Identità's official page gives it.
- **Already present, kept as is:**
  - one H1 "Jobs in Malta";
  - "Latest" vacancies with filters, browsing by sector and by town;
  - "How to find and apply" with steps;
  - EU/EEA/Swiss and non-EU sections, the salary basis and the application process;
  - official sources (Your Europe, Identità, Jobsplus, EURES), and Malta vs international roles counted separately.

  A separate generic "Working in Malta" section was not added: it would repeat these cards, and the brief asks to avoid repetitive text.
- **Also found:** the "By the numbers" box on 151 articles says "133 open jobs in Malta"; the Malta-only figure is 130, because the 3 France roles were counted. Article edits are paused until approved, so only the generator was fixed.

## 4. Title and meta description: unchanged

| | Current (kept) | Suggested in the brief |
|---|---|---|
| Title | Jobs in Malta – 130 Vacancies, Updated Daily (December 2026) | Jobs in Malta \| Latest Job Vacancies \| Outreach Recruitment |
| Description | Browse 130 jobs in Malta. Hospitality, engineering, sales, finance and more. 50 with salary shown. EU and non-EU candidates welcome. Apply online. | Discover the latest jobs in Malta with Outreach Recruitment… |

The data does not support a change:
- /jobs/ already earns 16% CTR on "jobs in Malta"; the problem is position, not the snippet.
- The current title leads with the exact keyword and carries an accurate, daily-updated count and freshness signal that the suggestion drops.
- Both values are generated daily from the registry, so they stay accurate.

## 5. Content improvements (all kept by the daily generator)

- **Salary range**, in "at a glance" and the salary card: €13,000–€70,000. Monthly and weekly pay are annualised; hourly rates are excluded, and the text says so.
- **Non-EU card:** "Identità states that the law allows up to four months to process an application, with an average closer to two months once all required documents are submitted." This was checked on identita.gov.mt today. No sponsorship, permit, accommodation or job is promised.
- **Guide review date** updated to 29 December 2026. All Single Permit and EU statements were re-checked against Identità and Your Europe.
- **3 new FAQ answers**, added to the existing FAQPage block so it matches the visible text:
  - What industries are currently hiring in Malta? (live top 3 sectors, linked to their hubs)
  - Are full-time jobs available in Malta? ("All 130 vacancies in Malta listed today are full-time", checked against the careers-page fact sheets)
  - How often are the vacancies updated? (the daily check against the careers page)

## 6. Internal links added or corrected

| Where | Anchor | Destination (live 200, self-canonical) |
|---|---|---|
| Sectors hiring now | engineering and maintenance (24) | /engineering-jobs-in-malta/ |
| Sectors hiring now | hospitality (19) | /hospitality-jobs-in-malta/ |
| Sectors hiring now | marine and shipping (13) | /marine-jobs-in-malta/ |
| Sectors hiring now | finance and accounting (11) | /finance-jobs-in-malta/ |
| FAQ: industries hiring | the top 3 sectors | engineering, hospitality, marine hubs |
| Browse by sector | Retail (1) | /retail-jobs-in-malta/ (was a filter link) |
| Browse by sector | Healthcare (2) | /jobs/?category=Healthcare (was a 404) |

Construction, manufacturing, customer service, IT and sales were already linked from "Browse by sector"; all 10 hub targets were checked as 200 and self-canonical. The links follow the live counts: when the top sectors change, the links change with them.

## 7. Files modified

- `tools/update_jobs_listing.py`: weekly annualisation, the Retail and Healthcare targets, sector links, and the FAQ items with their FAQPage entries
- `tools/article_sources_facts.py`: weekly annualisation; "open jobs in Malta" counts Malta and Gozo roles only
- `jobs/index.html`: regenerated, plus the non-EU sentence and the review date
- `reports/seo-day6/day6-report.md`

`index.html` (the homepage), the job pages, the URLs, the design and the application flow are unchanged.

## 8. Tests

- **Rebuild:** running `update_jobs_listing.py` twice gives byte-identical output.
- **Full daily page pipeline** (`sync_job_listings`, `fix_hub_canonicals`, `fix_job_urls`): all the new content survives.
- **Browser, local build, 1366 px and 500 px:**
  - title, description and canonical as above; `index, follow`; exactly one H1;
  - H2 order: at a glance → vacancies → by sector → by town → guide → FAQ → job alerts;
  - no horizontal overflow; 11 FAQ items visible, and the new items open on click;
  - `?category=Healthcare` shows exactly the 2 Healthcare roles; `?category=Logistics` shows 11.
- **FAQPage block:** the 3 new answers match the visible text exactly.
- **Existing tests:** 3/3 pass (run as `.cjs`, see the Day 5 note).
- **`audit_jobposting.py`:** 130 MT + 3 FR, no `validThrough`, `directApply` true: 0. Google Jobs data unchanged.
- **Pre-existing console error,** also live: `hasAttribute` of null inside Webflow's own runtime (`webflow.schunk`). Not touched; removing Webflow chunks breaks the navigation.

## 9. Remaining risks

1. **The ranking swap is in progress.** If Google settles on /jobs/ before it gains strength, "jobs in Malta" could drop from about position 3 to about 24. Watch it weekly. The homepage was left as it is.
2. **On-page changes alone won't close a gap of about 20 positions.** Competitors have 10–100× the listings and far more links pointing at them.
3. **Article facts still say 133:** about 151 articles keep "133 open jobs in Malta" until article edits are approved and the Monday refresh runs.
4. **The new FAQ answers are written by `update_jobs_listing.py`.** If someone edits those three items by hand, the next daily run puts the generated text back. That's intended.
5. **Day 5 (`seo/day5-sitemap-automation`) is still unmerged.** Both branches change `tools/update_jobs_listing.py`, in different functions. Merge Day 5 first, then this branch.

## 10. Day 7 recommendations

1. **Links pointing at /jobs/:** make the internal links that matter most point at /jobs/ with natural anchors. Include the hub pages' "all jobs" links and article mentions of "jobs in Malta", without changing the homepage's own ranking content.
2. **Earn mentions on Maltese sites:** use real data, e.g. a monthly "Jobs in Malta salary snapshot" from the live listings, which competitors don't publish.
3. **Track the swap:** run the KPI script weekly to see which page Google ranks and at what position. If /jobs/ stays beyond 20 while the homepage loses impressions, review the 9 Dec de-optimisation.
4. **Approve article edits** so the facts box shows the Malta-only count (130) and the corrected salary maths.
5. **Show a posted date** ("Posted 18 Dec") on job cards: real freshness that competitors show and /jobs/ only uses for sorting.

Sources: Google Search Console (property https://outreachrecruitment.net/); Identità Single Permit pages (identita.gov.mt); Your Europe, working abroad (europa.eu); the competitor pages listed in section 2.
