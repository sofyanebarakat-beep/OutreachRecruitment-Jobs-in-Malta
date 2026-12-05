# Job SEO Package — Product Executive (Luqa, Malta)

Source: https://outreach-recruitment-agency.careers-page.com/jobs/0af00c3f-8d63-4aae-aa0f-dbbfd0c7959d
Built: 2026-12-05 · Page: https://outreachrecruitment.net/jobs/product-executive
Built from: `tools/build_job_page.py` cloning `jobs/hotel-general-manager/index.html` (shared inline application system). That template page is now closed, so it was re-opened in memory with `job_page_state.open_html()` before cloning; the template file on disk was not changed. Spec saved as `tools/job_specs/product-executive.json`. Every job-specific part was regenerated.
Inputs (fact sheet `tools/ats_snapshots/0af00c3f-8d63-4aae-aa0f-dbbfd0c7959d.json`): Full-Time · Direct Job · On-site (fact sheet `work_mode`) · Candidate Origin: **Open** → target "Residents in Malta & Europeans", no applicantLocationRequirements · Immediate Start: Not stated · Salary: **none** → "Competitive salary", no baseSalary · Languages: none stated → English (project default) · Experience: not stated · **Description: empty on the fact sheet** (no duties, requirements or benefits listed).

⚠️ Thin source: the careers page gave no description. The page says so openly ("The careers page does not list detailed duties…") and describes what a Product Executive role *commonly* involves, without any employer-specific claims, benefits, tools or experience levels. Worth a manual rewrite if the client provides a full job description.

## 1 SEO
- Meta title (59): Product Executive Job in Luqa, Malta | Outreach Recruitment
- Meta description (147): Product Executive job in Luqa, Malta: a full-time, on-site commercial role with a competitive salary, recruited by Outreach Recruitment. Apply now.
- Slug: `product-executive` (as given by the sync) · Canonical: https://outreachrecruitment.net/jobs/product-executive
- Search intent: commercially minded candidates in Malta looking for product / brand / category executive roles.
- Primary keyword: product executive jobs Malta · Secondary: product executive Luqa, product executive job Malta, commercial executive jobs Malta, product management jobs Malta, sales and marketing jobs Malta
- Long-tail: product executive full-time job Luqa Malta, product portfolio executive Malta, junior product executive Malta, product executive vacancy south Malta, on-site product executive Malta
- Location variations: Luqa, south Malta, near Malta International Airport, Malta
- Industry variations: sales, marketing, product management, commercial
- Primary category: Sales · Secondary: Marketing jobs, Administrative jobs
- OG/Twitter title = meta title; OG/Twitter description = meta description; image /assets/jobs-malta-others.png

## 2 Google Jobs
FULL_TIME · Direct Job · Luqa, Malta (MT) · On-site · Competitive salary (no baseSalary) · Target "Residents in Malta & Europeans" (Open) · category Sales (chip, sidebar, registry, schema industry "Sales") · breadcrumb hub Sales Jobs in Malta · occupationalCategory 11-2021.00 Marketing Managers · experience: Not specified on the careers page; commercial, product or sales experience is an advantage · education: not stated (omitted) · work hours: Full-time, on-site (hours not stated) · apply online at https://outreach-recruitment-agency.careers-page.com/jobs/0af00c3f-8d63-4aae-aa0f-dbbfd0c7959d/apply · validThrough 2029-12-30 (private) · reference OR-PREX-2026-001 (private, HTML comment only) · no visa/work-permit claims.

## 3 AI search
Direct answer: Outreach Recruitment is hiring a full-time Product Executive for an on-site role in Luqa, Malta, with a competitive salary. The role suits commercially minded professionals who want to work on a product range alongside sales and marketing teams. Full duties are shared with shortlisted candidates; apply online through Outreach Recruitment.

Key facts: Position Product Executive · Category Sales · Location Luqa, Malta · Salary Competitive salary · Job Type Direct Job · Target Residents in Malta & Europeans · Employment Full-time · Work mode On-site · Experience not specified · Education not specified · Language English · Visa/work permit support not stated · Employer via Outreach Recruitment Ltd · Apply online.

## 4 Content on the page
- **Header and sidebar.** Badges: New / Direct Job / Full-Time. Chips: Sales · Competitive salary · Full-Time · Luqa, Malta. Sidebar: Category (Sales), Employment Type (Full-Time), Salary (Competitive salary), Work Mode (On-Site), Job Type (Direct Job), Target Location (Residents in Malta & Europeans).
- **Body sections:** About the Role (3 paragraphs, states the source has no detailed duties) · Key Responsibilities (6, typical for the role) · Requirements (6) · What's on Offer (4, nothing invented) · Skills Required (5) · Preferred Qualifications (2) · Languages Required (English) · About the Company (anonymised, no claims) · Location · About Outreach Recruitment · How To Apply (3–5 business days response).
- **FAQ (6, closed by default):** What does this Product Executive job pay? / Where is the Product Executive job located? / Is this Product Executive role full-time? / What experience do I need for this job? / What does a Product Executive do? / How do I apply?
- **Length:** about 760 words in main (incl. FAQ and similar-job cards).

