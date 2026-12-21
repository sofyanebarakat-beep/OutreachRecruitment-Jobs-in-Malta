# 02. Keyword-to-URL map and cannibalisation

**Date:** 21 December 2026. Positions and impressions are from Google Search Console, 20 September to 18 December 2026, all countries. Search volumes are not given because no volume tool was available.

**Rule:** one main page per topic. No URL is deleted or changed. "Study in Malta" belongs to `/study-in-malta`.

## Who appears for "study in malta" today

| URL | Average position | Impressions |
|---|---|---|
| `/malta-study-guide` | 6.3 | 3 |
| `/study-in-malta-complete-guide` | 16.5 | 6 |
| `/` | 34 | 1 |
| `/is-malta-good-for-international-students` | 65.2 | 4 |
| `/study-in-malta-from-india` | 79.2 | 15 |
| **`/study-in-malta`** | **none** | **0** |

These counts are very small, so the positions are only an indication. The pattern is clear: Google tries five other pages and never the intended one.

## Map

| Existing URL | Primary keyword | Secondary keywords | Intent | Current SEO issue | Recommended action | Internal linking opportunity |
|---|---|---|---|---|---|---|
| `/study-in-malta` | study in malta | study in malta for international students, courses in malta, study programmes in malta | Commercial: compare and apply | No impressions for its keyword; few links; no course list | Make it the main page | Receives a link from the menu, homepage and every study page |
| `/study-in-malta-complete-guide` | how studying in malta works | study in malta 2026, malta education system, scholarships | Informational | Competes for the main keyword (16.5); two URL versions, Google ignores the chosen one | Retitle as a planning guide; fix canonical | "Study in Malta" near the top → landing |
| `/study-in-malta-for-international-students` | requirements for international students in malta | study in malta requirements, EU vs non-EU students | Informational | Same browser title as `/why-malta-is-becoming…`; repeats the complete guide | Refocus on entry requirements; new title | → landing, visa guide |
| `/malta-study-guide` | malta study guide | student guides malta | Navigation hub | Two different versions (`.html` and folder) with the same canonical | Keep as the index of guides | → landing first, then guides |
| `/is-malta-good-for-international-students` | is malta good for international students | life in malta for international students, benefits of studying in malta | Informational | **Best performer** (7.5; 42 clicks), but not in the sitemap and no link to the landing page | Improve and protect; do not change its topic | → landing (highest-value link available) |
| `/is-malta-a-good-country-for-international-students/` | same question | – | Informational | Overlaps with the page above | Refocus on EU/non-EU comparison, or canonical to the page above after approval | → page above |
| `/malta-study-guide/is-malta-good-to-study` and `/is-malta-good-to-study` | reasons to study in malta | why study in malta | Informational | Duplicate pair; third page on one question | One canonical; refocus on reasons | → page above |
| `/why-malta-is-becoming-europes-top-destination…/` | why study in malta | – | Informational | Shared title | Unique title | → landing |
| `/malta-student-visa-complete-guide` | malta student visa | malta study visa, type D visa malta | Informational, high stakes | Position 55.8 for "malta student visa"; no official sources; conflicting facts | Make it the one visa page; correct and cite | ← every visa mention on the site |
| `/malta-study-guide/malta-student-visa-requirements` | malta student visa requirements | documents for malta student visa | Informational | Competes with the guide (43.8); says 30 days | Limit to the document checklist | → visa guide |
| `/malta-student-visa-process`, `/how-the-malta-student-visa-process-works` | malta student visa processing time / steps | – | Informational | Two pages on one topic; leaked notes on the second | Focus one on timing, one on steps | → visa guide |
| `/malta-student-visa-latin-american-students/` | malta student visa latin america | – | Informational | Questionable fee and timing | Correct | → visa guide, Latin America page |
| `/english-language-courses-in-malta` | english courses in malta | study english in malta, english school malta | Commercial | 1,451 impressions at 18.1; 500 words; duplicate pair | **Best growth opportunity.** Expand; canonical to this version, which Google already prefers | → landing, English programmes |
| `/english-language-programs` | english school malta prices | english course prices malta | Commercial | Duplicate pair | Keep for prices | ↔ page above |
| `/business-administration-programs`, `/health-social-care-programs`, `/information-technology-programs`, `/accountancy-finance-programs`, `/tourism-hospitality-programs` | [subject] courses in malta | bachelor business malta (15.7), health and social care courses in malta (12.1) | Commercial | Duplicate pairs; 400–500 words; not in sitemap | One canonical each; add requirements and intakes | ↔ landing course summary |
| `/part-time-mba-malta/`, `/mba-in-malta-programmes…/` | part time mba malta; mba in malta for eu students | – | Commercial | Different enough | Keep | → landing, King story |
| `/malta-study-guide/cost-of-living-in-malta-as-a-student` and root version | cost of living in malta as a student | cost of studying in malta | Informational | Duplicate pair; 459 words; budget below the EU figure | One canonical; add tuition to cover "cost of studying in malta" | ← landing costs section |
| `/malta-study-guide/working-while-studying-in-malta`, `/working-while-studying-in-malta`, `/working-while-studying-in-malta-whats-allowed` | work while studying in malta | malta working hours for international students (5.7), study and work in malta | Informational, high stakes | Three URLs, two identical; official rules incomplete; leaked notes on the third | One main page plus one on permits | ← landing work section |
| `/malta-study-guide/student-accommodation-in-malta`, root version, `/student-accommodation-options-in-malta` | student accommodation malta | student housing malta, student rooms malta | Informational | Three URLs split 218 impressions at 16–23 | One main page; third refocused on types | → landing |
| `/malta-study-guide/healthcare-for-students-in-malta` | health insurance for international students malta | – | Informational | Good: 914 impressions at 8.5. Unlinked root duplicate | Keep this version as canonical | → visa guide |
| `/how-to-apply-to-study-in-malta-a-step-by-step-guide/`, `/how-eu-non-eu-students-apply-study-malta` | how to apply to study in malta | study in malta requirements | Informational | Partial overlap | First = steps, second = EU vs non-EU | → landing |
| `/study-in-malta-from-india` | study in malta from india | – | Country, commercial | Position 32.9 overall | Main India page | → landing |
| `/study-in-malta-for-indian-students/` | malta student costs for indian students | – | Country, informational | Same audience as above; says funds of €3,000–€4,000 | Refocus on costs and documents; correct | → main India page |
| `/study-in-malta-from-morocco` | study in malta from morocco | – | Country | Best country page (8.5; 9 clicks) | Keep, correct facts | → landing |
| `/study-in-malta-from-ghana/`, `/study-in-malta-from-philippines/`, `/study-english-in-malta-from-latin-america/`, `/english-courses-malta-colombians/` | study in malta from [country] | – | Country | Little data yet; last two overlap | Keep; correct facts; Colombia page links to Latin America page | → landing |
| `/study-in-malta-king-mba-story/` | mba in malta at 50 / student story | mature student malta | Trust | Links to the complete guide instead of the landing page | Add a landing link | → landing, MBA pages |
| `/webinar-study-in-malta` | study in malta webinar | – | Conversion | 79 words; no date | Keep; add agenda and dates | ↔ landing |
| `/pre-departure-course-certificate-malta/` (and the old `/blog/` URL) | pre departure course malta | – | Work, not study | Top page by impressions (3,719). Google still indexes the `/blog/` URL. | Keep for job seekers | Low priority for study |
| *(no page)* | universities in malta | mfhea licensed institutions | Informational | Not covered; 0 impressions | Add a section to the complete guide first. A new page only if approved later. | → landing |

