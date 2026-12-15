# Job SEO Package — Sales Consultant (Marsa, Malta)

Source: https://outreach-recruitment-agency.careers-page.com/jobs/2d828d55-c5eb-42f3-97bd-c2127067f26e
Built: 2026-12-15 · Page: https://outreachrecruitment.net/jobs/sales-consultant-marsa
Built from: `tools/build_job_page.py` cloning `jobs/hotel-general-manager/index.html`, re-opened in memory with `job_page_state.open_html()` (template on disk unchanged). Spec: `tools/job_specs/sales-consultant-marsa.json`.
Inputs (fact sheet `tools/ats_snapshots/2d828d55-c5eb-42f3-97bd-c2127067f26e.json`): Full-Time · Direct Job · On-site · Candidate Origin: **Open** · Immediate Start: Not stated · Salary: **none** → "Competitive salary", no baseSalary · Languages: none stated → English (project default) · Experience: not stated · **Description: empty on the fact sheet**, date_posted empty (build date 2026-12-15 used).

⚠️ Thin source: the careers page gave no description. Same approach as Product Executive (2026-12-05): the page says openly that the careers page lists no detailed duties and describes what a Sales Consultant role *commonly* involves, with no employer-specific claims, products, benefits or experience levels. The old closed `jobs/sales-consultant` page (different uuid e8ac9c55…, powersports/€23k–€30k) was deliberately NOT used as a source — it is a different ATS job. Worth a manual rewrite once the client's full description is on the careers page.

## 1 SEO
- Meta title (59): Sales Consultant Job in Marsa, Malta | Outreach Recruitment
- Meta description (142): Sales Consultant job in Marsa, Malta: a full-time, on-site sales role with a competitive salary, recruited by Outreach Recruitment. Apply now.
- Slug: `sales-consultant-marsa` · Canonical: https://outreachrecruitment.net/jobs/sales-consultant-marsa
- Search intent: customer-facing sales candidates in Malta looking for consultant / advisor roles.
- Primary keyword: sales consultant jobs Malta · Secondary: sales consultant Marsa, sales advisor jobs Malta, showroom sales jobs Malta, sales jobs Malta, customer sales jobs Malta
- Long-tail: sales consultant job Marsa Malta, full-time sales consultant Malta, on-site sales advisor south Malta, sales consultant vacancy Grand Harbour area, entry-level sales consultant Malta
- Primary category: Sales · Secondary: Retail jobs, Customer service jobs
- OG/Twitter = meta title/description; image /assets/jobs-malta-others.png

## 2 Google Jobs
FULL_TIME · Direct Job · Marsa, Malta (MT) · On-site · Competitive salary (no baseSalary) · Target "Residents in Malta & Europeans" · category Sales · hub Sales Jobs in Malta · occupationalCategory 41-2031.00 Retail Salespersons · experience: not specified, sales/customer-facing experience an advantage · education not stated (omitted) · work hours: full-time, on-site (hours not stated) · datePosted 2026-12-15 · validThrough 2029-12-30 (private) · reference OR-SCMA-2026-001 (HTML comment only) · apply online at the fact sheet apply_url.

## 3 AI search
Direct answer: Outreach Recruitment is hiring a full-time Sales Consultant for an on-site role in Marsa, Malta, with a competitive salary. The role suits confident, customer-focused people who enjoy advising clients and closing sales. Full duties are shared with shortlisted candidates; apply online through Outreach Recruitment.

Key facts: Position Sales Consultant · Category Sales · Location Marsa, Malta · Salary Competitive salary · Direct Job · Residents in Malta & Europeans · Full-time · On-site · Experience not specified · Education not specified · Language English · Visa support not stated · Apply online.

## 4 Content on the page
- Chips: Sales · Competitive salary · Full-Time · Marsa, Malta. Sidebar matches.
- Sections: About the Role (3, states source has no detailed duties) · Key Responsibilities (6, typical for the role) · Requirements (6) · What's on Offer (4, nothing invented) · Skills Required (5) · Preferred Qualifications (1) · Languages Required (English) · About the Company (anonymised) · Location · About Outreach Recruitment · How To Apply.
- FAQ (6, closed): pay / location / full-time / experience / what a Sales Consultant does / how to apply.

## 5 JobPosting JSON-LD
- Included: title, description, identifier, url, datePosted, dateModified, validThrough, employmentType, workHours, industry, occupationalCategory, hiringOrganization, jobLocation, experienceRequirements, qualifications, responsibilities, skills, jobBenefits, directApply.
- Supporting: BreadcrumbList (… › Sales Jobs in Malta › Sales Consultant), FAQPage (= 6 visible), ImageObject.
- Omitted: baseSalary, educationRequirements, applicantLocationRequirements, jobImmediateStart, jobLocationType.

## 6 Internal linking
- Links: Sales Jobs in Malta, Malta salary calculator, All jobs in Malta.
- Similar jobs (open, Sales): product-executive, sales-executive-paola, external-sales-executive, showroom-sales-and-administration-assistant.

## 7 SERP / competitors
Keepmeposted, JobsPlus, JobsinMalta, LinkedIn, Indeed, MaltaPark, other agencies. Weakness: thin source; edge: clear location, FAQ, inline apply, accurate schema.

## 8 Entity SEO
Outreach Recruitment Ltd · Marsa, Malta · Grand Harbour · Valletta · Sales Consultant · consultative selling · O*NET 41-2031.00

## 9 Freshness & conversion
datePosted 2026-12-15 (no posting date on fact sheet), dateModified 2026-12-15. Inline application: lazy iframe of the exact apply URL, title "Apply for Sales Consultant", panel heading "Sales Consultant", eligibility gate, success handling, optional alerts managed by Outreach Recruitment; assets `?v=20261107` (current site version).

## 10 Duplicate-content prevention
Closed `sales-consultant` page exists (different job/uuid, same title). New slug `sales-consultant-marsa` with own canonical and copy; the old page stays closed, so only one open "Sales Consultant" page competes.

## 11 Publishing
- Files: `jobs/sales-consultant-marsa/index.html` + `jobs/sales-consultant-marsa.html` (identical).
- Registry: top of `tools/jobs_registry.json` — Sales, Marsa, Malta, date 2026-12-15, valid_through 2029-12-30, no salary, no status.
- Git: not committed/pushed. Verification: `verify_job_page.py sales-consultant-marsa` → OK ✅.

## 12 Image SEO & checklist
- Image /assets/jobs-malta-others.png; caption "Sales Consultant job opportunity in Marsa, Malta — Outreach Recruitment".
- ✅ title/H1 · ✅ meta lengths + "Apply now" · ✅ "Competitive salary" everywhere, no baseSalary · ✅ no "gross" · ✅ on-site · ✅ ref & deadline private · ✅ FAQ closed, schema = visible · ✅ only this apply URL · ✅ no leftovers · ✅ files identical · ✅ verifier passes · ⚠️ generic duties (thin source) clearly labelled
