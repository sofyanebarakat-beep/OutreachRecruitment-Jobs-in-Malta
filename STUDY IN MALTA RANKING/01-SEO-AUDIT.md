# 01. SEO audit: Study in Malta (Day 1)

**Date:** 21 December 2026 · **Page:** https://outreachrecruitment.net/study-in-malta (`study-in-malta.html`) · **Target keyword:** "Study in Malta"
**Scope:** audit only. No website file was changed.

## Verdict

The landing page is indexed but does not rank for its keyword. In the last 90 days Search Console shows **no impressions at all** for "study in malta" on `/study-in-malta`. The page had 38 impressions and 2 clicks in total, almost all from brand searches such as "outreach recruitment malta".

The main reasons, in order of weight:

1. **The website does not treat this page as important.** Since 27 October 2026 every "Study in Malta" link in the menu, footer and homepage goes to `consultation.outreachstudy.eu`, not to this page.
2. **Three of the company's own sites target the same keyword** (this page, `consultation.outreachstudy.eu` and `outreachstudy.eu`).
3. **The page answers less than its competitors do.** It has no visible course list, FAQ, visa section or official sources.
4. **Some visa and work statements do not match the official rules.** For this topic, accuracy is a ranking and trust issue.
5. **The page is very slow on mobile**, because of one 6 MB photo.

The page was not ranking before 27 October either (see [06](06-SEO-BASELINE-KPIS.md)). Restoring the links is necessary, but will not be enough alone.

## Issue register

Technical details and fixes are in [05](05-TECHNICAL-SEO-ISSUES.md).

### Critical

| ID | Issue | Evidence | Recommended solution | Expected benefit |
|---|---|---|---|---|
| C1 | Menu, footer and homepage links skip the landing page | Commit `b1b574eb1` (27 Oct 2026) moved every link in 526 files to `https://consultation.outreachstudy.eu/`. `index.html` now has 0 links to `/study-in-malta`; it had several. Before the change 525 files linked to the page. | Point the "Study in Malta" menu and footer label back to `/study-in-malta`. Keep every "Apply now", "Programs" and consultation button on the application platform. | Google sees the page as the main study page; visitors read before applying |
| C2 | Three company sites compete for one keyword | Titles: "Study in Malta — Courses, Degrees & Visa" (landing), "Study in Malta \| Courses, Fees & Free Consultation" (`consultation.outreachstudy.eu`, indexable), "Study in Malta \| English Courses & Visa Help" (`outreachstudy.eu`, indexable, 9 pages and 10 posts) | **Owner decision.** Recommended: keep `/study-in-malta` as the only page for the keyword and give the other two different titles (application platform; English programme). These sites are outside this repository. | Signals stop being split |
| C3 | Visa and work statements conflict with official sources | See the accuracy table below. Files: `study-in-malta.html` and most of the cluster | Correct against Identità and the University of Malta, add source links and a "last checked" date | Trust, safer advice, better chance of being cited |
| C4 | Internal writing notes are published on public pages | "Schema Recommendations", "AI Search Summary", "Suggested CTA" or "Publishing Checklist" text is visible in `what-international-students-should-know-before-studying-in-malta.html`, `how-the-malta-student-visa-process-works.html` and `working-while-studying-in-malta-whats-allowed.html`. Six more files outside the study section have the same problem. | Remove only the leaked block from each page | Removes a clear low-quality signal |
| C5 | Mobile page load is very slow | Lighthouse mobile lab run: performance 62/100, largest element at 37.7 s, 8.7 MB. `assets/students-classroom-flags.jpg` is 5.96 MB and is lazy-loaded although it is the first image. A 609 KB `.webp` of it already exists. | Serve a resized WebP and stop lazy-loading the first image. No design change. | Much faster first view; fewer visitors leaving |

### High

