# 13. Pillar page structure: /study-in-malta

> **ON HOLD (owner decision, 23 Dec 2026):** the existing /study-in-malta landing page must not be changed. The landing-page proposals in this document are paused. The active plan is in 12-NEWS-UPDATES-AUDIT.md, 13-STUDY-CONTENT-STRATEGY.md and 14-30-DAY-EDITORIAL-CALENDAR.md.

**Date:** 23 December 2026. A proposal only: no file, form, style or script has been changed.

**Principles:**
- Keep the current design and Webflow components: hero, image + text block, 4 feature cards, long rich-text guide, 4 benefit cards, article cards, footer.
- Reuse sections rather than add new layouts.
- No course list on the page (owner decision).
- No duplicate landing page.
- Each topic section stays short (2–4 sentences) and links to the guide that covers it in depth.

**Target length:** about 2,000–2,300 words visible (today about 1,480). The long guide (section 3 today) keeps most of its text.

## Proposed structure, mapped to existing components

| # | Section (H2 unless noted) | Reuses | Content | Links to |
|---|---|---|---|---|
| 1 | **Hero**, H1 "Study in Malta" | Hero (section 0) | One-line summary: English-taught courses from diploma to master's, costs, visa and how we help. Buttons: "Book a free consultation" (platform) and "Explore courses" (anchor to section 4) | platform |
| 2 | **Key facts about studying in Malta** | Image + text block (section 1); replace the sentence H2 | 6 facts, each sourced: language, MQF levels, visa type, work rule, living cost, licence check. Visible "Last reviewed" line. | Identità, MFHEA, EC |
| 3 | **Why study in Malta?** | Benefit cards (section 4) | English-taught; MQF referenced to EQF; EU country; living costs; part-time work rules; post-study 9 months. Career card reworded unless the owner confirms placement services. | `/is-malta-good-for-international-students` |
| 4 | **Courses and programmes** | Long guide (section 3): H3s "qualification level", "MQF, OTHM and FHEQ", "matching a programme to your field" | Kept text; anchor `id="or-choose-programme"` moves here so "Explore courses" works | `*-programs` pages, English courses page, platform catalogue |
| 5 | **Universities and licensed institutions** | Long guide: H3 "Comparing the schools" + **new H3 "How to check a licence"** | Public University of Malta, MCAST, private licensed colleges; our partner schools (owner to confirm the list); register links | MFHEA register, complete guide |
| 6 | **Admission requirements** | New short H3 inside the long guide, or merge with "Do you need an English course first?" | Previous qualification by level, English level (B1+ typical, partner rules), passport, transcripts | `/study-in-malta-for-international-students` |
| 7 | **Tuition fees and a first-year budget** | Long guide: H3 "Budgeting…" (expanded) | Partner "from" prices with basis; EC averages; living €900–€1,400/month; one example first-year line, labelled as an example | cost guide |
| 8 | **Malta student visa** | New short section (text only) | Type D before travel → residence permit in Malta; visa-exempt rule (both Identità wordings); funds (60% rule, no figure); insurance €100k; health screening; no fixed processing time | `/malta-student-visa-complete-guide`, Identità |
| 9 | **Accommodation and living costs** | Short paragraph | Living cost range; housing options; Housing Authority registered lease needed for the permit | accommodation guide, cost guide |
| 10 | **Working while studying** | Short paragraph (feature card "Work While Studying" stays) | Jobsplus licence; MQF 5+ from residence permit; other courses after 3 months; hours: conflict wording until confirmed; EU students unrestricted | working guide, Jobsplus |
| 11 | **After you graduate** | Short paragraph | Non-renewable authorisation of no longer than 9 months to look for work or start a business (Identità) | complete guide; `/jobs/` with neutral wording (no job promise) |
| 12 | **How to apply** | Long guide: H3 "How to apply, step by step" | Existing 5 steps + realistic timing advice | `/how-to-apply-…`, platform |
| 13 | **How Outreach Recruitment helps** | Feature cards (section 2) | What we do (choose, apply, visa documents, arrival guidance), what is free, what partners charge, office in Malta | contact, platform |
| 14 | **Frequently asked questions** | New visible FAQ (accordion or plain H3 + paragraph; reuse the site's existing FAQ markup pattern) | 11 existing questions (revised) + up to 3 new | as per answers |
| 15 | **Book a free consultation** | Replaces the job-alert form block on this page only | Short text + buttons: consultation, WhatsApp (if approved), webinar | platform, webinar |
| – | Guides teaser (section 5 today) | Article cards | Keep; place before the FAQ. Point "All articles" to `/malta-study-guide` | hub, complete guide |

**Sections deliberately not forced:**
- No separate "Education system" H2: the MQF explanation in section 4 already covers it.
- No scholarships H2: an FAQ line only, because there is no verified source for partner scholarships.

## Structured data proposal

Replace the current graph with:

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {"@type": "WebPage", "@id": "https://outreachrecruitment.net/study-in-malta#webpage",
     "url": "https://outreachrecruitment.net/study-in-malta", "name": "Study in Malta",
     "inLanguage": "en", "dateModified": "<real date of the content change>",
     "about": {"@id": "https://outreachrecruitment.net/study-in-malta#service"},
     "breadcrumb": {"@id": "https://outreachrecruitment.net/study-in-malta#breadcrumb"},
     "publisher": {"@id": "https://outreachrecruitment.net/#organization"}},
    {"@type": "Service", "@id": "https://outreachrecruitment.net/study-in-malta#service",
     "name": "Study in Malta application support", "serviceType": "Study placement and student visa guidance",
     "areaServed": "Worldwide", "provider": {"@id": "https://outreachrecruitment.net/#organization"}},
    {"@type": "Organization", "@id": "https://outreachrecruitment.net/#organization",
     "name": "Outreach Recruitment", "url": "https://outreachrecruitment.net",
     "logo": "https://outreachrecruitment.net/assets/outreach-recruitment-logo.svg",
     "address": {"@type": "PostalAddress", "streetAddress": "230, Seaspeed, Triq Ninu Cremona",
                 "addressLocality": "Paola", "postalCode": "PLA 1576", "addressCountry": "MT"}},
    {"@type": "BreadcrumbList", "@id": "https://outreachrecruitment.net/study-in-malta#breadcrumb", "itemListElement": ["…unchanged…"]},
    {"@type": "FAQPage", "mainEntity": ["…exactly the visible questions and answers…"]}
  ]
}
```

Notes on the proposal:
- **Remove** the LocalBusiness named "Study in Malta". The page is not a business.
- **Remove** the four `Offer` items. "MTA accredited" is wrong and "EU-recognised" is unsourced. Prices stay in the visible text with their basis.
- **VideoObject:** remove it, unless the owner wants the 1:30 video (`/assets/videos/study-in-malta.mp4`) embedded visibly. Google requires the video to be on the page.
- **Organization name:** match the name used on the homepage schema. Check before implementing that the `@id` does not clash with an existing one on the site.
- **Address:** owner to confirm it is the current public office (fact F9).
- **No** Review, AggregateRating or Person schema unless real.

## Conversion plan (Task 7)

| Element | Recommendation | Condition |
|---|---|---|
| Book a free consultation | Main button in the hero and section 15, linking to `https://consultation.outreachstudy.eu/` with UTM tags (see doc 16) | Only if the consultation is genuinely free (F5) |
| Apply now | Keep as the secondary button; same platform link | – |
| WhatsApp | Add "Chat on WhatsApp" next to the consultation button | The number already published on the platform (+356 9972 8213) **only if the owner confirms** it may be used here (F6). No new number. |
| Eligibility checklist | Static checklist (5 items) in section 6, ending with "Not sure? Book a free consultation" | No form, no data collection |
| Course discovery | "Explore courses" goes to section 4. Links to the 6 programme pages and the platform catalogue. | No course list (owner decision) |
| Webinar | Keep "Register for the free webinar", but the webinar page shows no date and promises "real student stories" | Owner to confirm the webinar runs and the stories are real (F7) |
| Application guidance | "How to apply" steps + link to the step-by-step guide | – |
| **Job-alert form** | It comes from the shared footer block `<div class="footer-newsletter" data-footer-job-alert>` plus `assets/footer-job-alerts.js` (736 pages). On this page only, replace that `div` with a static "Free study consultation" block. The script stays loaded and simply finds no mount point here; other pages are unaffected. | **Not changed today.** Test after the change that the footer layout still looks right. |

