# Day 5: XML sitemap accuracy and SEO automation reliability

Branch `seo/day5-sitemap-automation` (not merged, not pushed). Checked 28 December 2026.

## 1. Sitemap problems found

| # | Problem | Evidence |
|---|---------|----------|
| 1 | The pages sitemap was edited by hand, so its dates were months old | `/` said 2026-06-09, `/study-in-malta` 2026-07-09 and `/hospitality-jobs-in-malta/` 2026-06-26, but all three changed on 2026-12-21 (reviews removed, salary estimate, links) |
| 2 | The index gave the jobs sitemap and `sitemap.xml` today's date on every daily run | `update_sitemap_indexes()` used a regex to write `today` |
| 3 | `/jobs/` got today's date on every run | `update_jobs_sitemap()` used `today` for `/jobs/` |
| 4 | Job dates came from the registry `lastmod` field, which missed the Day 4.1 schema rebuild | e.g. `/jobs/chef-de-partie-4` said 2026-10-29, but its JobPosting was rebuilt on 2026-12-23 |
| 5 | The blog and image entries in the index were stale | They said 2026-07-24, while the blog sitemap held December articles |
| 6 | `/jobs/` was listed in two sitemaps (pages and jobs) | Duplicate `<loc>` |
| 7 | Indexable pages were missing from every web sitemap | `/faqs`, `/outreach-recruitment-at-11th-mediterranean-tourism-forum/`, plus 6 indexed articles that were only in the image sitemap |
| 8 | The construction hub changed every day only because of its printed "Updated <date>" stamp | Its commits on 12-25, 12-26 and 12-27 differ only in dates |
| 9 | Execution order: sitemaps were written before the last page-editing steps (`sync_job_listings`, `fix_hub_canonicals`, `fix_job_urls`) | A page in a half-finished state was dated, then dated again the next day |

## 2. Root causes and corrections

The common cause: dates came from "when the script ran", not from "when the content changed".

**New: `tools/sitemap_lastmod.py`.** This tool fingerprints what matters on each page:
- title, meta description and canonical;
- the text, links and images inside `<main>`;
- all JSON-LD except `dateModified`.

It leaves out:
- printed date stamps;
- the "Similar jobs" block;
- the weekly auto-refreshed "By the numbers" box.

For `/jobs/` the fingerprint is the list of open jobs: slug, title, location, category, type and salary.

How the date is set:
- When the fingerprint changes, the date becomes today.
- When the fingerprint is unchanged, the stored date stays.
- A URL seen for the first time is dated from git history: the oldest commit that already had today's content.
- If a page is edited and put back within the same run, it keeps its old date.
- If no date can be found, `<lastmod>` is omitted.
- The tool never adds or removes sitemap entries. Each index entry gets the newest date in its child sitemap.

**Changes to existing files:**
- `tools/update_jobs_listing.py`: the jobs sitemap uses the fingerprint dates. The "today" stamping of the index and `sitemap.xml` is removed.
- `tools/daily_job_sync.py`: a final date pass runs after the last page-editing step. The commit now includes the pages, blog and blog-images sitemaps and the state file `tools/sitemap_lastmod.json`.
- `tools/verify_job_page.py`: new pre-publish check. The JobPosting `addressCountry` must match the careers-page country (MT, FR, AE…).
  - Tested on all 133 open jobs: 0 false positives.
  - A Malta-vs-FR test page was caught.
- `sitemaps/sitemap-pages.xml`: `/jobs/` removed (it stays in the jobs sitemap); `/faqs` and the tourism-forum page added. The 15 Study pages from `seo/study-sitemap` were merged in and their duplicates removed.
- `sitemaps/sitemap-blog.xml`: added the 6 indexed articles that were only in the image sitemap. URL Inspection: all "Submitted and indexed", and Google's canonical is the page itself.

## 3. Before/after lastmod examples

