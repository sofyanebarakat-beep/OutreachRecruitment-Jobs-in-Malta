# 20. Google Search Console performance report: Study in Malta

**Data source:**
- Search Console API, property `https://outreachrecruitment.net/`, web search, final data.
- Pulled 29 Dec 2026. The latest final day is **27 Dec 2026**.
- URL Inspection API and the sitemaps API, 29 Dec 2026.
- GA4 Data API for the existing tag G-FK09PDN6TK.

Nothing on the site was changed for this report.

**Definitions** (the same in the tracker, `track_study_kpis.py`):
- **Study page:** URL contains study, student, english-language, universit, mba, course, -programs, webinar, scholarship, ielts, college, is-malta-good…, and does not contain "job" or "pre-departure".
- **Jobs page:** job, vacancy, recruitment, driver, careers or salary URLs, plus the pre-departure course article.
- **Other:** homepage, contact, employers, news posts and similar.
- **Study search:** the query contains study, student, university, course, english school/course, IELTS, MBA, degree, scholarship, tuition and similar, and does not contain "job", "vacancy" or "outreach".
- Google hides rare searches, so query totals are lower than page totals.

## 1. Sitemap validation

| Check | Result |
|---|---|
| Live `sitemaps/sitemap-pages.xml` | 200, valid XML, 52 URLs, all 15 new study URLs present |
| `sitemap_index.xml` | Submitted 28 Dec 07:55 UTC and downloaded by Google 07:55. 0 errors, 0 warnings, 307 web URLs counted |
| `sitemap-pages.xml` | Last downloaded by Google 28 Dec 20:26. 52 URLs, 0 errors |
| Excluded duplicates | None of the 15 `/malta-study-guide/*` copies, `/is-malta-good-to-study`, `/student-accommodation-in-malta` or `/malta-student-visa-requirements` are in any sitemap |

### URL Inspection of the 15 new URLs

| Status | URLs |
|---|---|
| **Indexed, Google canonical = ours (13)** | english-language-courses-in-malta, english-language-programs, is-malta-good-for-international-students, study-in-malta-for-international-students, malta-student-visa-complete-guide, working-while-studying-in-malta, cost-of-living-in-malta-as-a-student, malta-study-guide, and the 5 programme pages |
| **Not yet known to Google (1)** | `/healthcare-for-students-in-malta`: new to Google, expected to be crawled from the sitemap |
| **Canonical conflict (1)** | `/study-in-malta-complete-guide/`: "Duplicate without user-selected canonical". **Google picked `/study-in-malta-complete-guide` (no slash)** |

**About the canonical conflict:**
- Both URLs serve the identical file and both declare the slash version as canonical.
- Google sides with the internal links: 28 links point to the no-slash URL and 10 to the slash URL.
- **Recommended fix (needs approval):** point the 10 slash links at the no-slash URL, and change the guide's canonical and sitemap entry to the no-slash URL. That matches Google's choice and the other flat study pages.
- Not done now, because the rules say no deploy.

### Duplicate pages (excluded from sitemaps): what Google is doing

| URL | Google's status | Google's canonical |
|---|---|---|
| `/malta-study-guide/english-language-courses-in-malta` | Duplicate | root page ✔ |
| `/malta-study-guide/student-accommodation-in-malta` | Duplicate | `/student-accommodation-in-malta` |
| `/malta-study-guide/cost-of-living-in-malta-as-a-student` | Duplicate | root page ✔ |
| `/malta-study-guide/working-while-studying-in-malta` | **Indexed** (root page also indexed) | itself: two indexed copies compete |
| `/malta-study-guide/healthcare-for-students-in-malta` | **Indexed** (root not yet known) | itself |
| `/malta-study-guide/malta-student-visa-requirements` | **Indexed** | itself (root `/malta-student-visa-requirements` unknown to Google) |
| `/malta-study-guide/is-malta-good-to-study` | **Indexed** | itself (root `/is-malta-good-to-study` unknown to Google) |
| `/malta-study-guide/malta-student-visa-complete-guide`, `/malta-study-guide/business-administration-programs` | **Indexed** | itself: duplicates of indexed root pages |
| `/student-accommodation-in-malta` | Indexed | itself (`/student-accommodation-options-in-malta` is the sitemap copy) |

**Implication for the canonical decision (pending):**
- For the visa-requirements and is-malta-good-to-study pairs, Google only knows the `/malta-study-guide/` copy, so keeping that copy is the lower-risk choice.
- For English, cost and accommodation, Google has already chosen the root page.