## Cannibalisation, ranked

1. **Between the company's own sites** (C2). Needs an owner decision.
2. **14 identical pairs** in the root and `/malta-study-guide/`. Suggested rule: use the version Google already chose. That is the root version for cost of living, accommodation, English courses, working while studying and the visa guide, and the `/malta-study-guide/` version for visa requirements and healthcare. For the other seven pairs, only two were checked (`/business-administration-programs` and `/english-language-programs`: root version indexed), so check the rest before choosing.
   Some `/malta-study-guide/` versions still collect most of the impressions, so change a few pairs first and watch them for two weeks.
3. **Three broad guides** against the landing page (H5).
4. **Is Malta good?** (four pages), **work** (three URLs), **accommodation** (three URLs), **visa** (five topics).

## Internal links by source

| Source | Today | Recommended |
|---|---|---|
| Menu and mobile menu | "Study in Malta" → platform | → `/study-in-malta`. "Programs" stays on the platform. |
| Homepage body | "Study in Malta" and "Study & Settle in Malta" → platform | First → landing; second can stay |
| Footer | Two "Study in Malta" links → platform | One → landing |
| Articles | 11 link to the landing page. All use the dead `#programs-table` link ("Browse available programs"); only 4 also have a normal text link | Natural "study in Malta" links; working anchor |
| Country pages | India and Morocco: no link. Others: yes | Add |
| Course pages | No link | Add |
| Visa guides | One of five links | Add |
| Webinar | No link | Add |
| Landing page itself | Links to 2 articles, the study guide, the complete guide and one jobs page | Add visa, cost, work, accommodation and English course guides; country pages |

Keep every existing consultation, application and webinar link.
