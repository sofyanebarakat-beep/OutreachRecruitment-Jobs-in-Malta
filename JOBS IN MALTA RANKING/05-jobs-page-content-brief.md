# Content brief: what to add to /jobs/

Everything in `{braces}` is filled **live from `tools/jobs_registry.json`** by `tools/update_jobs_listing.py`, so it never goes stale.
Never type numbers by hand. Keep the tone helpful and plain. Use "jobs in Malta" naturally 3–5 times in total, no more.

## 1. Title and meta (keep, make live)
- Title: `Jobs in Malta – {N} Vacancies, Updated Daily ({Month} {Year})`
- Meta description: `Browse {N} jobs in Malta ({new_7d} new this week). Hospitality, engineering, sales, finance and more. {S} with salary shown. EU and non-EU candidates welcome. Apply online.`
- H1: `Jobs in Malta`
- Subtitle: `Find your next job in Malta` (remove "and Europe")

## 2. Answer block (directly under the H1, 40–60 words)
> **{N} open jobs in Malta today**, updated {date}. Most roles are in {sector1}, {sector2} and {sector3}; {S} publish a salary.
> EU/EEA citizens can apply directly. Non-EU candidates need a work permit (Single Permit) arranged with the employer.
> Every role is checked by our recruitment team before it goes live.

## 3. "Jobs in Malta at a glance" (small facts list beside or under the answer)
- Open vacancies: **{N}** · New in the last 7 days: **{new_7d}**
- Top sectors: {sector1} ({c1}) · {sector2} ({c2}) · {sector3} ({c3}) · {sector4} ({c4}) · {sector5} ({c5})
- Salary shown: **{S}** jobs · range **€{min}–€{max}** a year (gross, where published)
- Top towns: {town1}, {town2}, {town3}
- Last updated: {date}. Source: Outreach Recruitment live listings

## 4. Grid (existing)
Keep it. Add the "New" (≤ 7 days) and "Salary shown" badges, and a "Newest first" sort.

## 5. Browse links (crawlable, under the grid)
**Jobs in Malta by sector:** Hospitality · Engineering & Maintenance · Sales · Customer Service · Finance & Accounting ·
IT & Technology · Construction · Manufacturing · Marine & Shipping · Healthcare · Logistics · Retail
(each links to its hub, with the live count).
**Jobs by town:** St. Julian's · Valletta · Sliema · Birkirkara · Qormi · Luqa · Gozo … (only towns with at least 3 open jobs).

## 6. Guide below the grid (600–900 words). H2 headings:
1. **How to find a job in Malta**: browse, filter, read requirements, apply online. The recruiter reviews your CV and contacts shortlisted candidates.
2. **Jobs in Malta for EU citizens**: no work permit needed; register residence after arrival (link the Identità EU citizens page).
3. **Jobs in Malta for non-EU candidates**: the Single Permit is applied for with the employer through Identità. Some roles
   are open only to candidates already in Malta; each job page says who can apply. Link the "Not eligible" guidance and Study in Malta.
4. **Salaries in Malta**: we show the employer's salary when it is published ({S} of {N} jobs); link the salary calculator.
   Don't add general figures that aren't sourced.
5. **Which sectors are hiring**: 2–3 sentences per top sector **from our live counts**, linking each hub.
6. **How we process applications**: free for candidates, we never ask for payment, and how to report fake offers (link the fraud notice).
7. **Other places to look**: Jobsplus (the public employment service) and EURES. Being honest builds trust, and AI engines value it.

## 7. FAQ (6–8 questions, FAQPage schema, answers 2–4 sentences)
1. How many jobs are available in Malta right now? → live {N}, {new_7d} new this week, link sectors.
2. Can foreigners get a job in Malta? → EU vs non-EU, Single Permit, each job page says who can apply.
3. Do jobs in Malta offer visa sponsorship? → some employers do. Look for "open to non-EU candidates" on the job page; no guarantees.
4. Which jobs are most in demand in Malta? → our top sectors from live data.
5. How much do jobs in Malta pay? → salary shown on {S} roles; range from published salaries only.
6. Do I have to pay to apply? → no, never. Report anyone asking for money (link the fraud notice).
7. How do I apply for a job in Malta from abroad? → apply online, prepare your CV in English, check the eligibility line on the job page.
8. How often are new jobs added? → daily; closed roles are removed automatically.

## 8. Schema on /jobs/
`CollectionPage` (name "Jobs in Malta", about Malta, dateModified = last sync) + `ItemList` (job URLs) + `BreadcrumbList` +
`FAQPage`. The organisation only as `publisher` → `@id` of the homepage org. **No `JobPosting` here.**
