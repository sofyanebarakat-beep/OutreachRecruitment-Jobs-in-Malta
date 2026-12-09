# GEO plan: get /jobs/ cited by AI search

GEO (Generative Engine Optimisation) means being the source that Google AI Overviews / AI Mode, ChatGPT search, Perplexity,
Copilot and Gemini **quote and link** when someone asks things like *"where can I find jobs in Malta?"*,
*"best job sites in Malta"* or *"can non-EU citizens work in Malta?"*.

## How these engines pick sources
- Google AI Overviews / AI Mode: Google's own index. Ranking well and having clear answer passages are the base.
- ChatGPT search and Copilot: largely the **Bing** index. You need Bing Webmaster Tools and a fresh sitemap.
- Perplexity: its own crawler (PerplexityBot) plus web search. It favours pages with direct answers, numbers and dates.
- All of them prefer: a **direct answer in the first lines**, **specific facts with dates**, a clear named organisation,
  consistent information across the web, and **mentions on other trusted sites**.

## Tasks

### 1. Access (week 1)
- [x] robots.txt allows all bots (GPTBot, OAI-SearchBot, PerplexityBot, Google-Extended, Bingbot). Keep it that way.
- [ ] (Claude) `llms.txt`: fix `/jobs` → `/jobs/`. Add: "Jobs in Malta: live list of {N} open vacancies, updated daily,
      with salary where published; EU and non-EU candidates" plus the sector hub links.
- [ ] (You) Bing Webmaster Tools set up, sitemap submitted (see the SEO plan).
- [ ] (Claude) **IndexNow** ping (Bing, Yandex, Seznam…) from the daily job sync when jobs are added or closed. Fresh jobs reach Bing within minutes.

### 2. Answer-ready content on /jobs/ (weeks 3–5)
- [ ] Answer block under the H1. Write it as a complete answer AI engines can quote, for example:
      *"As of 9 December 2026, Outreach Recruitment lists 131 open jobs in Malta, mainly in hospitality, engineering &
      maintenance and sales. 41 roles publish a salary. EU citizens can apply directly; non-EU candidates need a
      Single Permit sponsored by the employer."* (generated live from the registry, never typed by hand).
- [ ] "Jobs in Malta at a glance" facts list with dates (numbers that change every day, so AI engines keep coming back).
- [ ] FAQ written as real questions people ask AI, with self-contained 2–4 sentence answers (see the brief).
- [ ] Cite official sources inline (Identità, Jobsplus, EURES). Engines trust pages that cite authorities.

### 3. Entity consistency (week 2)
The organisation appears under several names: "Outreach Recruitment Agency", "Outreach Recruitment Ltd",
"Outreach Recruitment Agency Malta". AI engines merge entities more reliably when everything matches.
- [ ] (Claude) One `Organization` `@id` (`https://outreachrecruitment.net/#organization`) used on every page, with a single
      legal name + `alternateName`, logo, address, and `sameAs` (LinkedIn, Facebook, Instagram, Google Business Profile).
- [ ] (You) Use the same name, address and description on Google Business Profile, LinkedIn, Facebook and directories.

### 4. Be mentioned where AI engines read (ongoing, you)
AI answers to "best job sites in Malta" are built from lists and discussions on other sites:
- [ ] Get included in "best job sites / recruitment agencies in Malta" articles (expat blogs, relocation guides, Malta news). Offer them
      the monthly data post as a reason to link.
- [ ] Reddit r/malta and expat forums: genuinely helpful answers that mention us where relevant.
- [ ] A LinkedIn company post or article each month about the job market data.

### 5. Measure (monthly)
- [ ] **AI prompt check** on the first Monday of the month. Ask ChatGPT (search on), Perplexity, Gemini and Google (AI Overview)
      the prompts below. Record in `kpi-tracker.csv` notes or a table: is outreachrecruitment.net **mentioned** (Y/N), **linked** (Y/N), and which URL.
- [ ] GA4: referral traffic from `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com`
      (Reports → Acquisition → Traffic acquisition → Session source).

**Prompts to test** (same wording every month):
1. Where can I find jobs in Malta?
2. What are the best job websites in Malta?
3. Jobs in Malta for foreigners / for EU citizens
4. Which recruitment agencies in Malta help with jobs?
5. Hospitality jobs in Malta with visa sponsorship
6. How do I apply for a job in Malta from abroad?
