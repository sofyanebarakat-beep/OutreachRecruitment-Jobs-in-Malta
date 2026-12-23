# 16. Cross-domain SEO strategy: Study in Malta

**Date:** 23 December 2026. Analysis and recommendations only. No change to either site, and no noindex or cross-domain canonical is proposed for implementation without approval.

**Owner decisions (given 23 Dec):**
- `outreachrecruitment.net/study-in-malta` is the SEO pillar for "Study in Malta".
- `consultation.outreachstudy.eu` is the conversion and application platform.

## What exists today

| | outreachrecruitment.net/study-in-malta | consultation.outreachstudy.eu | outreachstudy.eu (found today) |
|---|---|---|---|
| Role | SEO pillar (decision) | Conversion platform (decision) | Unknown: not covered by the decisions |
| Title | Study in Malta — Courses, Degrees & Visa \| Outreach Recruitment | **Study in Malta** \| Courses, Fees & Free Consultation \| Outreach | **Study in Malta** \| English Courses & Visa Help - Outreach Study |
| Meta description | "Study in Malta with Outreach Recruitment Agency — English language courses…" | "Study in Malta with Outreach. Compare English, diploma, bachelor's and master's courses, fees and requirements, then book a free consultation." | not read (bot check) |
| H1 | Study in Malta | Study in Malta with clear, personal guidance | not read |
| Indexable | yes (index, follow) | yes (index, follow, self-canonical) | homepage self-canonical; headless Chrome got a "checking your browser" page with `noindex,nofollow` |
| Content | ~1,500 words, static HTML | ~600 words, **built by JavaScript** (raw HTML has no body text) | not read |
| Sitemap | yes | 2 URLs (`/`, `/onlinesessions`) | `/sitemap.xml` returned no URLs |
| robots.txt | standard | allows search and AI crawlers | not checked |
| Organisation name in schema | "Outreach Recruitment Agency Malta" (and a LocalBusiness named "Study in Malta") | "Outreach" | not read |
| Links to the other domain | 6 body links + menu + footer to the platform, **no UTM tags**; the platform link appears on 746 pages | **No link back** to outreachrecruitment.net; links to outreachstudy.eu | not read |
| Analytics seen | GTM-K8C6D5ZH and GA4 G-FK09PDN6TK | **No analytics requests observed** in a headless visit (may load only after cookie consent; to be checked) | not read |
| Search Console | owner access | **no access from our account** | **no access from our account** |

**Result:** three Outreach pages say "Study in Malta" in their title, and the search engine has to choose between them. In the 8 US searches run on 23 Dec, none of the three appeared, and `/study-in-malta` gets almost no impressions.

## Recommendations

### 1. Give each domain a distinct intent (no noindex)

| Domain/page | Primary intent | Proposed title | Proposed H1 |
|---|---|---|---|
| outreachrecruitment.net/study-in-malta | Informational + commercial: "study in malta" | Study in Malta: Courses, Costs, Visa and How to Apply \| Outreach | Study in Malta |
| consultation.outreachstudy.eu | Transactional/brand: "study in malta consultation", "apply to study in Malta", "Outreach study" | Free Study in Malta Consultation and Applications \| Outreach Study ⚠ "free" if true | Book your free Study in Malta consultation |
| outreachstudy.eu | ⚠ **Owner decision needed**: what is this site for? | If it duplicates the platform or the pillar, align it with one of the two roles above | – |

- The platform keeps "Study in Malta" in its text and schema, so it can still rank for brand and consultation searches. Its title leads with the action (consultation, apply) rather than the bare keyword.
- Do **not** noindex the platform, and do **not** add a cross-domain canonical: the pages are not duplicates (different content and purpose).

### 2. Links between the domains

- **Pillar → platform:** keep the links, add UTM tags so applications from the pillar can be measured, e.g. `?utm_source=outreachrecruitment.net&utm_medium=referral&utm_campaign=study_in_malta&utm_content=hero|courses|steps|footer_cta`. Normal followed links; no `nofollow` needed (same owner).
- **Platform → pillar:** add one contextual link, e.g. "Read our full guide to studying in Malta" → `https://outreachrecruitment.net/study-in-malta`. This connects the two entities and sends informational readers to the guide.
- **Shared menu/footer:** the owner decided the menu link stays on the platform; keep it. The single footer link to `/study-in-malta` stays.

### 3. Entity consistency

- Use one organisation name across all three domains, for example "Outreach Recruitment" with "Outreach Study" as a brand or department. Use the same logo and the same address (Paola, ⚠F9).
- Add `sameAs` links between the organisations in schema, or describe the platform as part of the same organisation (`parentOrganization`), once the owner confirms the legal relationship.
- Use the same WhatsApp number everywhere. The platform already shows +356 9972 8213 (⚠F6).

### 4. Platform indexability (for the platform's developer; not changed by us)

- Content is client-side rendered. Server-side or pre-rendered HTML for the public page would make the text reliably visible to search engines and AI crawlers.
- The sitemap lists only 2 URLs, which is fine for a conversion site. Any public course pages that should rank would need to be in it.
- Confirm the platform loads analytics after consent. Without it, conversions from organic search cannot be measured.

### 5. Conversion tracking

| Step | Today | Proposal |
|---|---|---|
| Click from pillar to platform | Not tagged | UTM links (above), plus a GTM click event on platform links (the site already has `assets/analytics-events.js`; check whether it covers outbound clicks) |
| Consultation booked / application started on platform | Unknown (no analytics seen) | Platform fires a GA4 event (e.g. `generate_lead`) with UTM attribution; share one GA4 property, or link the properties |
| WhatsApp click | n/a | Event `whatsapp_click`, if WhatsApp is added |
| Search Console | Main site only | Add consultation.outreachstudy.eu and outreachstudy.eu to Search Console (domain properties) so overlap can be measured |

### 6. Measuring success (no invented targets)

- Monthly in Search Console:
  - impressions and clicks for "study in malta" on `/study-in-malta` versus the complete guide;
  - and, once access exists, on the platform.
- Monthly in GA4: platform sessions with `utm_campaign=study_in_malta`, and consultations started.

## Approval needed

1. What is outreachstudy.eu for, and who controls it?
2. Change the platform's title and H1 to the transactional version?
3. Add a link from the platform to `/study-in-malta`?
4. UTM tags on links from outreachrecruitment.net to the platform (746 pages; menu and footer are shared)?
5. Add the two other domains to Search Console (owner action)?
6. Confirm one organisation name and the legal relationship between the brands.
