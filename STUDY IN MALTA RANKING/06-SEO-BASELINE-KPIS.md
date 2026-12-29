# 06. SEO baseline and KPIs: Study in Malta

**Updated:** 29 Dec 2026 (Day 1, step 6). This replaces the 21 Dec baseline, which is still in git history.

**Source:**
- Search Console API, web search, final data to **27 Dec 2026**.
- URL Inspection API and the GA4 Data API (existing tag).

Details are in [20-GSC-PERFORMANCE-REPORT.md](20-GSC-PERFORMANCE-REPORT.md), keywords in [21-KEYWORD-PERFORMANCE.csv](21-KEYWORD-PERFORMANCE.csv), and the weekly series in [22-WEEKLY-SEO-TRACKING.csv](22-WEEKLY-SEO-TRACKING.csv).

**Context:** the landing page `/study-in-malta` is **locked** (owner decision, 23 Dec). Growth must come from News & Updates articles, internal links to the landing page, and technical fixes that need approval.

## Baseline (frozen 29 Dec 2026)

| KPI | 7 days (21–27 Dec) | 28 days (30 Nov – 27 Dec) | 90 days (29 Sep – 27 Dec) |
|---|---|---|---|
| Study pages: clicks | 3 | 24 | 78 |
| Study pages: impressions | 665 | 3,391 | 10,422 |
| Study pages: CTR | 0.45% | 0.71% | 0.75% |
| Study pages: average position | 10.8 | 11.6 | 11.7 |
| Study searches: clicks / impressions | 0 / 217 | 2 / 1,111 | 9 / 3,793 |
| Study searches: average position | 18.2 | 17.6 | 17.4 |
| `/study-in-malta`: clicks / impressions | 0 / 3 | 0 / 8 | 2 / 39 |
| `/study-in-malta` impressions for "study in malta" | 0 | 0 | 0 |
| For comparison, jobs pages: clicks / impressions | 218 / 4,808 | 880 / 18,654 | 2,105 / 51,675 |
| Whole site: clicks / impressions | 328 / 6,512 | 1,499 / 28,402 | 4,682 / 79,773 |

### Other signals

| Signal | Value | Source |
|---|---|---|
| Study URLs in sitemaps | 40 | live sitemaps |
| Study URLs indexed | 38 of 40 | URL Inspection, 29 Dec |
| Not indexed | `/healthcare-for-students-in-malta` (new to Google); `/study-in-malta-complete-guide/` (Google chose the no-slash URL) | URL Inspection |
| Study in Malta articles published | 10 in total, 0 in the week to 27 Dec | Supabase campaign |
| Organic sessions on study landing pages | 4 a week, 93 in 90 days | GA4 |
| Clicks to the consultation platform | 8 a week (26, 24, 12, 8 over the last 4 weeks), 157 in 90 days | GA4 outbound clicks |
| Student leads | **Not measurable here** (captured on consultation.outreachstudy.eu) | – |

### Target keywords: who ranks today (90 days)

| Keyword | Exact-match impressions / position | URL Google shows |
|---|---|---|
| study in malta | 29 / 55.2 | India page (pos 79), complete guide (16.5), `/malta-study-guide` (6.3, 3 impressions). **Not the landing page.** |
| study in malta 2027 | no data | – |
| study in malta for international students | 10 / 38.4 | complete guide (25.8) |
| english courses in malta | 68 / 20.5 (variants: 750 / 15.4) | `/english-language-courses-in-malta` |
| universities in malta | no data (variants: 35 / 5.0) | `/is-malta-good-for-international-students` |
| malta student visa | 24 / 50.0 | `/malta-study-guide/malta-student-visa-requirements` (duplicate copy), visa guide |
| cost of studying in malta | no data (variants: 22 / 35.0) | the living-cost pages |
| study and work in malta | 1 / 91 (variants: 104 / 9.0) | `/malta-study-guide/working-while-studying-in-malta` (duplicate copy) |

"No data" means Search Console recorded no impressions. It does not mean nobody searches for it.

## What the baseline says

1. **Visibility is there, clicks are not.** Study pages get about 850 impressions a week at an average position of 11–12, but their CTR is 0.7%: almost everything sits on page 2.
2. **The landing page is invisible in search.** In 90 days it had 39 impressions, all from brand searches. Google gives "study in malta" impressions to other pages, mostly at positions 16–79. The landing page is locked, so the realistic route is links from new articles and consolidating the duplicate pages.
3. **Duplicate copies split rankings.** Three of the top 5 study pages by impressions are `/malta-study-guide/*` copies (healthcare, working, accommodation). The visa-requirements copy is the URL Google shows for "malta student visa". Google indexes several of these copies alongside the root pages.
4. **The English courses cluster is the biggest opportunity and is under-performing.** It has about 1,300 impressions in 90 days (twice the previous 90 days) at position 15–20, with 1 click. A dedicated page exists, so the problem is on-page and its snippet, not a missing article.
5. **Desktop is weak:** study pages average position 19.5 on desktop and 12.3 on mobile.
6. **The demand signals for our markets are Nepal and Kenya:** position 7–11 with clicks. India has impressions but sits at position 32.

## Recommended first five articles (News & Updates, Study in Malta category)

Criteria (Task 4):
- real impressions in Search Console;
- position 5–20, or growing;
- student intent;
- **no dedicated page already**.

Themes that already have a dedicated page are listed separately below.

