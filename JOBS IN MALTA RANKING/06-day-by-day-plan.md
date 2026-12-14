# Day-by-day plan: 12 weeks to rank /jobs/ #1 for "jobs in Malta"

**Period:** Thursday 10 December 2026 → Friday 5 March 2027 (then keep going until #1).
**Owners:** **C** = Claude (code and content pushed to the repo, live on GitHub Pages) · **Y** = You (Search Console, Bing,
Google Business Profile, social, outreach, employers).
**Time:** every task has an estimate. Your share is about **30–45 minutes a day**.
On-page = changes on our site · Off-page = links, mentions and profiles on other sites (details in [07-backlinks-offpage.md](07-backlinks-offpage.md)).

---

## Daily routine (every working day, from day 1)

| When | Task | Owner | Time |
|---|---|---|---|
| Every morning | The daily job sync runs (07:00). Check the email report: new jobs added, closed jobs removed | Y | 3 min |
| Every day | Share 1–2 **new jobs** on LinkedIn and Facebook. Link to **our** job page (`/jobs/<slug>/`), not the ATS | Y | 10 min |
| Every day | Answer 1 real question in a Malta jobs / expat group (Facebook, r/malta, Quora). Be helpful, and link only when it truly helps | Y | 10 min |
| Mon | Run `python3 "JOBS IN MALTA RANKING/track_kpis.py"`, read the report, compare with the week's checkpoint | C/Y | 10 min |
| Tue · Wed · Thu · Sat | Publish the Jobs in Malta campaign draft (SEO admin → `#/articles/jobs-ranking`). Fix every "FIX BEFORE PUBLISHING" flag first | Y (+C review) | 20 min |
| Mon | Weekly "New jobs in Malta this week" post (SEO admin, Weekly Review) | Y | 10 min |
| Tue · Fri | Google Business Profile post: 3 new jobs + link to `/jobs/` | Y | 5 min |
| Fri | Ask 1–2 placed candidates or clients for a Google review | Y | 5 min |

---

## Week 0: kickoff (Thu 10 – Fri 11 Dec)

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Thu 10 Dec** | Homepage: remove the 2 JobPosting schemas; change the "Jobs in Malta" H2 to "Latest jobs" + a "See all jobs in Malta" button → `/jobs/`; cut exact mentions from 17 to 2–3 | Search Console → URL Inspection → `/jobs/` → Request indexing (2 min) |
| **Fri 11 Dec** | /jobs/: `CollectionPage` schema instead of `EmploymentAgency`; subtitle "Find your next job in Malta"; fix `llms.txt` (`/jobs/`) | Search Console → Enhancements → Job postings: send me a screenshot of the errors and warnings (5 min). Request indexing for `/` (2 min) |

## Week 1 (Mon 14 – Fri 18 Dec): technical clean-up

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 14** | KPI run #1 after the changes. Hub canonicals: self-canonical + trailing slash on every sector hub | Bing Webmaster Tools: sign in → *Import from Google Search Console* → submit `sitemap_index.xml` (15 min) |
| **Tue 15** | Merge `/hospitality-jobs-in-malta` (.html) with the folder version; fix sitemaps and internal links | Google Business Profile check: category "Employment agency", hours, phone, photos, website = homepage, description that mentions jobs in Malta (20 min) |
| **Wed 16** | Engineering: `engineering-jobs-in-malta/` = hub; turn `engineering-and-maintenance-jobs-in-malta/` into a guide that links to it | **Checkpoint:** in Search Console, does /jobs/ start showing for "jobs in malta"? Note it |
| **Thu 17** | Manufacturing hub vs `factory-jobs-malta-foreigners/` (guide); clean the town filter (label "Town", merge duplicates in the registry) | LinkedIn company page: same name / description / website as GBP; add a "Jobs" button → `/jobs/` (15 min) |
| **Fri 18** | IndexNow ping added to the daily sync (Bing, Seznam, Yandex learn about new and closed jobs within minutes) | Facebook + Instagram profiles: link in bio → `/jobs/` (5 min). Write down the list of employer clients you can ask for a link (for Week 4) |

**Week 1 notes (done 14 Dec, ahead of schedule)**
- Hubs: all 12 sector hubs now have one self-canonical `/<hub>/` (`tools/fix_hub_canonicals.py`, daily).
- Engineering / manufacturing: the guides were renamed "Engineering and Maintenance Careers in Malta" and "Factory Work in Malta for Foreigners: A Practical Guide", each with a "Looking for open roles?" link to its hub (anchor "engineering jobs in Malta" / "factory and manufacturing jobs in Malta"); each hub links back to its guide.
- Town filter: label is "Town", no duplicate spellings left in the registry. Fixed 3 marine jobs shown as "Biot, Malta" (the job text says France): now "Biot, France", schema country FR. The careers page (ATS) still has country = Malta for them: correct it there.
- **Checkpoint (Search Console, 28 days to 12 Dec):** "jobs in malta" → homepage 149 impressions, position 5.1; /jobs/ 6 impressions, position 20.8, 1 click. /jobs/ shows only on scattered days (2, 3, 8, 9, 10, 12 Dec, positions 16–25): it has started to appear, but Google still prefers the homepage.

## Week 2 (Mon 21 – Thu 24 Dec): /jobs/ content, part 1 (Christmas week, light)

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 21** | KPI run. Live **answer block** under the H1 (40–60 words, generated from the registry) | Request indexing again for `/jobs/` after the content change |
| **Tue 22** | "Jobs in Malta at a glance" facts list (open, new this week, top sectors, with salary, salary range, top towns), all live | Directory profiles batch 1 (see 07): Yellow Pages Malta, Find-it Malta, Bing Places (30 min) |
| **Wed 23** | "Browse jobs in Malta by sector" and "by town" link blocks under the grid | Glassdoor and Indeed company pages: claim, same name and description, website link (20 min) |
| **Thu 24** | "New" and "Salary shown" badges on cards + "Newest first" sort | — |
| Fri 25 | Christmas: nothing | — |

## Week 3 (Mon 28 – Thu 31 Dec): /jobs/ content, part 2 (light)

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 28** | KPI run. Guide below the grid, sections 1–3: how to find a job in Malta, EU citizens, non-EU candidates (Single Permit, linking Identità) | Email 5 employer clients with the "We recruit with Outreach" request (template A in 07) |
| **Tue 29** | Guide sections 4–7: salaries (live), sectors hiring (live), how we process applications, other places to look (Jobsplus, EURES) | — |
| **Wed 30** | FAQ (8 questions) + FAQPage schema on /jobs/ | Ask the 3 happiest clients of 2026 for a Google review (template E) |
| **Thu 31** | Mobile speed check of /jobs/ (Lighthouse): lazy images, remove unused Webflow scripts | — |
| Fri 1 Jan | New Year: nothing | — |

## Week 4 (Mon 4 – Fri 8 Jan): first decision point + data asset

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 4** | KPI run. **Decision 6 Jan:** is `/jobs/` the page shown for "jobs in malta"? If not, apply the fallback in the SEO plan | Follow up the employer emails from 28 Dec |
| **Tue 5** | Build the **"Malta Job Market Report – December 2026"** from our registry: openings by sector, salaries published, new vs closed, top towns. Charts plus a CSV people can cite | — |
| **Wed 6** | Publish the report; link it from /jobs/, the homepage news and LinkedIn | LinkedIn post (company + your personal profile) with the 3 key numbers + link (15 min) |
| **Thu 7** | Add `Dataset` schema to the report; add "cite this report" text | **PR pitch** of the report to 5 Malta news / business sites (template B in 07) |
| **Fri 8** | Hospitality hub: add sections for hotel, chef, restaurant and visa-sponsorship jobs | Submit the report to r/malta as useful data (respect the subreddit rules) |

## Week 5 (Mon 11 – Fri 15 Jan): links from partners

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 11** | KPI run. Job pages: breadcrumb Home › Jobs in Malta › Sector › Job + "More jobs in Malta" link | — |
| **Tue 12** | Make an "Employers we recruit for" / partner badge page that employers can link to (with HTML snippet) | Send the badge snippet to clients who agreed (template A follow-up) |
| **Wed 13** | — | University and college careers services: University of Malta, MCAST, ITS (template C: free job feed or "jobs board" link for students and graduates) |
| **Thu 14** | Salary push: list the open jobs without salary, by client | Ask clients for salary ranges for those jobs (Claude prepares the list and an email) |
| **Fri 15** | — | Business associations: Malta Chamber, MHRA, Malta Business Bureau / FHRD member directories, if you are a member or can join (template D) |

## Week 6 (Mon 18 – Fri 22 Jan): guest content + AI search

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 18** | KPI run. **First AI prompt check** (6 prompts × 4 engines, see GEO plan); write down the results | — |
| **Tue 19** | Entity clean-up: one Organization `@id`, one legal name + alternateName, `sameAs` on all pages | Make the name, address and description identical on GBP, LinkedIn, Facebook and directories |
| **Wed 20** | Write 2 guest articles for you to offer: "How to find a job in Malta in 2027 (EU and non-EU)" and "What Malta employers look for in hospitality staff" | Pitch guest articles to 5 expat / relocation blogs (template F) |
| **Thu 21** | — | Expat.com and InterNations Malta: profile + 1 helpful forum answer each |
| **Fri 22** | Update /jobs/ FAQ answers with the questions people actually asked in the groups | — |

## Week 7 (Mon 25 – Fri 29 Jan): click rate + sector hubs

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 25** | KPI run. If /jobs/ is ≤ 10: start the **title test B** ("Jobs in Malta: {N} Vacancies with Salaries \| Apply Today"). Write down the start date | — |
| **Tue 26** | Live meta description with numbers | — |
| **Wed 27** | Strengthen the 3 next-biggest hubs (customer service, construction, manufacturing): intro, live facts, FAQ | 2 more employer link requests |
| **Thu 28** | — | Follow up the PR and guest pitches |
| **Fri 29** | — | Reviews: ask 2 more |

## Week 8 (Mon 1 – Fri 5 Feb): monthly cycle + checkpoint

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 1** | KPI run. Publish the **January job market report** (monthly from now on) | LinkedIn post with the numbers |
| **Tue 2** | — | PR pitch of the January report to the news sites that answered before + 3 new ones |
| **Wed 3** | **Checkpoint 3 Feb:** /jobs/ ≤ 5? Cluster clicks ≥ 200 / 28 days? Salary ≥ 50 %? | — |
| **Thu 4** | If below target: expand the /jobs/ guide with the queries from "Core queries won by another page" | — |
| **Fri 5** | — | Second AI prompt check (monthly) |

## Week 9 (Mon 8 – Fri 12 Feb)

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 8** | KPI run. Internal-link audit: every new article from the campaign links to `/jobs/` once | — |
| **Tue 9** | — | Partner link outreach round 2 (clients who didn't answer + new clients) |
| Wed 10 | St Paul's Shipwreck (public holiday): nothing | — |
| **Thu 11** | Refresh the 5 best-performing campaign articles (new numbers, links to /jobs/) | — |
| **Fri 12** | — | 1 webinar / live session "How to find a job in Malta" (LinkedIn Live or Facebook), with the event page linking to /jobs/ |

## Week 10 (Mon 15 – Fri 19 Feb)

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 15** | KPI run. Compare title test A vs B (CTR at a similar position); keep the winner | — |
| **Tue 16** | — | Guest article #2 pitch round |
| **Wed 17** | Video: embed a short "How to apply through Outreach" video on /jobs/ (VideoObject schema) if you record one | Record a 60-second video (phone is fine) |
| **Thu 18** | — | Directory batch 2 (see 07) |
| **Fri 19** | — | Reviews: ask 2 more |

## Week 11 (Mon 22 – Fri 26 Feb)

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 22** | KPI run. Check the links we earned (Search Console → Links): which pages link and with what anchor | — |
| **Tue 23** | Fix any broken or redirected inbound links (ask the site to update the URL to `/jobs/`) | — |
| **Wed 24** | — | Thank every site that linked (relationship → future links) |
| **Thu 25** | Content gap: take the 5 biggest "jobs in Malta" questions from the groups and add them to the FAQ or guide | — |
| **Fri 26** | — | — |

## Week 12 (Mon 1 – Fri 5 Mar): review and next quarter

| Day | On-page (C) | Off-page / Google (Y) |
|---|---|---|
| **Mon 1** | KPI run. Publish the **February job market report** | PR pitch |
| **Tue 2** | AI prompt check #3 | — |
| **Wed 3** | **Checkpoint 3 Mar:** /jobs/ ≤ 3? CTR ≥ 10 %? AI mentions ≥ 8/24? | — |
| **Thu 4** | Write the review: what moved the ranking, what didn't. Plan for months 4–6 (the push from top 3 to #1 = authority) | — |
| **Fri 5** | Update this folder (plan, KPIs) for the next quarter | — |

---

## Months 4–6: from top 3 to #1
Monthly report + PR, 4 articles a week, +5 reviews a month, +3 referring domains a month, title / description tests,
and a sector hub refresh every month. Being #1 against jobsinmalta.com depends mostly on **links from Malta news, business and
education sites**, which the monthly data report is designed to earn.
