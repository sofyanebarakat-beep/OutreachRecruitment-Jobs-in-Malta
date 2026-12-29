# 12. Content gap analysis: /study-in-malta

**Date:** 23 December 2026. Research only: `study-in-malta.html` was read, not changed.
**File:** `study-in-malta.html` (served at `/study-in-malta`; there is no `study-in-malta/index.html`). Canonical: `https://outreachrecruitment.net/study-in-malta`. `/study-in-malta/` with a slash returns 404 and is then forwarded to the homepage. Nothing links to it today.

**Labels:** KEEP / IMPROVE / EXPAND / REMOVE / ADD.

## Task 1: section-by-section inventory

| # | Section (live) | What it contains | Label | Reason |
|---|---|---|---|---|
| 0 | **Hero**. Eyebrow "Studying in Malta, Made Simple"; H1 "Study in Malta"; line "We help international students to study in Malta"; image `students-classroom-flags-1600.webp` (LCP element); buttons "Apply now" → platform, "Programs" → `#or-choose-programme` | 39 words | **IMPROVE** | The H1 is right. The intro line says who we are but not what the page answers. Add one plain sentence covering courses, costs, visa and work. Keep the design and the image. Rename "Programs" to "Explore courses". |
| 1 | **Intro**. H2 "Outreach Recruitment Agency Malta helps international students find the right programme…"; image `graduation-malta.webp` (534 KB); "Apply now" | 29 words | **IMPROVE** | The H2 is a sentence, not a topic. Turn it into "Key facts about studying in Malta" with 5–6 sourced facts (pillar section 2), reusing the same layout. Compress the image. |
| 2 | **Feature cards**. H2 "Everything is designed to be easy — start to finish": Fast Application ("confirmation within 48 hours"), Visa Guidance, Work While Studying ("up to 20 hours"), Track Your Journey ("our app"); 4 images | 93 words | **IMPROVE** | Good component, reuse it for "How Outreach helps". The 48-hour and 20-hour claims need confirming (facts F3, B5). "Our app" should say "online dashboard". |
| 3 | **Long guide**. H2 "How to choose the right study programme in Malta" with 7 H3s: MQF levels, MQF/OTHM/FHEQ, fields, comparing schools, English first, budgeting, how to apply | 1,071 words | **KEEP + EXPAND** | This is the strongest content: unique qualification explanation, partner schools, real "from" prices, budget, steps. Keep it as the core of pillar sections 4, 5, 7 and 12. Expand: an MFHEA licence check, a total budget line, and links to the cost and visa guides. Fix the Master's "per year vs full programme" mismatch. |
| 4 | **Benefits**. H2 "Study programmes that open doors for you": Affordable Tuition, EU Recognition, Mediterranean Lifestyle, Career Support; "Apply now", "Register Webinar" | 95 words | **IMPROVE** | Becomes "Why study in Malta?" (pillar section 3). Replace "EU-recognised" with "MQF-accredited, referenced to the EQF". "Career Support… job placements" sounds like a promise (fact F4): owner to confirm or soften. |
| 5 | **Guides teaser**. H2 "Study in Malta Guides for International Students": 2 article cards (why Malta; how to apply), "All articles", links to `/malta-study-guide` and `/study-in-malta-complete-guide` | 100 words | **KEEP + IMPROVE** | Useful hub links. Add the topic guides (visa, cost, accommodation, work, health insurance), each with a descriptive anchor. Point "All articles" to `/malta-study-guide` instead of `/blog/` (jobs and study mixed). |
| – | **Job-alert form** ("Get job alerts that match you") | Shared footer component, mounted by `<div class="footer-newsletter" data-footer-job-alert>` and `assets/footer-job-alerts.js`; present on 736 pages | **REMOVE on this page only** (replace locally) | Wrong intent for students. Replacing the mount `div` in this one file does not affect the other 735 pages or the script. Proposed replacement: a static "Free study consultation" block with links (see doc 13). **Not changed today.** |
| – | **Navigation** (shared) | Study links point to the platform (owner decision). Template links "Clients A/B/C (CMS)", "Clients Single (CMS)", "Learn more → 108.supply", plus a 941 KB 4K background video in the menu promo | **Out of scope** (sitewide, 738 pages) | Report only: a separate sitewide task. |
| – | **Footer** (shared) | "Style Guide", "© 108™", "Webflow" links; "Study in Malta" appears twice (platform and `/study-in-malta`) | **Out of scope** (sitewide) | Report only |
| – | **FAQ** | 11 questions **in JSON-LD only, none visible** | **ADD (visible)** | Google requires FAQ markup to match visible content. See Task 3. |
| – | **Structured data** | LocalBusiness named "Study in Malta" (address, email, 4 Offers), FAQPage (11), VideoObject (`/assets/videos/study-in-malta.mp4`, **not shown on the page**), BreadcrumbList; `dateModified` 2026-07-09 | **IMPROVE** | Wrong entity type and name; a video in the schema that isn't on the page; an Offer says "MTA accredited" (wrong body: ELT Council) and "EU-recognised"; stale date. See doc 13. |
| – | **Trust signals** | Address only in the schema; no visible review date, reviewer, MFHEA link or Identità link; no testimonials (removed, not real) | **ADD** | See Task 8 in doc 13. |
| – | **Course catalogue** | None on the page. "Programs" links to `#or-choose-programme` (an anchor with no programme list); catalogue lives on the platform | **KEEP as is** | Owner decision: no course list on this page. Link to the platform and the `*-programs` pages. |

