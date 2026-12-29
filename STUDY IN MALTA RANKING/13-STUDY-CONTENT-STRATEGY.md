# 13. Study in Malta content strategy (News & Updates)

**Date:** 23 December 2026. Planning only. The landing page `/study-in-malta` is not changed (owner decision). New articles support it from News & Updates.

**Evidence used:**
- Search Console 90 days (22 Sep – 20 Dec 2026)
- Supabase campaign topics and drafts (read-only)
- Competitor review (03, 10, 11)
- Official facts (15-VERIFIED-FACTS-AND-SOURCES.md)

No search volumes are used: no keyword tool was available.

## Principles

1. **One article, one intent.** Before writing, check `15-ARTICLE-KEYWORD-MAPPING.csv`. If an existing page already answers the query, improve that page instead of writing a new one.
2. **Facts only from `15-VERIFIED-FACTS-AND-SOURCES.md`** or a newly read official page (Identità, MFHEA, Jobsplus, University of Malta, European Commission, Malta Enterprise), with the date checked. Unverified items are left out.
3. **Quality over length:** 1,200–2,000 words where the topic needs it, not 4,000 by rule.
4. **No invented trust signals:** no testimonials, ratings, partnerships, expert reviewers or statistics without a source.
5. **Three articles a week**, reviewed before publishing, through the existing `/admin/seo` workflow.

## Content clusters

Evidence shows Search Console demand over 90 days. "Gap" means no dedicated page exists.

| Cluster | Existing pages (do not duplicate) | Evidence | Opportunity |
|---|---|---|---|
| **Study in Malta 2027** | Complete guide (title says 2026; 96 impressions, top query "study in malta 2026") | "malta student visa intake 2026" at pos 8.2; competitors lead with "2027" | **New:** "Study in Malta 2027: intakes and application timeline". Intent = timing, not overview, so it does not compete with the landing page. |
| **International students** | `/is-malta-good-for-international-students` (942 impressions, our best study page), `/study-in-malta-for-international-students` (requirements), blog "is Malta a good country" | Strong | No new overview article. Link to these. |
| **Student life** | Served today by `/is-malta-good…` (105 impressions on "student life" queries, pos 4–14) | Medium | **Careful:** a general "student life" article would compete with our best page. Use practical sub-topics instead: getting around (transport), first weeks after arrival. |
| **Universities and colleges** | Section in the complete guide only | 53 impressions on university queries, ranking 2–5 through unrelated pages; "universities in malta" in every market's Suggest; all competitors cover it | **New (first article):** "Universities and colleges in Malta: public, private and how to check a licence" |
| **English courses** | `/english-language-courses-in-malta` (1,289), `/english-language-programs` (prices), Colombia and Latin America articles | 1,300 impressions, pos 14–28 | Improve the existing page (outside this plan). **New** only for a distinct intent: IELTS/Cambridge exam preparation (21 impressions on exam-prep questions, pos 7–9). |
| **Accommodation** | 3 pages (guide copy 421 impressions) | 498 impressions, pos 17 | **No new article.** Improve the strongest page. Housing Authority lease registration goes into the "first weeks" article. |
| **Education news** | none | – | **New:** a monthly "Study in Malta update", only with official news (deadlines, prospectus, Identità form changes) |
| **Student visa updates** | Visa complete guide (has a residence-permit section), requirements, process ×2 | Visa group 93 impressions, pos 28–36 | **New, distinct angles:** "Your first weeks in Malta" (after-arrival checklist), "Post-study permit". No new general visa guide. |
| **Application preparation** | How-to-apply guide, requirements page, platform guide | "study in malta requirements" 46 impressions at pos 30.6 (old `/blog/` URL) | The 2027 timeline article covers timing; requirements stay on the existing page |
| **Scholarships** | Mentions in 3 guides | No Search Console data; Suggest only | **New, medium priority:** an honest guide to what exists (University of Malta, Erasmus+, partner offers if the owner confirms). Get Qualified only once officially verified. |
| **Career opportunities** | `/jobs/`, salary calculator; post-study mentions | – | **New:** post-study permit; "Jobs graduates find in Malta", using our own live job data (unique to Outreach). No job promises. |
| **Country markets** | India ×2, Morocco, Ghana, Philippines, Latin America ×3 (+Colombia) | 192 Nepal impressions on study searches (09); country pages are new, 0 impressions yet | **Fix and publish** existing drafts (Nepal, Kenya, EU citizens, Mexico) instead of writing more. Nepal/Pakistan only if Outreach recruits there (open question from 09). |

