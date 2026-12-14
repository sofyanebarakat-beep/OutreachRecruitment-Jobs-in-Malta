# 12-week SEO plan: /jobs/ to #1 for "jobs in Malta"

Start: week of 2026-12-07. Owner: **Claude** = code pushed to the repo. **You** = Search Console, Google Business Profile, outreach.
Tick the boxes as you go. Check progress against [04-kpis.md](04-kpis.md) every Monday.

---

## Phase 1: Weeks 1–2: remove the blockers (technical)

**Make the homepage stop competing for "jobs in Malta"**
- [ ] (Claude) Remove the 2 `JobPosting` schemas from the homepage. Keep `ItemList` → links to job pages.
- [ ] (Claude) Homepage "Jobs in Malta" H2 → "Latest jobs" + one button "See all jobs in Malta" → `/jobs/`.
      Cut exact "jobs in Malta" mentions on `/` from 17 to 2–3.
- [ ] (Claude) Homepage meta description: focus on "recruitment agency in Malta", with a link to jobs as a secondary point.

**Make /jobs/ look like a jobs page, not an agency page**
- [ ] (Claude) /jobs/ schema: replace `EmploymentAgency` as the main entity with `CollectionPage` (about: "Jobs in Malta")
      + `ItemList` of job URLs + `BreadcrumbList`. Keep the organisation only as `publisher` with an `@id` reference to the homepage org.