| # | Article (slug) | Search Console evidence | Why first | Dependency |
|---|---|---|---|---|
| 1 | **Universities and colleges in Malta: public, private and how to check a licence** (`universities-and-colleges-in-malta`) | Tracked keyword with no dedicated page. University searches ("is malta university good", "university of malta", "malta university requirements for indian students") show us at **position 3.8–5** through an unrelated page, with 35 impressions in 90 days and growing (14 → 42 across the study theme). | A gap that Google already associates with us, and it supports the anti-fraud message. **The draft is ready** (`drafts/01-…`). | Owner: partner list. Editor: MFHEA licence check by hand. |
| 2 | **Student life in Malta for international students: daily life, transport and costs** (`student-life-in-malta-international-students`) | "international student life in malta": 56 impressions, position 13.6, **growing from 9 to 32 per 28 days**. "life in malta for international students": 38 impressions, position 7.5. Both are served by the "Is Malta good" review, which mentions "student life" twice and has a 1.3% CTR. | Growing demand with no dedicated page. It absorbs the planned "getting around Malta" article (calendar #10). It must not target "is malta good…", which stays with the review page. | Transport fares and cards to verify with Malta Public Transport. |
| 3 | **MBA in Malta for non-EU students: entry, visa and costs** (`mba-in-malta-non-eu-students`) | "mba in malta": **0 → 29 impressions per 28 days** (20 in the last 7 days), position 24, the fastest-growing study search. The only MBA page targets *European* students. | Fastest-growing search. Non-EU intent (visa, permit, funds rule) is not covered. Distinct from the EU page and the part-time MBA page. | Partner MBA prices from the owner (F/E4). Cannibalisation check against the EU MBA page after 4 weeks. |
| 4 | **Study in Malta 2027: intakes, deadlines and application timeline** (`study-in-malta-2027-intakes-application-timeline`) | Tracked keyword, no data yet (seasonal). Last cycle: "study in malta 2026" had 25 impressions at position 15.9, and "malta student visa intake 2026" got 1 click at position 8.4–10. | Must be published before 2027 searches start. The year is in the title, so it doesn't compete with the landing page. | Partner intake dates from the owner, and UM deadlines. |
| 5 | **Tuition fees in Malta for international students (2026–27)** (`tuition-fees-in-malta-international-students`) | Tracked keyword "cost of studying in malta": only the living-cost pages appear, at position 18–41 (22 impressions). No tuition page exists. | Commercial intent, close to the consultation. Merges the reviewed cost draft with the approved tuition topic. | European Commission averages and UM fees are verified. Partner prices from the owner. |

**Next in line:**
- **#6 IELTS and Cambridge exam preparation in Malta.** "compare accredited english schools in malta for exam pr…" has 19 impressions at position 9.5, and the English theme is the biggest.
- **#7 Nepal country guide** (fix the existing draft). Nepal is the only target market with study clicks in the last 28 days (position 9–11), but this depends on the owner confirming Outreach recruits there.

### Themes with real demand that already have a page

These need on-page fixes (approval required), not new articles:

| Theme | 90-day impressions / position | Existing page | Fix (do not write a competing article) |
|---|---|---|---|
| English courses | ~1,300 / 15–20, 1 click | `/english-language-courses-in-malta` | Title and snippet, intro answer, exam-prep section linking to #6 |
| Student accommodation | 448 / 16.5 | three competing copies | Choose one canonical (pending decision) |
| Health insurance | 153 / 8–10, 0 clicks | `/malta-study-guide/healthcare-for-students-in-malta` (root copy not yet known to Google) | Canonical decision, then a title that mentions "€100,000 insurance for the student visa" |
| Is Malta good for students | 603 / 11.7 | `/is-malta-good-for-international-students` (CTR 1.3%) | Title and snippet only |
| Working hours | 134 / 8.4 | two working pages plus a copy | Canonical decision. Hours stay "15 or 20, check with Jobsplus" until Identità is consistent |

### Revised calendar order

This changes [14-30-DAY-EDITORIAL-CALENDAR.md](14-30-DAY-EDITORIAL-CALENDAR.md); owner approval needed.

| Slot | Article |
|---|---|
| Mon 5 Jan (first slot after approval) | #1 Universities |
| Wed 7 Jan | #2 Student life |
| Fri 9 Jan | #4 Study in Malta 2027 |
| Mon 12 Jan | #5 Tuition fees |
| Wed 14 Jan | #3 MBA for non-EU students |

- "First weeks in Malta" and "post-study permit" move to the following weeks. Their facts are verified, but Search Console shows no demand yet.
- The EU-citizen and Kenya draft fixes follow those.

## KPIs and targets

| KPI | Baseline (29 Dec) | 30 days | 90 days | Notes |
|---|---|---|---|---|
| Study pages: clicks a week | 3 (6 average over 4 weeks) | 10 | 25 | holiday low in the baseline week |
| Study pages: CTR (28 days) | 0.71% | 1.0% | 2.0% | |
| Study searches: average position (28 days) | 17.6 | 16 | 13 | |
| New Study articles published and indexed | 0 | 5 | 13 | one row in the tracker each week |
| Study URLs indexed / in sitemaps | 38 / 40 | 40 / 40 | all | |
| Duplicate pairs with an agreed canonical | 0 of 14 | decision made | Google agrees | |
| `/study-in-malta` impressions (28 days) | 8 | more than 0 for non-brand searches | steady weekly | landing page locked: links only |
| "study in malta": the landing page appears for the exact query | no | – | yes | |
| "universities in malta": our page in the top 10 | no page | article live | top 10 | |
| Consultation clicks a week (GA4) | 8 (18 average over 4 weeks) | 20 | 30 | outbound click event |
| Student leads | not measurable | measurement agreed with the platform | baseline | needs platform data |

Targets are goals, not forecasts. Google decides rankings and timing.