## Consolidation needed before more drafts

| Cluster | Items | Proposal |
|---|---|---|
| Part-time / adults / evening | `part-time-mba-malta` (live); drafts: part-time courses for working adults, evening courses, courses for expats, professional development; approved: diploma for working professionals, can expats study part-time, MBA while working, executive education | **One** article, "Part-time and evening courses in Malta for working adults", plus the live part-time MBA page. Fix the part-time residence-permit error. Archive the other topics. |
| Costs | Draft "cost of studying…", approved "tuition fees in malta for non-eu students", existing cost-of-living guide | Living costs stay on the cost-of-living guide. **One** new tuition article, built from the draft and the approved topic. |
| Africa | Draft "entry requirements for African students", approved "how to apply from Africa", "North Africa", Kenya, Ghana, Nigeria | Keep country pages. Drop the generic Africa pieces (they repeat the requirements page). |
| Master's | Approved "masters for EU students", "masters for international students from Asia", live MBA page | One "Master's degrees in Malta" article later, if partners offer more than MBAs |

## Internal linking strategy (Task 5)

**Every new study article:**

| Link | Rule | Anchor variety |
|---|---|---|
| `https://outreachrecruitment.net/study-in-malta` | **Once in the body**, where an overview helps (usually the introduction or "next steps"). Not in every section. | Rotate: "studying in Malta", "our Study in Malta overview", "what studying in Malta involves", "Study in Malta". Use the exact phrase "Study in Malta" in at most 1 of every 3 articles. |
| `https://consultation.outreachstudy.eu/` | 1 inline CTA + 1 end box. Add UTM: `?utm_source=outreachrecruitment.net&utm_medium=article&utm_campaign=study_news&utm_content=<slug>` | "Book a free consultation" (only if genuinely free), "Start your application", "Check your options with our advisers" |
| Supporting guides | 2–4 links to the single best existing page for each subtopic (see the mapping CSV) | Descriptive anchors ("student visa document checklist", "cost of living for students") |
| Official sources | 2–4 links in the text and in the "Sources" list (`article_sources_facts.py`) | Name the body ("Identità's study FAQ") |
| Webinar | Only once the owner confirms the webinar runs (it shows no date today) | "free Study in Malta webinar" |
| `/malta-study-guide` | Optional, once, as "all our student guides" | – |

**Replaces the README's "5 mandatory links × 2–3 each".** That rule puts 11+ promotional links in every article and makes the anchors repetitive. Drop the broken `#programs-table` link.

**Existing articles linking to new ones:** when a new article goes live, add one contextual link from the 1–2 most related existing pages. For example, the visa complete guide links to "your first weeks in Malta", and the cost guide links to the tuition article.

**Avoid:**
- linking the words "study in Malta" to any page other than `/study-in-malta`;
- footer-style link lists inside articles;
- repeating the same anchor across all articles.

## Following the existing workflow and brand (Task 6)

1. **Topic:** add or approve it in the Supabase campaign (`/admin/seo` → Study in Malta) using the slug and keywords from the calendar (doc 14). Lower the daily job to 3 drafts a week, or pause it while the calendar runs (needs approval).
2. **Draft:**
   - Use `STUDY IN MALTA SKILLS/SKILL-TEMPLATE.md`, which includes the verified facts, **not** the outdated prompt inside `generate-article.py`.
   - Fill in topic, primary keyword and secondary keywords.
   - Replace the word-count rule with "as long as the topic needs (1,200–2,000 words)".
3. **Fact check:** compare every figure with doc 15. Anything not listed is checked on the official page or removed.
4. **Images:** hero 1200×630 + 800 w, section images and alt text, as the README requires. Use Unsplash/Pexels through the existing scripts, or generated images. No people presented as real students.
5. **Review:**
   - an admin reads the draft in `/admin/seo`;
   - checks the FIX list (facts, links, CTAs, no invented claims);
   - sets SEO title, meta description and image alt;
   - approves it.
6. **Publish:** `publish_scheduled_seo_articles.py` publishes, updates the sitemap and rebuilds News & Updates. Then run `study_internal_links.py --check` and `article_sources_facts.py`.
7. **After 30 days:** `article_checkup.py` flags low CTR, page two or "not found". Act on the flags.

**Brand voice:**
- Plain, friendly British English.
- Say what Outreach does and does not do.
- Write "Outreach Recruitment" in full the first time.
- No hype ("Europe's top destination") without a source.