| URL | Sitemap | Before | After | Why |
|-----|---------|--------|-------|-----|
| `/` | pages | 2026-06-09 | 2026-12-21 | unverified reviews removed |
| `/study-in-malta` | pages | 2026-07-09 | 2026-12-21 | content change on 12-21 |
| `/hospitality-jobs-in-malta/` | pages | 2026-06-26 | 2026-12-21 | content change |
| `/construction-jobs-in-malta/` | pages | 2026-09-29 (daily stamp in commits) | 2026-12-24 | salary updates; date stamps ignored |
| `/fraud-notice/` | pages | 2026-11-19 | 2026-12-11 | notice text change |
| `/accountancy-finance-programs` (+4 programme pages) | pages | 2026-12-21 (from the study branch) | 2026-10-27 | the 12-21 edit was footer-only |
| `/jobs/` | jobs | 2026-12-27 (today, daily) | 2026-12-23 | last change to the open-job list |
| `/jobs/chef-de-partie-4` | jobs | 2026-10-29 | 2026-12-23 | Day 4.1 JobPosting rebuild |
| `/jobs/audit-senior/` | jobs | 2026-12-25 | 2026-12-25 | already correct (salary sync) |
| `/cv-writing-tips-how-to-get-hired-in-malta/` | blog | 2026-07-06 | 2026-12-14 | links to the hub canonicals changed |

**Index before → after:**

| Child sitemap | Before | After |
|---|---|---|
| pages | 09-18 | 12-25 |
| jobs | 12-27 | 12-25 |
| blog | 07-24 | 12-24 |
| blog-images | 07-24 | 12-22 |
| video | 06-16 | unchanged |

`sitemap.xml` went from 12-27 to 12-25. In the new files, no URL carries today's date (2026-12-28), because none changed today.

## 4. Salary sync results (9 Day 4 follow-up jobs)

For all 9 jobs, the live careers page (fetched 28 Dec), the ATS snapshot, the registry, the visible page text and the JobPosting `baseSalary` match:

| Job | Salary |
|---|---|
| sales-consultant-marsa | €23,000–€30,000/yr |
| product-executive | €27,000/yr |
| senior-quantity-estimator-me | €70,000/yr |
| delivery-drivers-c1-malta-license | €1,600/month |
| delivery-person-with-driving-licence-c1 | €360/week |
| audit-senior | €30,000–€40,000/yr |
| semi-senior-accountant | €30,000–€35,000/yr |
| it-support-executive-2 | €30,000/yr |
| client-accountant-2 | €35,000–€40,000/yr |

- Where a job has both a flat file and a folder copy, both carry the salary.
- All 9 pages are live (200) and show the salary.
- No missing or inconsistent updates.
- The sync writes a salary only when the careers page publishes one, and it never blanks a salary.

## 5. Automation validation

| Risk | Result |
|------|--------|
| Day 3 duplicate hub files coming back | Safe. The construction builder writes the folder page when no flat file exists. `fix_hub_canonicals.FOLDER_ONLY` skips the 3 hubs. The daily commit adds the flat file only if it exists. |
| Invented `validThrough` | Safe in the daily path. `job_page_state` removes invented dates on every run, `build_job_page` drops them, and `verify_job_page` rejects any date that isn't a verified deadline. The legacy scripts that could add them (`refresh_valid_through.py`, `seo_fix_all.py`, `add_jobs_from_csv.py`) are manual only and not scheduled. |
| Wrong address or employer | Pre-publish check rejects an Outreach `hiringOrganization` and placeholder postcodes. New: the country must match the careers page. |
| Malta counts | /jobs/ shows 130 Malta jobs; the 3 France jobs are counted separately (`is_malta_job`). Confirmed live. |
| Corrected salaries overwritten | No. Only a published careers-page salary replaces a salary. |
| Closed jobs back in sitemaps | No. The jobs sitemap is rebuilt from the registry's open jobs: 133 open = 133 listed, 0 closed, 0 redirect sources, all self-canonical. The title-based auto-close in `job_sync_agent.py` is switched off (`AUTO_CLOSE_ENABLED = False`); closes use UUID matching. |
| Execution order | Fixed (see problem 9). The final date pass runs after `fix_job_urls`. |
| Error handling | The new steps are wrapped in try/except and write a note to the report. They never stop the job sync. |
| Committed logs | Scanned 1,274 tracked report, log and state files for tokens, keys, private keys, JWTs and phone numbers: none found. The only email addresses are hr@ and the staff report address on the company domain. No candidate data. |

## 6. Files modified

- `tools/sitemap_lastmod.py` (new)
- `tools/sitemap_lastmod.json` (new, state)
- `tools/update_jobs_listing.py`
- `tools/daily_job_sync.py`
- `tools/verify_job_page.py`
- `sitemaps/sitemap-pages.xml`, `sitemaps/sitemap-jobs.xml`, `sitemaps/sitemap-blog.xml`, `sitemaps/sitemap-blog-images.xml`
- `sitemap_index.xml`, `sitemap.xml`
- this report

The branch changes no HTML page. Every page is identical to `main`.

## 7. Tests