| ID | Issue | Evidence | Recommended solution | Expected benefit |
|---|---|---|---|---|
| H1 | FAQ exists only in hidden code | 11 questions in the `FAQPage` data; none of them is visible on `study-in-malta.html` | Show corrected FAQs on the page, or remove the data | Complies with Google's structured data rules; gives AI tools quotable answers |
| H2 | 14 guide pages exist twice | e.g. `/cost-of-living-in-malta-as-a-student` and `/malta-study-guide/cost-of-living-in-malta-as-a-student`, each naming itself as the original. Google reports "Duplicate, Google chose different canonical than user". | Keep both URLs, choose one canonical per pair ([02](02-KEYWORD-MAPPING.md)) | One stronger page per topic |
| H3 | Course catalogue no longer on the page | Table removed on 27 Oct (`e1e5d6434`). 22 article links still point to `#programs-table`, which no longer exists. The "Programs" button scrolls to a section with no programmes. | Add a short visible course summary built from the platform's data, with links to it. Fix the anchor. | Answers "courses in Malta"; no dead links |
| H4 | Reviews that cannot be verified | `AggregateRating` 4.9 from 47 reviews in code on 6 study files with no visible source; named five-star testimonials in `study-in-malta-complete-guide.html` and `study-in-malta-for-international-students.html`; one on the landing page | Owner to confirm each is real and consented. Remove the rating code unless it reflects reviews shown on the page. | Avoids a manual action and consumer-law risk |
| H5 | Two long guides target the landing page's keyword | `/study-in-malta-complete-guide` ranked at 16.5 for "study in malta"; `/study-in-malta-for-international-students` has a near-identical purpose | Keep both, change their focus, link each to the landing page | Clear primary page |
| H6 | 40 of 51 public study pages do not link to the landing page | [04](04-CONTENT-INVENTORY.md) | One natural in-text link per page | Internal authority |
| H7 | Best study pages missing from the sitemap | 26 study URLs (counting duplicate copies), including `/is-malta-good-for-international-students` (42 clicks) and `/study-in-malta-complete-guide` | Add the chosen canonical URLs only | Better discovery and monitoring |
| H8 | No official sources on the landing page | 0 links to Identità, MFHEA, University of Malta or the EU | Add them beside each regulated fact | Trust; citations |
| H9 | `/study-in-malta/` returns 404 | Checked live. `.htaccess` rules do not run on GitHub Pages. | Add a small redirect file in the style already used on the site | Links typed with a slash work |
| H10 | The complete guide's canonical is ignored by Google | It names the version with a slash; Google indexes the version without | Use one form everywhere ([05](05-TECHNICAL-SEO-ISSUES.md)) | Clear signals |

### Medium

| ID | Issue | Evidence | Recommended solution | Expected benefit |
|---|---|---|---|---|
| M1 | Leftover template text | "We work with how your team already operates…" under *EU Recognition*; "Fewer handoffs, fewer questions…" under *Mediterranean Lifestyle* | Replace with relevant text | Credibility |
| M2 | Headings do not match what people search | H2s such as "Everything is designed to be easy" | Rename to courses, costs, visa, work, requirements, FAQ | Relevance; snippets |
| M3 | Landing meta description is 198 characters; many cluster titles are 100–131 | `study-in-malta.html` and most guides | Shorten | Cleaner search result |
| M4 | Structured data describes the page as a `LocalBusiness` called "Study in Malta" | `study-in-malta.html` | Name the real organisation and describe the page as a service | Entity consistency |
| M5 | "Apply directly on this page" is not true | In the FAQ data; the page has no form | Describe the platform | Accuracy |
| M6 | The application platform sends no text to crawlers that do not run JavaScript | Raw HTML has 0 body words | Platform owner to consider pre-rendering. Not part of this project. | AI search visibility |
| M7 | No named author or reviewer | Guides are credited to the organisation | Name a real adviser as reviewer | Experience and trust signals |
| M8 | Two India pages | `/study-in-malta-from-india`, `/study-in-malta-for-indian-students` | Separate their focus ([02](02-KEYWORD-MAPPING.md)) | Less overlap |
| M9 | `hreflang` for India and Morocco points to non-canonical URLs | Landing page uses the slash version; those pages declare the version without | Match the canonical, or remove | Clean signals |

Smaller technical items M10 to M12 and L5 are listed only in [05](05-TECHNICAL-SEO-ISSUES.md).

### Low

| ID | Issue | Recommended solution | Expected benefit |
|---|---|---|---|
| L1 | Hero image alt says "eight young adults"; the photo shows a larger group with flags | Describe the real photo | Accessibility |
| L2 | `sitemap.xml` is an index that points to another index; dates in `sitemap_index.xml` are old | Point it at the real sitemaps; update dates | Tidy crawling |
| L3 | Header button says "View Jobs" on study pages | Leave as is unless the owner wants a study button (design rule) | Possible extra enquiries |
| L4 | Two article cards have links without a readable name | Add an accessible label | Accessibility |

## What already works (keep)

- The page is indexed, with the correct canonical, `index, follow`, one clear H1 and a relevant title.
- robots.txt allows Google and AI crawlers. `llms.txt` lists the landing page.
- Open Graph image and tags are complete. The structured data parses without errors.
- The "How to choose the right study programme" section (MQF levels, OTHM, FHEQ, schools) is useful and rare among competitors.
- Buttons to the platform and the webinar work. The layout has no sideways scrolling at 500 px or 1440 px.
- Supporting pages already earn traffic: `/is-malta-good-for-international-students` (position 7.5) and the pre-departure course article (3,719 impressions).
- Existing systems to reuse: `STUDY IN MALTA SKILLS/`, `tools/study_daily_draft.py`, `tools/article_sources_facts.py`, `tools/article_checkup.py`, `tools/rich_results_check.py`.

## Student application journey

Search → landing page → "Apply now" → `consultation.outreachstudy.eu` → choose a study path → details form → adviser call.