### Media inventory

| File | Where | Size / note | Label |
|---|---|---|---|
| `students-classroom-flags-1600.webp` (800 w variant used on mobile) | Hero | LCP element | KEEP |
| `graduation-malta.webp` | Intro | 534 KB | IMPROVE (compress) |
| `applystudyinmalta.webp`, `visastudy.webp` (286 KB), `parttimejobs.webp`, `studyinmaltaa.webp` | Feature cards | – | KEEP, compress `visastudy.webp` |
| `joseph-buhagiar-…-unsplash.webp`, `students-classroom-flags.webp` | Guides teaser | – | KEEP |
| `/assets/videos/study-in-malta.mp4` (3.9 MB, 1:30) | Schema only | Not visible | Either embed it visibly (owner choice) or remove the VideoObject |
| Webflow 4K background video | Shared menu promo | 941 KB | Out of scope (sitewide) |

### CTA inventory

"Apply now" ×4, "Apply Now" ×1, "Start your application" → platform; "Programs" → anchor; "Register Webinar", "free webinar", "free Study in Malta webinar" → `/webinar-study-in-malta.html`; "Study consultation" (menu) → `/contact-us`; "contact us directly for a free consultation" (text). No WhatsApp.

### Internal links (body)

**Pointing to:**
- the platform (×6)
- `/hospitality-jobs-in-malta/`
- European Commission
- `/webinar-study-in-malta.html` (×3)
- `/malta-study-guide/` and `/malta-study-guide`
- `/study-in-malta-complete-guide`
- 2 articles
- `/blog/`

**Missing:** visa guide, cost guide, accommodation, working-while-studying, health insurance, English courses, the `*-programs` pages, country pages.

## Task 3: FAQ check (11 questions from JSON-LD)

None of the 11 appears as visible text today. Proposed treatment for all of them: **show them in a visible FAQ section and keep the FAQPage JSON-LD identical to the visible text.** Rich results are not promised: Google currently limits FAQ rich results to a small set of authoritative sites.