- **Idempotence.** I ran the daily page pipeline twice offline:
  - pipeline: `update_jobs_listing`, `sync_job_listings`, `fix_hub_canonicals`, `fix_job_urls`, then the final pass;
  - result: the second run produced 0 changes;
  - `sitemap_lastmod.py refresh` twice: 0 changes.
- **Unit test of the date rules:** unchanged, transient, restored, real change, two changes on the same day, next day.
- **Existing tests (`tests/*.test.js`):** 3/3 pass. Run them as `.cjs`: `package.json` has `"type": "module"`, so `node --test` fails on `require` before any test runs.
- **`tools/audit_jobposting.py`:**
  - 133 active jobs, no `validThrough`, 130 MT + 3 FR;
  - `directApply` true: 0;
  - 50 jobs with a salary in schema.
- **Sitemap integrity:**
  - all 7 XML files are well-formed;
  - 258 web-sitemap entries, no duplicates;
  - every entry has a file, is indexable and is self-canonical;
  - all 264 unique URLs return HTTP 200 live without a redirect.
- **Browser checks, local and live, at 1366 px and 500 px:**
  - pages: home, /jobs/, hospitality, construction, manufacturing, finance, 3 job pages (one in France), /study-in-malta;
  - all 200 with a correct canonical and a visible H1, no horizontal overflow;
  - /jobs/ shows "130 open jobs in Malta";
  - the category filter works (53 → 42 visible for Construction);
  - job pages carry the ATS apply URL, and it returns 200.
- **JS errors.** `gsap`/`Lenis`/`$ is not defined` appear on several pages and `hasAttribute` of null on /jobs/. They show up identically on the live site, so they predate Day 5.

## 8. Remaining risks

1. **Steps that run after the daily sync.** `article_sources_facts --missing`, `article_checkup --commit` and `add_help_widget_sitewide` edit pages after the final pass. A real edit made by them is dated at the next daily run, one day late.
2. **If the Mac's daily run doesn't happen,** dates stop moving: they go stale, but never into the future. Articles published by GitHub Actions get their real publish date.
3. **Manual legacy scripts.** `seo_fix_all.py`, `index_all_pages.py`, `add_jobs_from_csv.py` and `refresh_valid_through.py` still write old-style sitemaps or dates if someone runs them by hand. The next daily sync repairs this.
   - `build_customer_service_hub.py` reads `hospitality-jobs-in-malta.html`, which no longer exists. It would stop with an error and change nothing.
4. **`/study-in-malta-complete-guide/`:** Google reports "Duplicate without user-selected canonical" and chose the no-slash URL. Both files declare the slash URL; internal links are 28 no-slash vs 10 slash.
5. **Study duplicates still out of the sitemaps:**
   - the 13 `/malta-study-guide/*` copies;
   - the root copies `is-malta-good-to-study`, `malta-student-visa-requirements` and `student-accommodation-in-malta`;
   - these wait for the owner's decision on which copy to keep.
6. **`sitemap.xml`** is a nested index, so Search Console shows it with 0 contents. It's harmless: `robots.txt` points to `sitemap_index.xml`.

## 9. Deploy and rollback

Deploy, after approval:

```
git fetch origin && git checkout main && git pull --ff-only origin main
git merge --no-ff seo/day5-sitemap-automation && git push origin main
```

No Indexing API requests are needed: lastmod is read from the sitemap, and the Indexing API is for job postings. Optionally, resubmit `sitemap_index.xml` once in Search Console.

Rollback: `git revert -m 1 <merge commit> && git push origin main`. The daily sync then falls back to the old behaviour. Delete `tools/sitemap_lastmod.json` only if the tool is removed too.

## 10. Day 6 recommendations

1. Settle the `/study-in-malta-complete-guide` canonical: pick one form, make the internal links agree, and remove the duplicate file.
2. Owner decision on the 13 `/malta-study-guide/*` duplicate pairs: keep one copy, 301 or canonical the other, and add the kept ones to the sitemap.
3. Run the final lastmod pass once more at the end of `run_sync_agent.sh`, after the article steps, so their edits are dated the same day.
4. Fix the pre-existing JS errors (`gsap`/`Lenis`/`$` not defined, the /jobs/ `hasAttribute` error) without touching design or the application flow.
5. Rename `tests/*.test.js` to `.cjs` (or add an `npm test` script) so the existing tests run as they are.
6. Recheck in Search Console in a week: sitemap last-read dates, and whether crawl requests follow the corrected lastmod.