## 2. Performance

### Whole site, separated by section

| Window | Site clicks / impr / CTR / pos | Study pages | Jobs pages | Other pages |
|---|---|---|---|---|
| **7 days** (21–27 Dec) | 328 / 6,512 / 5.0% / 9.8 | 3 / 665 / 0.45% / 10.8 | 218 / 4,808 / 4.5% / 8.7 | 113 / 2,230 |
| previous 7 days | 349 / 6,674 / 5.2% / 9.7 | 10 / 729 / 1.37% / 10.9 | 204 / 4,237 | – |
| **28 days** (30 Nov – 27 Dec) | 1,499 / 28,402 / 5.3% / 10.8 | 24 / 3,391 / 0.71% / 11.6 | 880 / 18,654 / 4.7% / 10.1 | 635 / 11,817 |
| previous 28 days | 1,554 / 24,293 / 6.4% / 10.5 | 27 / 3,312 / 0.82% / 11.8 | 635 / 15,168 | – |
| **90 days** (29 Sep – 27 Dec) | 4,682 / 79,773 / 5.9% / 10.4 | 78 / 10,422 / 0.75% / 11.7 | 2,105 / 51,675 / 4.1% / 9.8 | 2,617 / 36,577 |
| previous 90 days | 4,438 / 84,749 / 5.2% / 14.1 | 78 / 9,962 / 0.78% / 12.4 | 1,279 / 47,701 | – |

**Searches by type, 90 days:**

| Search type | Clicks | Impressions | Average position |
|---|---|---|---|
| Study searches | 9 | 3,793 | 17.4 |
| Brand searches ("outreach…") | 1,715 | 4,514 | 4.8 |
| Jobs and other searches | 524 | 27,911 | 14.7 |

**Main points:**
- Study pages are **1.7% of site clicks** but **13% of impressions**.
  - Google shows them, mostly on page 2 (average position 11–12).
  - Their CTR (0.7%) is about 6 times lower than the jobs pages' (4.1–4.7%).
- Study impressions are flat (10.0k → 10.4k over 90 days), while jobs pages grew by 65% in clicks.
- **The landing page `/study-in-malta` has 39 impressions and 2 clicks in 90 days.**
  - Its only queries are brand searches ("outreach recruitment malta", "outreach malta") and "ithentha".
  - It has **0 impressions for "study in malta"**.

### Top study pages

| Page | 90d clicks / impr / pos | 28d clicks / impr / pos | 7d impr / pos |
|---|---|---|---|
| `/is-malta-good-for-international-students` | 38 / 2,990 / 7.7 | 11 / 855 / 9.3 | 158 / 9.0 |
| `/english-language-courses-in-malta` | 2 / 1,407 / 17.9 | 1 / 331 / 15.9 | 24 / 15.0 |
| `/malta-study-guide/healthcare-for-students-in-malta` (duplicate copy) | 1 / 848 / 8.7 | 0 / 225 / 9.2 | 55 / 10.7 |
| `/malta-study-guide/working-while-studying-in-malta` (duplicate copy) | 3 / 682 / 6.3 | – | – |
| `/malta-study-guide/student-accommodation-in-malta` (duplicate copy) | 4 / 572 / 14.2 | 1 / 97 / 14.4 | – |
| `/malta-student-visa-complete-guide` | 3 / 385 / 12.2 | 2 / 259 / 12.4 | 53 / 10.9 |
| `/business-administration-programs` | 0 / 287 / 19.3 | – | – |
| `/study-in-malta-complete-guide` | 0 / 266 / 11.4 | – | – |
| `/working-while-studying-in-malta` | 2 / 246 / 7.3 | 2 / 246 / 7.3 | 90 / 7.0 |
| `/english-language-programs` | 2 / 228 / 11.1 | 1 / 60 / 12.1 | – |
| `/health-social-care-programs` | 2 / 210 / 10.7 | 1 / 68 / 9.6 | – |
| `/study-in-malta-from-morocco` | 7 / 172 / 8.8 | – | – |
| `/mba-in-malta-programmes-and-admission-for-european-students/` | 1 / 58 / 16.4 | 1 / 58 / 16.4 | 31 / 19.4 |

### Top study searches