## 5 JobPosting JSON-LD
- **Included fields:** title, description, identifier, url, datePosted, dateModified, validThrough, employmentType, workHours, industry, occupationalCategory, hiringOrganization, jobLocation, experienceRequirements, qualifications, responsibilities, skills, jobBenefits, directApply, applicationContact.
- **Values:** datePosted 2026-12-05, dateModified 2026-12-05, validThrough 2029-12-30, employmentType FULL_TIME.
- **Supporting blocks:** BreadcrumbList (Home › Jobs in Malta › Sales Jobs in Malta › Product Executive), FAQPage (= the 6 visible questions), ImageObject.
- **Omitted (not in the source):** baseSalary, educationRequirements, applicantLocationRequirements (Open), jobImmediateStart, jobLocationType (not remote).

## 6 Internal linking
- **Breadcrumb:** as above.
- **How-to-apply links:** Sales Jobs in Malta, Malta salary calculator, All jobs in Malta.
- **Similar jobs** (all open, Sales): sales-director, sales-executive-paola, sales-manager-gzira, showroom-sales-and-administration-assistant.
- **Hubs to link back:** Sales Jobs in Malta (no Luqa location hub exists). Picked up from the registry on the next listing rebuild.

## 7 SERP / competitors
- **Competitors:** Keepmeposted, JobsPlus, JobsinMalta, LinkedIn Jobs, Indeed, MaltaPark, other Malta agencies for "product executive jobs Malta".
- **Our edge:** clear location (Luqa), FAQ, inline apply, accurate JobPosting. Weakness: thin source description — a fuller client brief would make the page much stronger.

## 8 Entity SEO
Outreach Recruitment Ltd · Luqa, Malta · Malta International Airport · Product Executive · product management, sales, marketing · O*NET 11-2021.00 Marketing Managers

## 9 Freshness & conversion
- **Dates and refresh:** datePosted 2026-12-05 (fact sheet had no posting date; build date used), dateModified 2026-12-05. The daily sync keeps the page in step with the careers page and closes it when the ATS job closes. Refresh every 14–30 days.
- **Inline application:** lazy iframe (`job-apply-frame-template`, `data-src`) of this job's exact apply URL, titled "Apply for Product Executive", panel heading "Product Executive"; eligibility gate, back-to-description navigation, submission-success handling, and optional job alerts managed by Outreach Recruitment (no ATS vendor named, residence country preserved). All Apply buttons open this panel. Shared assets use `?v=20261107` (one `?v=20261111`), the versions in the current template — newer than the brief's `?v=20261106`.
- **After publishing:** update sitemap lastmod and submit the URL through Search Console / the Indexing API.

## 10 Duplicate-content prevention
- **Unique angle:** only Product Executive vacancy on the site; Luqa, on-site, commercial/product focus.
- **Title risk:** none — no other product-executive page or registry entry exists.

## 11 Publishing
- **Files:** `jobs/product-executive/index.html` and `jobs/product-executive.html` (identical).
- **Registry:** entry added at the top of `tools/jobs_registry.json`: Sales, Luqa, Malta, On-Site, Full-Time, date 2026-12-05, valid_through 2029-12-30, apply_url from the fact sheet, no salary, no status.
- **Listing:** grid, counts and sitemap are regenerated from the registry by `update_jobs_listing.py`.
- **Git:** not committed or pushed; the sync script handles that.
- **Verification:** `python3 tools/verify_job_page.py product-executive` → OK ✅ (static checks + headless render).
- **Sources:** fact sheet only; nothing employer-specific added. Generic role expectations are labelled as such on the page.

## 12 Image SEO & checklist
- **Image:** /assets/jobs-malta-others.png (shared image, same as other Sales pages). ImageObject caption: "Product Executive job opportunity in Luqa, Malta — Outreach Recruitment".
- **Recommended later:** a dedicated `product-executive-job-malta.webp`, 1200×630 for OG.

Checklist:
- ✅ title/H1 match
- ✅ meta title ≤60 / description 120–155 with "Apply now"
- ✅ "Competitive salary" in chip, sidebar, offer, FAQ, meta; no baseSalary
- ✅ No "gross" anywhere
- ✅ on-site
- ✅ reference and deadline private
- ✅ FAQ closed, schema = visible
- ✅ only this job's apply URL
- ✅ no template leftovers
- ✅ both files identical
- ✅ verifier + headless render pass
