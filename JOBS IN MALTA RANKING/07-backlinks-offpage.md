# Backlinks and off-page plan

Off-page is everything that happens **on other websites**: links to us, mentions of our name, profiles and reviews.
For "jobs in Malta" this is what separates position 3 from position 1.

## Rules (protect the site)
- **Never buy links**, never use link farms / PBNs / "1,000 backlinks for $20", and never swap links at scale. Google penalises this and recovery takes months.
- Only links a real person would click: clients, partners, news, education, associations, real directories.
- **Anchor text mix** (the clickable words on the other site):

  | Anchor | Share | Example |
  |---|---|---|
  | Brand | ~50 % | Outreach Recruitment, Outreach Recruitment Malta |
  | Plain URL | ~20 % | outreachrecruitment.net/jobs/ |
  | Generic | ~15 % | see current vacancies, apply here |
  | Partial match | ~10 % | jobs in Malta with Outreach Recruitment, latest Malta vacancies |
  | Exact "jobs in Malta" | ≤ 5 % | jobs in Malta |
- Where we can choose the target page: **`/jobs/`** for general links, the **sector hub** for sector sites (hotels → hospitality hub), and the **report page** for news and data citations.
- Log every link in `backlink-tracker.csv` (site, page, target, anchor, date, status).

## Target list, by tier
Check each site's current listing rules before submitting. Some are members-only or paid. Never pay for a "dofollow link"; paying for a genuine membership is fine.

### Tier 1: profiles you control (Week 0–2, ~2 hours in total)
| Where | What to do | Links to |
|---|---|---|
| Google Business Profile | Category "Employment agency", full details, weekly posts, reviews | homepage + posts → `/jobs/` |
| Bing Places | Import from Google Business Profile | homepage |
| LinkedIn company page | Same name/description, "Jobs" button, post every new job | `/jobs/` + job pages |
| Facebook / Instagram | Link in bio, post jobs | `/jobs/` |
| Glassdoor, Indeed company pages | Claim the page, add description + website | homepage |
| Trustpilot (optional) | Claim, invite candidates and clients to review | homepage |

### Tier 2: Malta directories (Weeks 2 and 10)
| Where | Notes |
|---|---|
| Yellow Pages Malta (yellow.com.mt) | Business listing, category recruitment / employment agency |
| Find-it Malta (findit.com.mt) | Business listing |
| Jobsplus (jobsplus.gov.mt) | Malta's public employment service. Check if licensed agencies are listed, and post vacancies there with our job page link where allowed |
| EURES (eures.europa.eu) | EU job mobility portal. Ask the EURES Malta office how agencies can publish vacancies |
| Expat.com / InterNations Malta | Business directory and forums |

### Tier 3: partners and clients (Weeks 3–5, then monthly). Best links, highest effort
| Who | Ask |
|---|---|
| Employer clients (hotels, restaurants, engineering firms…) | "Careers: we recruit with Outreach Recruitment → see our open roles" on their careers page (template A + badge snippet) |
| Universities and colleges: University of Malta careers, MCAST, ITS | Link on the student / graduate jobs page (template C) |
| Business associations: Malta Chamber, MHRA (hotels and restaurants), FHRD | Member directory listing; offer the monthly data report to their newsletter (template D) |
| Study in Malta partners | Link from their "work after studies" page to `/jobs/` |

### Tier 4: news, PR and content (from Week 4, monthly)
| Who | Hook |
|---|---|
| Times of Malta, Malta Independent, MaltaToday, Lovin Malta, Newsbook, Business Now | Monthly **Malta Job Market Report** (our own numbers: openings by sector, salaries, trends) (template B) |
| Expat, relocation and study-abroad blogs | Guest article "How to find a job in Malta in 2027" (template F) |
| Reddit r/malta, Facebook expat groups, Quora | Helpful answers; the report as a source |
| Podcasts / LinkedIn Live | 20-minute talk on hiring and finding work in Malta |

## Email templates
Replace the `[brackets]`. Send from your work email, and keep it short and personal.

**A. Employer client: careers-page link**
> Subject: A quick favour for your careers page
> Hi [name], thank you again for working with us on [role]. Many candidates look for your vacancies online. Could you add a line on your careers page such as "We also recruit through Outreach Recruitment: see our open roles" linking to https://outreachrecruitment.net/jobs/? I've attached a small badge and the HTML if it helps. It sends more qualified applicants to your roles. Thanks, [you]

**B. News / PR: monthly report**
> Subject: Malta job market data, [Month]: [headline number, e.g. "hospitality is X % of openings"]
> Hi [name], we publish a monthly snapshot of the vacancies we handle in Malta. This month: [3 bullet facts]. The full report with charts and a CSV is here: [report URL]. Happy to give a comment from our recruitment team or more detail for a story. [you], Outreach Recruitment

**C. University / college careers service**
> Subject: Free job listings for your students and graduates
> Hi [name], we're a Malta recruitment agency with [N] open roles, many entry-level and graduate-friendly. All listings are free to apply to and updated daily: https://outreachrecruitment.net/jobs/. Would you consider adding us to your student jobs or useful links page? We can also give a short talk on applying for jobs in Malta. [you]

**D. Association / chamber**
> Subject: Monthly hiring data for your members
> Hi [name], we'd like to offer [association] our monthly Malta job market snapshot (openings by sector, salary trends) for your newsletter or website, free of charge with a source link. Could we also be listed in the member / partner directory? [you]

**E. Review request (client or placed candidate)**
> Hi [name], it was great working with you on [role]. If you have one minute, a short Google review would help other people find us: [GBP review link]. Thank you! [you]

**F. Guest article pitch**
> Subject: Article idea for [site]: How to find a job in Malta in 2027
> Hi [name], I'm a recruiter in Malta. I'd like to write a practical guide for your readers: where to look, EU vs non-EU rules (with official sources), what employers expect, and how to avoid fake job offers. No sales pitch, and one link to our job listings as the source. Would that fit? [you]

## Tracking
- `backlink-tracker.csv`: one row per link or attempt. Status: `asked` → `follow-up` → `live` / `declined`.
- Search Console → Links (monthly): top linking sites and linked pages; check new links appear.
- Target: **+3 real referring domains a month**, at least 1 of them from news, education or associations.