- The change of site and brand is not explained. One line such as "You'll continue on our application platform" would help.
- Nothing on the landing page shows which courses exist, what they cost or who can apply before the visitor leaves.
- The webinar page has 79 words and no date.
- Whether clicks on "Apply now" become applications was not measured (see blockers in [06](06-SEO-BASELINE-KPIS.md)).

## Content accuracy and trust

Checked 21 December 2026.

| Claim on the website | Where | What the official source says | Result |
|---|---|---|---|
| Students have "the legal right to work up to 20 hours per week" | Landing page and most guides | [Identità](https://identita.gov.mt/central-visa-unit-student-visa-employment/): for recognised higher education, up to 20 hours from the first year, after the residence permit is issued and with a work permit. For other courses over 90 days, only **after the first three months**, with Jobsplus conditions. | **Misleading.** Leaves out the permit, and the wait for English-course students |
| "Full-time during holidays" | Landing FAQ data, several guides | [Identità](https://identita.gov.mt/central-visa-unit-student-visa-employment/), the [EU portal](https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/student-malta_en) and [University of Malta](https://www.um.edu.mt/international/students/workinginmalta/) state a 20-hour maximum and mention no holiday exception | **Unsupported.** Remove unless Jobsplus confirms it |
| Residence permit "within 30 days of arrival" | Landing FAQ data, `malta-student-visa-requirements.html`, others | [University of Malta](https://www.um.edu.mt/international/students/visas/): within the first 3 months (90 days). [Identità](https://identita.gov.mt/central-visa-student-visa-extension-of-stay-in-malta/): higher-education students before their initial authorisation expires. Shorter non-degree courses use a visa extension instead. | **Conflicts**, and contradicts the site's own visa guide ("within 3 months") |
| Visa takes "15–30 working days" | Landing page | No processing time was found on the official pages read. Our own pages also say 5–10 business days, 2–4, 3–6, 4–6, 4–8 and 4–12 weeks. | **Unverifiable and inconsistent** |
| Living costs €700–€1,100 a month | Landing page. Other pages say €600–€800, €600–€900, €750–€1,100 and €800–€1,200 | [European Commission](https://education.ec.europa.eu/study-in-europe/country-profiles/malta) (updated 8 July 2026): **€900–€1,400** | **Too low** |
| Proof of funds: €3,000–€4,000, €5,000–€8,000, €6,000–€8,000, €7,000 or €9,000 a year | Different pages | [University of Malta](https://www.um.edu.mt/international/students/visas/): at least €950 for each month of stay for the residence permit, excluding tuition | **Inconsistent.** The lowest figures could lead to a refusal |
| Student visa fee €30, €60, €60–€80 or €80 | India, Latin America, Philippines and visa guides | No official fee found on the pages read. Residence permit fee: €50 (University of Malta); €27.50 or €70 (EU portal, April 2025) | **Unverified and inconsistent** |
| Tuition from €5,000 (diploma), €7,500 (bachelor's), €6,950–€10,000 (master's) | Landing page | Within the European Commission's bachelor's (€1,000–€9,000) and master's (€2,000–€12,000) averages. Partner price lists not checked. | Plausible; confirm with each school |
| Degrees "recognised across all 27 EU member states for work, further study, and professional licensing" | Landing FAQ data | MQF aligns with the EQF, but that is not automatic professional recognition; regulated professions have their own process | **Overstated.** Soften |
| European Business School is "Outreach Recruitment's own", with "MQF-accredited programmes" | Landing page | MFHEA's website blocked our check and its register did not load as text | **Not verified.** Add each partner's MFHEA licence number |
| Post-study stay | Not on the landing page | EU portal: residence permit of at least 9 months to look for work, for eligible graduates | Missing |
| "Confirmation within 48 hours" | Landing page | Internal service promise | Owner to confirm |

Also check: the King story (`study-in-malta-king-mba-story`) was written from a short brief, not an interview. His motives and message should be confirmed by him.

## SEO, AEO and GEO readiness

This is a judgement from the page content. AI answers were not tested in the live tools.

| Area | State | Gap |
|---|---|---|
| Google organic | Weak | C1, C2, C5 |
| Featured snippets, AI Overviews | Weak | No short direct answer near the top; FAQ not visible |
| ChatGPT, Perplexity, Copilot, Gemini | Weak to medium | Crawlers allowed, but facts are unsourced and contradict each other |
| Entity consistency | Weak | "Outreach Recruitment", "Outreach Recruitment Agency Malta", "Outreach Study" and "Outreach — Study in Malta" are not explained as one organisation |
| Citations | Missing on the landing page | H8 |
| Authorship | Weak | M7 |

**Existing content system.** Keep `STUDY IN MALTA SKILLS/`, with three changes before more articles are generated: set `/study-in-malta` as the page every article links to, replace its visa and work facts with the verified table above, and stop aiming for 4,000+ words for its own sake. It should also reject output containing its own checklist headings (C4). Several existing pages already cover the same question, so new articles are not the priority.
