# 12. News & Updates audit: Study in Malta category

**Date:** 23 December 2026. Research only: no file, setting, article or Supabase record was changed. Supabase was **read** (GET only) to list campaign topics and drafts.

**Owner decision (23 Dec):** the `/study-in-malta` landing page is not to be changed. New SEO work runs through the existing News & Updates section. The landing-page proposals in `13-PILLAR-PAGE-STRUCTURE.md` and `14-LANDING-PAGE-CONTENT-DRAFT.md` are therefore **on hold**. `15-VERIFIED-FACTS-AND-SOURCES.md` stays valid as the fact base for articles.

## 1. How News & Updates works today

| Part | What exists | Where |
|---|---|---|
| **News page** | `/news-updates`, a static HTML page built by `tools/build_news_page.py` from `site-shell.html` | `news-updates.html` |
| **Categories** | Jobs in Malta (shown as "Malta job market"), **Study in Malta**, Employers, Candidates. An article's category comes from its tag: any tag containing "study" or "application guide" → Study in Malta | `categories()` in `build_news_page.py` |
| **Category filter** | `/news-updates?category=study-in-malta` is a **JavaScript filter** on the same page. All cards are in the HTML; the script hides the others. Canonical stays `https://outreachrecruitment.net/news-updates` | `SCRIPT` in `build_news_page.py` |
| **Category landing pages** | Only Jobs in Malta has one: `/news-updates/jobs-in-malta/` (own title, H1, intro, links, CollectionPage). It is configured in `CAT_PAGES`, so adding a Study page needs only a config entry plus approval | `CAT_PAGES` |
| **Articles** | Master file `blog/<slug>.html`, mirrored to `/<slug>/index.html`; canonical `/<slug>/`. Shared layout from `tools/apply_blog_template.py` | `blog/` |
| **Extra study pages in the feed** | `STUDY_PAGES` adds 4 non-blog pages: `/study-in-malta-complete-guide`, `/study-in-malta-from-india`, `/study-in-malta-from-morocco`, `/malta-study-guide` | `build_news_page.py` |
| **Publishing workflow** | 1. Supabase campaign "Study in Malta" (`seo_campaigns`) holds topics (`seo_topics`). 2. `.github/workflows/study-in-malta-daily.yml` (06:15 Malta) runs `tools/study_daily_draft.py`, which asks the `generate-seo-content` Edge Function for one draft a day and stores it as **review** in `seo_articles`. 3. An admin reviews it in `/admin/seo` (Study in Malta tab) and clicks Publish. 4. `tools/publish_scheduled_seo_articles.py` publishes approved articles through the static publisher, updates sitemaps and rebuilds News & Updates. | Supabase + GitHub Actions |
| **Article SEO metadata** | `seo_title`, `meta_description`, `focus_keyword`, `featured_image_url/alt` are required fields in Supabase; the publisher writes them into the page | `publish_scheduled_seo_articles.py` |
| **Article structured data** | BlogPosting, Person (author), Organization, BreadcrumbList, FAQPage, ImageObject, `citation` (CreativeWork) (sample: `blog/study-in-malta-from-ghana.html`) | article pages |
| **Sources and facts** | `tools/article_sources_facts.py` adds a "Sources" list (official sites) and `citation` schema | `tools/` |
| **Internal links** | `tools/study_internal_links.py` (22 Dec) points "Study in Malta" overview links to `/study-in-malta`, programme/apply links to the platform | `tools/` |
| **Quality check after publishing** | `tools/article_checkup.py`: 30-day check-up from Search Console (low CTR, page two, not found), shown in `/admin/seo` → Articles | `tools/` |
| **Images** | `featured_image_url` per article. The skills folder has `fetch-blog-image.py` and `generate-article-images.py` (Unsplash/Pexels keys in `image-api-keys.json`, **gitignored and never committed**: checked). README requires a full image set (1200×630 hero, 800 w, section images, WebP, alt, captions) | `STUDY IN MALTA SKILLS/` |
| **Settings** | `tools/news_page.json`: `ready: true` (indexable), `featured`, `hide_on_or_before: 2026-10-09`, `hide_slugs` | `tools/` |
| **Sitemaps** | `/news-updates` and `/news-updates/jobs-in-malta/` in `sitemap-pages.xml`; articles in `sitemap-blog.xml` | `sitemaps/` |

The system is complete. Nothing new needs to be built.

## 2. Published Study in Malta items in the feed (18)

Search Console figures: 90 days, 22 Sep – 20 Dec 2026.