| # | Question | Accuracy today | Problem | Improved answer (in doc 14) | Source |
|---|---|---|---|---|---|
| 1 | How much does it cost to study in Malta? | Partly | Presents partner prices as Malta-wide fees; Master's "per year" conflicts with the body ("full programme") | Split: Malta averages (European Commission) + Outreach partner "from" prices (owner to confirm basis) + living costs | EC profile; partner lists (E2, E4, E1) |
| 2 | Do I need a visa to study in Malta? | Mostly | "residence permit before their first authorisation to stay expires" is fine; omits the visa-exempt rule and health insurance and funds | Type D, then a permit in Malta; visa-exempt within 3 months (and both Identità wordings); funds, insurance | A1–A7 |
| 3 | Can I work while studying in Malta? | **Conflict** | States 20 hours; Identità forms say 15 | Neutral wording plus the Jobsplus licence and course-type timing | B1–B5 |
| 4 | Are Malta degrees recognised in Europe? | Mostly | "all accredited degree programmes are MQF certified" (fine); keep the last sentence on country recognition | Licence + MQF/EQF + check the register + recognition decided per country | D1–D3 |
| 5 | What language are courses taught in? | **Inaccurate** | "All university programmes" and "only two EU member states" | "Most higher-education programmes are taught in English"; English schools are ELT Council-licensed | D5, D6, D4 |
| 6 | How do I apply through Outreach Recruitment? | OK | Shows an email address. Keep it only if the owner wants email shown; the platform is the main route | Platform + free consultation + what happens next | F5 |
| 7 | What programmes are available? | Owner | Lists partner fields (fine); "IELTS preparation" must be offered by a partner | Fields and levels, link to programme pages | F2 |
| 8 | How long does the student visa take? | OK | Good: no invented time | Keep, add "a few weeks" for the permit (Identità) | A10 |
| 9 | Diploma vs Bachelor's vs Master's? | OK | – | Keep (light edit) | MQF |
| 10 | What do OTHM and FHEQ mean? | OK | – | Keep | D7 |
| 11 | How do I choose between schools? | OK | Add "check the MFHEA register" | Small addition | D2 |

**Suggested new questions** (only if space allows; each answer is short and sourced):
- "Can I stay in Malta after I graduate?" (C1)
- "How do I check that a college is licensed?" (D2)
- "How much money do I need to show for the residence permit?" (A5, no euro figure)

## Task 5: overlap and cannibalisation strategy

Search Console 90 days (22 Sep – 20 Dec 2026) shows Google spreading "study in malta" across several pages. `/study-in-malta` itself had **13 impressions in 90 days**, mostly for brand searches.

### Main study pages

| URL | 90-day impressions / top query | Distinct intent | Proposed title | Proposed H1 | Anchor text other pages should use |
|---|---|---|---|---|---|
| `/study-in-malta` | 13 / brand | **Pillar:** overview + choose + apply through Outreach. Primary: "study in malta" | Study in Malta: Courses, Costs, Visa and How to Apply \| Outreach Recruitment | Study in Malta | "Study in Malta", "studying in Malta" |
| `/study-in-malta-complete-guide` (title "Guide to Study in Malta 2026: Complete Guide…") | 96 / "study in malta 2026" | **Long reference guide** for readers who want everything in one article (universities, visas, student life) | The Complete Study in Malta Guide for International Students (2027 edition only once updated) | The complete guide to studying in Malta | "complete guide to studying in Malta" |
| `/malta-study-guide` (H1 **"Study in Malta"**, title "Malta Study Guide \| Study in Malta…") | 4 | **Hub/index** of topic guides | Malta Study Guide: Visa, Costs, Housing and Work Guides \| Outreach | Malta Study Guide: practical guides for international students | "Malta Study Guide", "all our student guides" |
| `/study-in-malta-for-international-students` (title is a **copy** of "Why Malta is Becoming Europe's Top Destination…"; H1 "…The Complete 2026 Guide") | 9 | **Entry requirements** for EU vs non-EU students (incl. English level, "without IELTS") | Requirements to Study in Malta for International Students (EU and non-EU) | Requirements to study in Malta for international students | "entry requirements", "requirements for international students" |
| `/is-malta-good-for-international-students` | 942 / "is malta good for international students" (pos 7–10) | **Evaluation:** is Malta a good choice? | keep | keep | "is Malta good for international students?" |
| `/why-malta-is-becoming-europes-top-destination-for-international-students` | 1 | **Trend/news angle** (why numbers are growing) | keep | keep | "why more students choose Malta" |
| `/is-malta-a-good-country-for-international-students` (blog) and `/is-malta-good-to-study` (+ `/malta-study-guide/` copy) | 10 / 34 | Same evaluation intent as the page above | **Investigate:** differentiate, e.g. "9 reasons" listicle vs honest review, or link both to the stronger page. No redirect or deletion without approval. | – | link to `/is-malta-good-for-international-students` |

### Topic pages: one primary page per intent