## Trust and authority plan (Task 8)

| Signal | Plan | Never |
|---|---|---|
| Malta office | Show the address in section 13 and the footer area of this page, matching Google Business Profile if one exists (owner) | Invent opening hours or a second office |
| Team | "Reviewed by the Outreach Study Team" with a link to `/our-team`, **only if** the team reviews the page (F8) | Invented names, titles or degrees |
| Official sources | Inline links to Identità, MFHEA register, Jobsplus, EC, ELT Council; a small "Sources" list at the end | Secondary blogs as sources for rules |
| Review date | Visible "Last reviewed: <date>" and matching `dateModified` | Changing the date without a real review |
| Partnerships | Name only schools confirmed in writing, each with its MFHEA licence entry | Logos or "official partner" wording without permission |
| Testimonials | None until real students give written consent | Stock photos presented as students, invented quotes or ratings |
| Transparent process | "What is free / what you pay / what we never ask for (no visa 'guarantee' fees)", linked to the existing fraud notice | Guarantees of visa approval or jobs |
| Qualification accuracy | Keep the MQF/OTHM/FHEQ section; add "check the register" | "Recognised in all EU countries" |

## Prioritised implementation checklist (future, after approval)

**Owner decisions first:**
1. Confirm partner list (F1, F2), 48-hour confirmation (F3), career-support wording (F4), "free" (F5), WhatsApp (F6), webinar (F7), reviewer (F8), office address (F9).
2. Confirm partner prices and their basis (E4, E6).
3. Ask Identità or Jobsplus for the work-hour limit (B5), or approve the neutral wording.