- [ ] (Claude) Subtitle "Find your next job in Malta and Europe" → "Find your next job in Malta".
- [x] (Claude, 9 + 14 Dec) Clean the location filter: rename the label "Country" to "Town". Normalise towns in `jobs_registry.json`
      (St. Julian's, Valletta, Sliema…), and drop "Malta, Malta".

**Fix the jobs cluster duplicates**
- [x] (Claude, 14 Dec, `tools/fix_hub_canonicals.py`, runs daily) Add a self-canonical with trailing slash to every sector hub. Make `/hospitality-jobs-in-malta` (the .html copy)
      identical to the folder version or a redirect stub. Point sitemaps and internal links at the slash version
      (same approach as `tools/fix_jobs_hub_trailing_slash.py`).
- [x] (Claude, 14 Dec) Engineering: make `engineering-jobs-in-malta/` the hub. Turn `engineering-and-maintenance-jobs-in-malta/` into a guide
      that links to it ("engineering jobs in Malta"), or merge it with a canonical.
- [x] (Claude, 14 Dec) Manufacturing: same for `manufacturing-jobs-in-malta/` (hub) vs `factory-jobs-malta-foreigners/` (guide for foreigners).
- [ ] (Claude) Fix `llms.txt`: `/jobs` → `/jobs/`, and add one line describing the live jobs page (see GEO plan).

**Google**
- [ ] (You) Search Console → URL Inspection → `https://outreachrecruitment.net/jobs/` → *Request indexing*. Do the same for the homepage
      and the fixed hubs after each push.
- [ ] (You) Search Console → Enhancements → **Job postings**: note valid / invalid counts and send me the errors.
- [ ] (You) Bing Webmaster Tools: verify the site (import from Search Console) and submit `sitemap_index.xml`.
      ChatGPT search and Copilot use Bing's index.

## Phase 2: Weeks 3–5: make /jobs/ the most helpful "jobs in Malta" page

Content goes into the **generator/template** (`tools/update_jobs_listing.py`), never by hand. Text: [05-jobs-page-content-brief.md](05-jobs-page-content-brief.md).
- [ ] (Claude) **Answer block** under the H1, 40–60 words: how many jobs are open today, which sectors, who can apply,
      and when it was updated (live from the registry).
- [ ] (Claude) **"Jobs in Malta at a glance"** facts list, all live from the registry: open jobs, new this week, top 5 sectors
      with counts, number with salary, salary range shown, top towns.
- [ ] (Claude) Below the grid: a **short guide (600–900 words)**: how to find a job in Malta, EU vs non-EU (Single Permit,
      linking Identità), salaries and what we publish, how our application process works, and the sectors hiring, linking each sector hub.
- [ ] (Claude) **FAQ (6–8 questions) + FAQPage schema**: see the brief.
- [ ] (Claude) **"Browse jobs in Malta by sector"** and **"by town"** link blocks, linking the hubs. These are crawlable links, not only filters.
- [ ] (Claude) "New" badge (≤ 7 days) and "Salary shown" badge on cards, plus a sort by newest.
- [ ] (You + Claude) Get **salary on ≥ 60 % of open jobs**. Ask employers for ranges, and always use the real source salary.
- [ ] (Claude) Check the Core Web Vitals of /jobs/ on mobile (131 cards + Webflow JS). Lazy-load card images and remove unused scripts
      (see the Webflow JS trimming notes).

## Phase 3: Weeks 4–10: supporting content and internal links

- [ ] (Claude/You) Publish the **Jobs in Malta ranking campaign** drafts steadily (Tue/Wed/Thu/Sat in SEO admin
      `#/articles/jobs-ranking`). Each article has one contextual link to `/jobs/` with the anchor "jobs in Malta" and one to its sector hub.
      Fix every "FIX BEFORE PUBLISHING" flag first.
- [ ] (Claude) Strengthen the **hospitality hub** (largest volume): sections for hotel, chef, restaurant and visa-sponsorship jobs
      (queries at positions 5–23 with about 600 impressions/month).
- [ ] (Claude) Keep the weekly **"New jobs in Malta this week"** post linking to `/jobs/`. It shows freshness and gives Google a reason to recrawl.
- [ ] (Claude) Job pages: breadcrumb "Home › Jobs in Malta › <Sector> › <Job>", and a "More jobs in Malta" link to `/jobs/` plus the hub.
- [ ] (Claude) Monthly **"Malta job market" data post** built from our own registry (openings by sector, salaries published, trends).
      This is unique data that news sites, forums and AI engines can cite. Your residency news article (152 clicks at position 3) shows timely news works.

## Phase 4: Weeks 3–12: authority (off-site). Mostly you.
- [ ] Google Business Profile: correct category ("Employment agency"), website = homepage, weekly posts that link to `/jobs/`,
      and ask placed candidates and clients for reviews (aim for +5 a month).
- [ ] Each job shared on LinkedIn and Facebook links to **our** job page, not only the ATS.
- [ ] Get listed or linked from: employer clients' career pages ("we recruit with Outreach"), the Malta Chamber / MHRA member directory,
      university and MCAST career services, expat guides and Facebook groups for Malta.
- [ ] Answer real questions on r/malta, Quora and expat forums with a helpful answer and, where relevant, a link to `/jobs/` or a hub.
- [ ] PR: send the monthly job-market data post to Malta news sites (Times of Malta, Malta Independent, Lovin Malta, Newsbook).

## Phase 5: Weeks 6–12: CTR and refinement (once /jobs/ is the ranking page)
- [ ] Title test A: "Jobs in Malta – {N} Vacancies, Updated Daily ({Month} {Year})" (current).
      Test B: "Jobs in Malta: {N} Vacancies with Salaries | Apply Today". Change once, wait 4 weeks, compare CTR.
- [ ] Meta description shows live numbers: "{N} open jobs in Malta, {S} with salary, {new} added this week…".
- [ ] Look at the "Core queries won by another page" table in the KPI report every week, and fix whichever page is still competing.

## Decision points
- **Jan 6:** if the homepage still ranks for "jobs in malta" and /jobs/ hasn't moved, reduce the homepage's jobs signals further
  (move the jobs block lower on the page and use "Latest vacancies" wording) and request indexing again.
- **If both pages fall below position 10 for more than 2 weeks:** put a short jobs block back on the homepage. Losing the
  ranking entirely is worse than having the wrong page rank.