| Date | URL | On /news-updates? | 90-day impressions / clicks / position | Top query |
|---|---|---|---|---|
| 2026-12-16 | `/english-courses-malta-colombians/` | yes | 0 | – |
| 2026-12-14 | `/study-in-malta-from-ghana/` | yes | 0 | – |
| 2026-12-10 | `/study-in-malta-from-philippines/` | yes | 0 | – |
| 2026-12-07 | `/malta-student-visa-latin-american-students/` | yes | 0 | – |
| 2026-12-07 | `/part-time-mba-malta/` | yes | 4 / 0 / 10.8 | part time mba |
| 2026-12-04 | `/mba-in-malta-programmes-and-admission-for-european-students/` | yes | 15 / 0 / 20.9 | mba in malta |
| 2026-12-04 | `/study-in-malta-for-indian-students/` | yes | 2 / 0 / 31.5 | bachelors in malta for indian students |
| 2026-12-04 | `/study-in-malta-king-mba-story/` | yes | 0 | – |
| 2026-12-01 | `/study-english-in-malta-from-latin-america/` | yes | 0 | – |
| 2026-11-27 | `/is-malta-a-good-country-for-international-students/` | yes | 10 / 0 / 28.8 | how is malta for international students |
| 2026-11-16 | `/study-in-malta-platform-step-by-step-guidance/` | yes | 2 / 0 / 10.5 | free consultation for studying in malta |
| 2026-11-16 | `/your-official-study-parent-in-malta/` | yes | 2 / 0 / 3.0 | – |
| 2026-06-11 | `/study-in-malta-complete-guide` | in HTML (popular tab) | 96 / 0 / 14.1 | study in malta 2026 |
| 2026-06-11 | `/study-in-malta-from-india` | **no** (date cut-off) | 62 / 0 / 68.6 | study in malta |
| 2026-06-11 | `/study-in-malta-from-morocco` | **no** | 13 / 0 / 9.2 | – |
| 2026-06-10 | `/malta-study-guide` | **no** | 4 / 0 / 10.5 | study in malta |
| 2026-06-08 | `/how-to-apply-to-study-in-malta-a-step-by-step-guide/` | **no** | 9 / 0 / 40.2 | study in malta requirements |
| 2026-06-08 | `/why-malta-is-becoming-europes-top-destination-for-international-students/` | **no** | 1 / 0 / 5.0 | – |

The full inventory, with keywords and intents, is in `15-ARTICLE-KEYWORD-MAPPING.csv`. Study guides outside the feed (visa, cost, accommodation, work, English, programme pages) are listed there too, so new articles do not duplicate them.

## 3. Draft pipeline in Supabase (read-only check)

- **Campaign "Study in Malta":** 35 topics: 20 drafted, 15 still approved (not yet written).
- **Articles:** 19: 9 published, **10 waiting in "review"**.
- **The daily job runs:** last draft 22 Dec (`courses-in-malta-for-expats`).

**Findings:**
1. **Every one of the 10 review drafts has a factual problem** compared with `15-VERIFIED-FACTS-AND-SOURCES.md`. Examples:

   | Draft | Problem |
   |---|---|
   | `study-in-malta-from-kenya` | "Graduates can apply for a 12-month work permit". Identità: up to **9 months**, non-renewable |
   | evening-courses, courses-for-expats, professional-development, Kenya, entry-requirements | Invented processing times ("4–6 weeks", "2–4 weeks", "4 to 12 weeks"). Identità publishes none for the visa, only "a few weeks" for the permit |
   | `courses-in-malta-for-expats` | A "student residence permit for part-time study". Identità: **part-time courses are not eligible** |
   | `study-in-malta-from-nepal` | "at least €10,000 for the first year". Identità gives a formula (60% of the national equivalised income threshold), not a fixed sum |
   | 7 of 10 | "20 hours" per week stated as fact (official sources conflict: 15 vs 20) |
   | all 10 | **No link to `/study-in-malta`** |

   They can be published only after a fact edit.
2. **Overlap inside the pipeline:**
   - **Part-time, adult and evening courses:** published `part-time-mba-malta`; drafts `part-time-courses-malta-working-adults`, `evening-courses-malta`, `courses-in-malta-for-expats`, `professional-development-courses-malta-europe`; approved topics "diploma courses for working professionals", "can expats study part time", "MBA while working", "executive education". About 9 pieces for one audience.
   - **Costs:** draft `cost-of-studying-in-malta-for-international-students` + approved topic "tuition fees in malta for non-eu students" + the existing cost-of-living guide.
   - **Master's:** approved "masters degree in malta for eu students" + "masters in malta for international students" + published `mba-in-malta…`.
   - **Africa:** draft "entry requirements for African students" + approved "how to apply from Africa" + "study from North Africa" + Kenya, Ghana, Nigeria pages.