**Implementation (separate branch, report before merge):**

1. **High impact, low effort:**
   1. Visible FAQ + matching FAQPage JSON-LD.
   2. Fix the claims listed in doc 15 ("Live page claims that must change").
   3. Replace the schema graph (doc 13); real `dateModified`.
   4. Title and meta description (doc 14).
2. **High impact, medium effort:**
   1. Key facts section (2).
   2. Visa, work and post-study short sections (8, 10, 11).
   3. Budget expansion (7).
   4. Licence-check H3 (5).
3. **Conversion:**
   1. Replace the job-alert mount on this page with the consultation block (15).
   2. UTM links to the platform.
   3. WhatsApp, if approved.
   4. Eligibility checklist.
4. **Internal links:**
   1. Topic guides from the new sections.
   2. Complete guide, hub and "is Malta good" link to `/study-in-malta` with "Study in Malta".
   3. `/malta-study-guide` H1 change (doc 12).
5. **Overlap work:**
   1. Title fix for `/study-in-malta-for-international-students`.
   2. Canonical corrections for the 13 duplicate pairs (doc 12), after checking which scripts write them.
6. **Performance:** compress `graduation-malta.webp` and `visastudy.webp` (page-local images only).
7. **Testing:**
   1. 375 px and 1366 px screenshots.
   2. Rich Results Test on the new JSON-LD.
   3. Links checked.
   4. Footer unchanged on other pages.
   5. Platform links open correctly.
8. **After deploy:** request indexing in Search Console. Track the landing page's share of "study in malta" impressions monthly.