| Search | 90d clicks / impr / pos | 28d impr / pos |
|---|---|---|
| english course malta | 0 / 195 / 17.0 | 77 / 17.9 |
| student accommodation malta | 0 / 189 / 16.5 | 55 / 17.2 |
| is malta good for international students | 1 / 166 / 7.6 | 53 / 7.3 |
| course english malta | 1 / 139 / 13.8 | 37 / 13.4 |
| learn english in malta | 0 / 124 / 27.7 | – |
| how is malta for international students | 0 / 119 / 18.8 | 43 / 28.0 |
| english school malta | 0 / 111 / 27.6 | – |
| malta health insurance for international students | 0 / 74 / 8.4 | – |
| international student life in malta | 0 / 56 / 13.6 | 32 / 15.6 (growing) |
| malta study visa | 0 / 55 / 35.9 | 30 / 27.2 |
| studying in malta as an international student | 2 / 47 / 6.5 | – |
| study in malta | 1 / 29 / 55.2 | 10 / 37.9 |
| mba in malta (last 7 days) | 0 / 20 / 24.1 | 29 (new) |

### Study pages by country (impressions, 90 days)

| Country | Clicks | Impressions | Average position |
|---|---|---|---|
| Malta | 0 | 1,325 | 20.0 |
| UK | 0 | 647 | 16.7 |
| USA | 0 | 450 | 19.7 |
| France | 1 | 319 | 17.7 |
| India | 1 | 212 | 31.9 |
| **Nepal** | 1 | 200 | **9.3** |
| Germany | 0 | 130 | 17.7 |
| Italy | 0 | 86 | 15.0 |
| **Kenya** | 1 | 64 | **7.0** |
| Spain | 0 | 63 | 16.6 |

**Notes on countries:**
- Over the last 28 days, **Nepal** (65 impressions at position 11.2, 1 click) is the only target market with clicks.
- Malta, the UK and the USA see the pages mostly at position 17–21. Many of those searches are probably from residents and English-course seekers.
- Breakdowns by country or device that include the page dimension cover about 40% of impressions, because Google hides part of the data. Use them for proportions, not totals.

### Study pages by device

| Window | Desktop: clicks / impr / pos | Mobile: clicks / impr / pos |
|---|---|---|
| 90 days | 5 / 3,039 / **19.5** | 3 / 1,035 / **12.3** |
| 28 days | 1 / 842 / 20.9 | 1 / 324 / 10.5 |

For the whole site over 90 days, 79% of clicks are on mobile at position 7.0. **Study pages rank 7 places worse on desktop than on mobile.** Desktop study impressions are three times mobile's, but at page-2 positions.

## 3. GA4: what can be measured without new scripts

| Measure (90 days to 27 Dec) | Value | How it is measured |
|---|---|---|
| Sessions by channel, whole site | Direct 21,192, Organic Search 5,944, Organic Social 3,484, Referral 2,385, Paid Social 1,546, AI assistants 996 | GA4 default channel group |
| Organic sessions landing on study pages | 93 (is-malta-good 43, Morocco 8, accommodation copy 6, `/study-in-malta.html` 5, `/study-in-malta` 4) | landing page + channel |
| **Clicks to consultation.outreachstudy.eu** | **157** (from `/` 71, `/jobs/` 32, `/study-in-malta.html` 28, `/study-in-malta` 17, `/employers` 10) | GA4 enhanced-measurement outbound `click` event, `linkDomain` |
| Clicks to apply.outreachstudy.eu | 39 | same |
| Student leads | **Not measurable** from this property | Leads are submitted on consultation.outreachstudy.eu, a separate site. It needs its own GA4 or a lead export from the platform. |

**Notes:**
- `/study-in-malta.html` still receives sessions and 28 consultation clicks, so some visitors arrive on the `.html` URL. URL Inspection shows the canonical `/study-in-malta` is indexed, so this is probably old links or bookmarks, not search.
- Weekly consultation clicks: 26, 24, 12 and 8 in the four weeks to 27 Dec. The fall matches the holiday period; keep watching.

## 4. Data that is not available

| Item | Why |
|---|---|
| Search volumes | No keyword tool is connected. Search Console impressions are the only demand signal, and none are invented |
| Index coverage totals by sitemap | The sitemaps API no longer returns indexed counts. The tracker inspects each study URL instead (38 of 40 indexed on 29 Dec) |
| Student leads and conversions | On the consultation platform, which is outside this GA4 property |
| Rankings beyond Search Console | No rank tracker. Positions are Search Console averages, weighted by impressions |
| Searches before Aug 2025 | Search Console keeps 16 months |