3. **Status mismatch:** `diploma-courses-malta-europe` is marked **published** in Supabase (14 Dec, no `published_url`), but there is no file and the URL returns **404**. It is not in any sitemap.
4. **The daily job writes 7 drafts a week**, more than can be reviewed well. The owner's target is 3 quality articles a week.
5. The generator brief evidently lacks the verified facts (see 4 below).

## 4. Existing SEO skills

| File | Status | Issues |
|---|---|---|
| `STUDY IN MALTA SKILLS/SKILL-TEMPLATE.md` | Up to date (verified-facts block 21 Dec; no invented testimonials or ratings) | Still asks for 4,000+ words. The owner now prefers quality over length. |
| `STUDY IN MALTA SKILLS/generate-article.py` | **Out of date** | Its own copy of the prompt has **no verified-facts block** and no testimonial rule. It asks for an "Expert Review Section" and "+4000 words". |
| `STUDY IN MALTA SKILLS/README.md` | **Out of date** | (a) Says articles live at root `[slug].html` and that "/blog/ … old URLs 301-redirect automatically"; in reality articles are `blog/<slug>.html` mirrored to `/<slug>/`, and GitHub Pages cannot 301. (b) The mandatory link `/study-in-malta#programs-table` points to an anchor that **does not exist** on the landing page (still used, e.g. in the Ghana article). (c) 5 mandatory links × 2–3 each = 11+ promotional links per article. (d) The `info@` contact differs from the address used elsewhere. |
| Supabase Edge Function `generate-seo-content` (daily drafts) | Not visible from the repo | Results show it does not apply the verified facts |

**Recommendation (needs approval; not done):**
1. Update `generate-article.py` and the README to match the template and the real URL rules.
2. Drop `#programs-table`.
3. Reduce the mandatory links (see doc 13).
4. Give the daily Edge Function the verified-facts block.
5. Cut the daily job to 3 drafts a week.

## 5. Category SEO (Task 7)

| Check | Finding | Recommendation |
|---|---|---|
| Category URL | `/news-updates?category=study-in-malta` (JavaScript filter) | Fine as a filter. It is not a page Google can rank on its own. |
| Canonical | Filter URLs keep the canonical `/news-updates`, so there are no duplicate filter URLs | Keep |
| Indexability | `/news-updates` is indexable (`ready: true`); only 4 impressions in 90 days | – |
| Server-rendered links | Yes: all cards are in the HTML (37 cards, 15 marked Study), plus CollectionPage → ItemList (27 items) | Good |
| Pagination | JavaScript Previous/Next only, but every card is already in the HTML, so crawlers see all links | Fine at this size. Revisit if the page grows past ~100 articles. |
| Date cut-off | `hide_on_or_before: 2026-10-09` removes 5 older study items (India, Morocco, hub, how to apply, why Malta) from `/news-updates`, so from the Study filter too | A Study category page (below) would list them, because the cut-off applies to the main page only |
| Dedicated Study category page | None. The builder already supports one through `CAT_PAGES` (like `/news-updates/jobs-in-malta/`) | **Proposal (approval needed, new URL):** `/news-updates/study-in-malta/`, title "Study in Malta News, Student Guides and Visa Updates \| Outreach Recruitment", H1 "Study in Malta news and guides", intro linking once to `/study-in-malta` ("Study in Malta overview") and to the platform. The title stays "news and guides" so it does not compete with the landing page for "study in malta". |
| Sitemap | `/news-updates` listed; a Study category page would need adding (the builder does not write sitemaps) | Add with the page |
| Anchor text | The news page intro links the words "study in Malta" to **`/study-in-malta-complete-guide`** | Point it to `/study-in-malta` (owner decision: landing page = pillar). This is a one-line change in `build_news_page.py`, not on the landing page. |
| **Study pages missing from every sitemap** | `/english-language-courses-in-malta` (1,289 impressions), `/is-malta-good-for-international-students` (942), `/study-in-malta-complete-guide` (96), `/malta-study-guide`, all 6 programme pages, `/malta-student-visa-complete-guide`, `/working-while-studying-in-malta`, `/study-in-malta-for-international-students`, `/cost-of-living-in-malta-as-a-student`, and **all** `/malta-study-guide/*` pages | Add the canonical version of each to `sitemap-pages.xml` (after the duplicate decision in the earlier doc 12, so only one copy per article is listed) |

## 6. Approval needed

1. Create `/news-updates/study-in-malta/` through `CAT_PAGES`?
2. Point the news intro "study in Malta" link to `/study-in-malta`?
3. Add the missing study pages to the sitemap?
4. Fix or reject the 10 review drafts before publishing; consolidate the part-time cluster?
5. Investigate the `diploma-courses-malta-europe` "published but 404" record?
6. Update `generate-article.py`, the README and the daily brief (verified facts, link rules, 3 drafts a week)?