| Intent | Primary page (proposed) | Others: their own job |
|---|---|---|
| Student visa (main) | `/malta-student-visa-complete-guide` | `/malta-study-guide/malta-student-visa-requirements` = document checklist (Google prefers it: 88 impressions); `/malta-student-visa-process` and `/how-the-malta-student-visa-process-works` = steps and timeline (**same intent: differentiate or merge later**); `/malta-student-visa-latin-american-students` = country |
| Costs | `/malta-study-guide/cost-of-living-in-malta-as-a-student` (32 vs 3) | Add tuition ranges here (E2, E4) |
| Accommodation | `/malta-study-guide/student-accommodation-in-malta` (421) | `/student-accommodation-options-in-malta` (110) = types and prices |
| Work | `/malta-study-guide/working-while-studying-in-malta` (107) | `/working-while-studying-in-malta-whats-allowed` = rules by course type |
| Health insurance | `/malta-study-guide/healthcare-for-students-in-malta` (173, pos 9.8) | – |
| Applying | `/how-to-apply-to-study-in-malta-a-step-by-step-guide` | `/how-eu-non-eu-students-apply-study-malta` = EU vs non-EU; `/study-in-malta-platform-step-by-step-guidance` = how the platform works |
| Choosing a course | `/students-guide-choosing-course-malta` ("courses in malta for international students") | Programme pages per field |
| English courses | `/english-language-courses-in-malta` (1,289) | `/english-language-programs` = prices |
| Country | `/study-in-malta-from-india` (main), `/study-in-malta-for-indian-students` (costs and documents), Morocco, Ghana, Philippines, Latin America | Each links up to `/study-in-malta` |

### Canonical corrections: genuinely required

Fourteen pages exist twice, once at `/<slug>` (root file) and once at `/malta-study-guide/<slug>`. Each copy is canonical to itself, and the copies are 82–100% identical (text comparison, 23 Dec). These are duplicates of the same article, not distinct articles, so one canonical per pair is justified. Proposal: canonical to the copy Google already prefers (more impressions). **No deletion or redirect.**

| Article | Keep as canonical | Other copy → canonical to it | Similarity |
|---|---|---|---|
| cost-of-living-in-malta-as-a-student | `/malta-study-guide/…` (32) | root (3) | 0.86 |
| healthcare-for-students-in-malta | `/malta-study-guide/…` (173) | root (0) | 0.91 |
| is-malta-good-to-study | `/malta-study-guide/…` (34) | root (0) | 0.94 |
| malta-student-visa-requirements | `/malta-study-guide/…` (88) | root (0) | 0.86 |
| student-accommodation-in-malta | `/malta-study-guide/…` (421) | root (51) | 0.87 |
| working-while-studying-in-malta | `/malta-study-guide/…` (107) | root (9) | 0.84 |
| malta-student-visa-complete-guide | root (44) | guide copy (0) | 1.00 |
| business-administration-programs | root (269) | guide copy (0) | 0.83 |
| english-language-programs | root (76) | guide copy (0) | 0.90 |
| information-technology-programs | root (45) | guide copy (0) | 0.85 |
| health-social-care-programs | root (41) | guide copy (0) | 0.82 |
| tourism-hospitality-programs | root (29) | guide copy (0) | 0.83 |
| accountancy-finance-programs | root (27) | guide copy (0) | 0.83 |
| english-language-courses-in-malta | root (1,289) | guide copy: **already canonical to root** | 0.93 |

Before implementing, check which automation writes these files, so a daily script does not undo the change (sitewide edits on this site run through scripts in `tools/`). **Never canonicalise any of them to `/study-in-malta`.**

## Gaps vs competitors (from 03/11), mapped to existing pages

| Gap | Landing page action | Detail lives in |
|---|---|---|
| Key facts box | ADD (section 2) | – |
| Licensed institutions / MFHEA check | ADD a short H3 | complete guide |
| Admission requirements | ADD a short list | `/study-in-malta-for-international-students` |
| Visa in two steps | ADD a short section | `/malta-student-visa-complete-guide` |
| Total first-year budget | EXPAND the budgeting H3 | cost guide |
| Work rules by course type | ADD a short section | working guide |
| Post-study 9 months | ADD a short section | complete guide |
| Avoiding unlicensed colleges and fake agents | FAQ answer | complete guide (new section later) |
| Visible FAQ | ADD | – |
| Review date and reviewer | ADD | – |
| Get Qualified tax credit | **Not yet** (unverified) | cost guide, once confirmed |
| Scholarships | Keep the current mention ("ask us for current terms") | – |
