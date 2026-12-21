# 06. SEO baseline and KPIs

**Source:** Google Search Console API, property `https://outreachrecruitment.net/`, pulled 21 December 2026. Data ends 18 December (normal delay). All countries and devices unless stated.

"Study pages" are URLs containing words such as study, student, MBA, course, visa or webinar, without job pages. The filter includes the pre-departure course article, which is for workers.

## Baseline

| Measure | 24 Oct – 20 Nov | 21 Nov – 18 Dec | 20 Sep – 18 Dec (90 days) |
|---|---|---|---|
| Study pages: clicks | 26 | 32 | 101 |
| Study pages: impressions | 3,428 | 3,988 | 13,280 |
| Study pages: click rate | 0.76% | 0.80% | 0.76% |
| Study pages: average position | 11.8 | 10.9 | 10.9 |
| Study searches*: clicks | 4 | 5 | 14 |
| Study searches*: impressions | 1,359 | 1,174 | 4,654 |
| Whole site: clicks | 1,334 | 1,653 | 5,172 |

*Searches containing study words and not "job". Google hides rare searches, so these totals are lower than the page totals.

## Landing page `/study-in-malta`

| Period | Clicks | Impressions | Impressions for "study in malta" |
|---|---|---|---|
| August | 0 | 19 | 0 |
| September | 0 | 18 | 0 |
| 1–26 October | 1 | 16 | 0 |
| 27 Oct – 20 Nov (after links moved) | 1 | 10 | 0 |
| 21 Nov – 18 Dec | 0 | 8 | 0 |

The page was weak before the links moved and has fallen since. With numbers this small, the fall is not proof of cause.

## Target keywords, 90 days

| Keyword | Best page shown | Average position | Impressions |
|---|---|---|---|
| study in malta | `/malta-study-guide` | 6.3 | 3 (29 across all pages) |
| study in malta for international students | `/study-in-malta-complete-guide` | 19.2 | 5 |
| malta student visa | `/malta-study-guide/malta-student-visa-requirements` | 43.8 | 19 |
| courses in malta | none | – | 0 |
| universities in malta | none | – | 0 |
| cost of studying in malta | none | – | 0 |
| study and work in malta | none | – | 0 |

Zero means Search Console reported no impressions. It does not mean nobody searches for it.

## Top study pages, 90 days

| Page | Clicks | Impressions | Position |
|---|---|---|---|
| `/blog/pre-departure-course-certificate-malta` (work topic) | 22 | 3,673 | 9.7 |
| `/is-malta-good-for-international-students` | 42 | 3,075 | 7.5 |
| `/english-language-courses-in-malta` | 2 | 1,451 | 18.1 |
| `/malta-study-guide/healthcare-for-students-in-malta` | 1 | 914 | 8.5 |
| `/malta-study-guide/working-while-studying-in-malta` | 3 | 754 | 6.1 |
| `/malta-study-guide/student-accommodation-in-malta` | 5 | 662 | 13.9 |
| `/malta-student-visa-complete-guide` | 3 | 347 | 12.5 |
| `/study-in-malta-complete-guide` | 0 | 296 | 11.0 |

## Searches closest to page 1

| Search | Impressions | Position | Page |
|---|---|---|---|
| is malta good for international students | 173 | 7.3 | `/is-malta-good-for-international-students` |
| malta health insurance for international students | 75 | 8.4 | healthcare guide |
| studying in malta as an international student | 47 | 6.3 | `/is-malta-good-for-international-students` |
| malta working hours for international students | 43 | 5.7 | work guide |
| course english malta | 145 | 13.8 | `/english-language-courses-in-malta` |
| health and social care courses in malta | 30 | 12.1 | `/health-social-care-programs` |
| business bachelor in malta | 51 | 15.7 | `/business-administration-programs` |
| student accommodation malta | 218 | 16.4 | accommodation guide |

## Countries and devices, study pages, 90 days

| Country | Impressions | Clicks | Position |
|---|---|---|---|
| Malta | 1,753 | 2 | 16.3 |
| United Kingdom | 548 | 0 | 16.0 |
| United States | 418 | 0 | 19.2 |
| France | 339 | 1 | 17.6 |
| India | 224 | 2 | 31.1 |
| Nepal | 210 | 1 | 9.0 |
| Germany | 132 | 0 | 18.3 |
| Bangladesh | 117 | 1 | 11.6 |

Mobile: 1,856 impressions at 11.5. Desktop: 2,857 at 18.7. Search Console returns fewer rows when data is split this way, so these do not add up to the page totals.

## Index status

- The landing page, complete guide, India, Morocco, King, MBA and visa guide pages are indexed.
- Five of the nine duplicate pairs checked show "Duplicate, Google chose different canonical than user".
- `/pre-departure-course-certificate-malta/` (new address) is "Discovered, currently not indexed"; Google still uses the `/blog/` address.
- 35 URLs were inspected, not every study URL. The site-wide index total is only available in the Search Console website.

## KPIs to track

| KPI | Baseline | 30-day target | 90-day target | Long term |
|---|---|---|---|---|
| Landing page impressions for "study in malta" (28 days) | 0 | More than 0 | Steady weekly impressions | Top 3 |
| Page Google shows most for "study in malta" | Others | Landing page appears | Landing page is the main one | Landing page only |
| Internal links to landing from study articles | 11 of 51 | All approved pages | All | All |
| Duplicate pairs with one agreed canonical | 0 of 14 | 14 | Confirmed by Google | Kept |
| `/english-language-courses-in-malta` position | 18.1 | Updated | Under 12 | Top 5 |
| Study page clicks (28 days) | 32 | Track | 60 | Set after 90 days |
| Mobile largest element (same lab test) | 37.7 s | Under 5 s | Under 2.5 s | Under 2.5 s |
| Pages with unverified visa or work claims | Most of the cluster | 0 on landing, visa and work pages | 0 | 0 |
| Qualified applications from the landing page | **Not available** | Measurement agreed | Baseline set | Growth |

Targets are goals, not forecasts. Google decides rankings and timing.

## Data not available

| Data | Why | What is needed |
|---|---|---|
| Search volumes | No keyword tool | Google Keyword Planner or similar |
| Live Google positions by country | The search tool is US-only | Rank tracker for India, Morocco, Nepal, Bangladesh, Malta |
| Applications and leads per page | Platform and Supabase not accessed (rule) | Numbers from the platform, or an "Apply click" report in Analytics |
| Search Console for `outreachstudy.eu` and its subdomain | Not part of the property used | Owner access |
| Analytics visits, backlinks, Bing data | Not checked: no access was set up for this audit | GA4 access, a backlink tool, Bing Webmaster Tools |
| MFHEA licences | Website blocked automated access | Manual check at mfhea.mt |
| AI answers (ChatGPT, Gemini, Perplexity, Copilot) | Not tested | Monthly manual check of 10 questions |
