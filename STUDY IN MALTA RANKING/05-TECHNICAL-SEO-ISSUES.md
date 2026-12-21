# 05. Technical SEO issues

**Date:** 21 December 2026. Every fix needs approval first. None changes the design, a URL or the application platform.

| ID | Priority | File(s) | Problem and evidence | Fix | Check after |
|---|---|---|---|---|---|
| C1 | Critical | Menu, footer and homepage in about 750 HTML files | "Study in Malta" goes to `consultation.outreachstudy.eu` since commit `b1b574eb1` | One repeatable script that changes only links labelled "Study in Malta" in the menu and footer. Leave "Programs", "Apply now", consultation and webinar links. **This also touches the menu on Jobs in Malta pages, so it needs explicit approval.** Start with the homepage and study pages if not approved. | Count links before and after; test menu on desktop and mobile |
| C4 | Critical | `what-international-students-should-know-before-studying-in-malta.html`, `how-the-malta-student-visa-process-works.html`, `working-while-studying-in-malta-whats-allowed.html` | Internal notes visible to visitors | Remove the block only. Also affected, outside this project: `what-makes-outreach-recruitment-different`, `complete-guide-finding-jobs-malta-category`, `how-structured-interviews-improve-hiring-decisions` (folder and `blog/` copies) | Search all HTML for the phrases |
| C5 | Critical | `study-in-malta.html`, `assets/students-classroom-flags.jpg` | 5.96 MB JPG is the largest element, `loading="lazy"` | Phone and desktop WebP sizes, `loading="eager"`, `fetchpriority="high"`, width and height | Lighthouse again; same look |
| H1 | High | `study-in-malta.html` | 11 FAQs in code, none visible | Visible FAQ matching the data, or remove the data | `tools/rich_results_check.py` |
| H2 | High | 14 files in the root and in `malta-study-guide/` | Pairs differ by one line (the canonical) | Same canonical in both files of a pair; match internal links and sitemap | URL Inspection after re-crawl |
| H3 | High | 22 links in 11 articles (folder and `blog/` copies) | `#programs-table` does not exist | Add `id="programs-table"` to the new course summary. Link text stays. | Click each |
| H4 | High | `study-in-malta-complete-guide`, `study-in-malta-for-international-students`, `webinar-study-in-malta`, `blog/why-malta-is-becoming…` | `AggregateRating` 4.9 / 47 with no visible source | Remove unless backed by reviews on the page | Rich Results Test |
| H7 | High | `sitemaps/sitemap-pages.xml`, `sitemap-blog.xml` | 26 study URLs missing (counting duplicate copies) | Add canonical URLs only, after H2 | Search Console sitemap report |
| H9 | High | New `study-in-malta/index.html` | `/study-in-malta/` is 404 | Redirect page with canonical `/study-in-malta`, like the existing `gbs-malta/index.html`. It is not a new landing page. | curl both URLs |
| H10 | High | `study-in-malta-complete-guide.html` and folder | Canonical has a slash; Google chose the version without and reports "Duplicate without user-selected canonical" for the other | Use the version without a slash in canonical, `og:url` and links | URL Inspection |
| M4 | Medium | `study-in-malta.html` | `LocalBusiness` named "Study in Malta"; address and email sit on a nested organisation; prices as page offers | `Organization` (real name, `sameAs`) + `Service` + `BreadcrumbList`. Add `Course` data only for courses visible on the page. | Validator |
| M9 | Medium | `study-in-malta.html` | `hreflang` en-IN and en-MA point to slash URLs | Match canonicals. These are different pages, not translations, so removing is also reasonable. | – |
| M10 | Medium | `study-in-malta.html` | `VideoObject` present, and Google detects it, but no video was found in the main content | Confirm. Remove if no visitor can play it. | Rich Results Test |
| M11 | Medium | `study-in-malta.html` | Lighthouse: script errors `$`, `gsap` and `Lenis is not defined`; render-blocking CSS and fonts (about 0.9 s) | Investigate load order only; earlier tests showed that removing scripts can break the menu or hide the H1 | Compare desktop and mobile |
| M12 | Medium | Program guides and older guides | Images without alt text (usually 2 per page) | Add descriptions | Rerun inventory |
| L2 | Low | `sitemap.xml`, `sitemap_index.xml` | Index inside an index; blog date July 2026 | List the five sitemaps; refresh dates | Search Console |
| L5 | Low | `.htaccess` | Study redirects do not run on GitHub Pages. The old URLs work because small redirect pages exist. | No action. Do not rely on `.htaccess`. | – |

## Checked and healthy

| Check | Result |
|---|---|
| `/study-in-malta` | 200, indexed, Google uses our canonical, last crawled 9 Dec 2026 |
| `/study-in-malta.html` | 200; Google treats it as an alternate with proper canonical |
| robots.txt | Study pages and AI crawlers allowed |
| Old study URLs (`/gbs-malta`, `/study-english-in-malta-3`, MBA course, IT courses, old webinar) | Forwarded to the right page |
| Open Graph image | 200, 1200 × 630 |
| Mobile layout | No horizontal overflow at 500 px (narrowest width our test browser allows) |
| Lighthouse mobile, other scores | Accessibility 93, best practices 96, SEO 92; layout shift 0.057 (good) |

## Limits of these tests

- Lighthouse was run once, in a simulated slow-mobile lab. The 37.7 s figure is not what every visitor sees, but the 6 MB image is certain. No real-visitor speed data was collected.
- The page was not tested on a physical phone.
- Nothing was submitted on the application platform.
