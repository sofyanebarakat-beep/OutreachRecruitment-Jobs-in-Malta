# Job SEO Package — Volvo Penta Mechanic (Marsa, Malta)

Source: https://outreach-recruitment-agency.careers-page.com/jobs/e0710199-3ef2-40d3-9d6c-213069eeab26
Built: 2026-12-15 · Page: https://outreachrecruitment.net/jobs/volvo-penta-mechanic-marsa
Built from: `tools/build_job_page.py` cloning `jobs/hotel-general-manager/index.html` (shared inline application system). That template page is closed, so it was re-opened in memory with `job_page_state.open_html()` before cloning; the template file on disk was not changed. Spec saved as `tools/job_specs/volvo-penta-mechanic-marsa.json`. Every job-specific part was regenerated.
Inputs (fact sheet `tools/ats_snapshots/e0710199-3ef2-40d3-9d6c-213069eeab26.json`): Full-Time · Direct Job · On-site · Candidate Origin: **Open** → "Residents in Malta & Europeans", no applicantLocationRequirements · Immediate Start: Not stated · Salary: **€25,000–€30,000 per year** (ATS schema) → baseSalary 25000–30000 EUR YEAR · Languages: none stated (no Languages section) · Experience: proven experience or training in marine/mechanical maintenance; maritime experience a plus.

Note: an older, closed page `jobs/volvo-penta-mechanic` (different ATS uuid f7d47de4…) exists. It was not touched; the new job uses the slug given by the sync.

## 1 SEO
- Meta title (51): Volvo Penta Mechanic Job in Marsa, Malta | Outreach (full "Outreach Recruitment" would be 63 chars)
- Meta description (136): Volvo Penta Mechanic job in Marsa, Malta: full-time, on-site marine engine maintenance and repairs, €25,000–€30,000 per year. Apply now.
- Slug: `volvo-penta-mechanic-marsa` · Canonical: https://outreachrecruitment.net/jobs/volvo-penta-mechanic-marsa
- Search intent: marine/boat mechanics and engine technicians in Malta looking for Volvo Penta or marine engine work.
- Primary keyword: Volvo Penta mechanic Malta · Secondary: marine mechanic jobs Malta, marine engine technician Malta, boat mechanic Marsa, mechanic jobs Malta, marine jobs Malta
- Long-tail: Volvo Penta mechanic job Marsa Malta, full-time marine mechanic Marsa, marine engine maintenance job Malta, Volvo Penta engine technician vacancy Malta, marine mechanic €25,000 Malta
- Location variations: Marsa, Grand Harbour, south Malta, Malta
- Industry variations: marine, maritime, boat servicing, engineering & maintenance
- Primary category: Marine & Shipping · Secondary: Engineering jobs, Skilled trades jobs, Technical jobs
- OG/Twitter title = meta title; OG/Twitter description = meta description; image /assets/jobs-malta-others.png

## 2 Google Jobs
FULL_TIME · Direct Job · Marsa, Malta (MT) · On-site · €25,000–€30,000 per year (public; baseSalary minValue 25000 / maxValue 30000 / YEAR / EUR) · Target "Residents in Malta & Europeans" · category Marine & Shipping (chip, sidebar, registry, schema industry) · breadcrumb hub Marine Jobs in Malta · occupationalCategory 49-3051.00 Motorboat Mechanics and Service Technicians · experience: proven experience or training in marine or mechanical maintenance; maritime experience a plus · qualifications: marine mechanics certifications/training preferred, Volvo Penta knowledge highly desirable · education: not stated (omitted) · work hours: full-time, on-site (hours not stated) · datePosted 2026-12-14 · validThrough 2029-12-30 (private) · reference OR-VPMA-2026-001 (private, HTML comment only) · apply online at the fact sheet apply_url · no visa/work-permit claims.

## 3 AI search
Direct answer: Outreach Recruitment is hiring a full-time Volvo Penta Mechanic for an on-site role in Marsa, Malta, paying €25,000–€30,000 per year. The mechanic maintains, troubleshoots and repairs Volvo Penta engines and related equipment. It suits candidates with marine or mechanical maintenance experience or training; apply online.

Key facts: Position Volvo Penta Mechanic · Category Marine & Shipping · Location Marsa, Malta · Salary €25,000–€30,000 per year · Job Type Direct Job · Target Residents in Malta & Europeans · Employment Full-time · Work mode On-site · Experience marine/mechanical maintenance experience or training · Education not specified · Language not stated · Visa/work permit support not stated · Employer via Outreach Recruitment Ltd · Apply online.

## 4 Content on the page
- **Header and sidebar.** Chips: Marine & Shipping · €25,000–€30,000 per year · Full-Time · Marsa, Malta. Sidebar: Category, Employment Type, Salary, Work Mode (On-Site), Job Type (Direct Job), Target Location.
- **Body sections:** About the Role (3 paragraphs) · Key Responsibilities (7, from source) · Requirements (6) · What's on Offer (5, from source) · Skills Required (6) · Preferred Qualifications (3) · About the Company (anonymised, from source wording) · Location (Marsa) · About Outreach Recruitment · How To Apply (3–5 business days response).
- **FAQ (6, closed by default):** salary / Volvo Penta experience / certifications / day-to-day duties / full-time & on-site / how to apply.

## 5 JobPosting JSON-LD
- **Included:** title, description, identifier, url, datePosted, dateModified, validThrough, employmentType, workHours, industry, occupationalCategory, hiringOrganization, jobLocation, baseSalary, experienceRequirements, qualifications, responsibilities, skills, jobBenefits, directApply.
- **Supporting blocks:** BreadcrumbList (Home › Jobs in Malta › Marine Jobs in Malta › Volvo Penta Mechanic), FAQPage (= 6 visible questions), ImageObject.
- **Omitted:** educationRequirements, applicantLocationRequirements (Open), jobImmediateStart, jobLocationType (not remote).

## 6 Internal linking
- How-to-apply links: Marine Jobs in Malta, Engineering Jobs in Malta, Malta salary calculator, All jobs in Malta.
- Similar jobs (open, Marine & Shipping): boat-maintenance-marsa, marine-mechanical-engineer, ship-chandler, fleet-mechanical-superintendent.
- Hubs pick the job up from the registry on the next listing rebuild.

## 7 SERP / competitors
- Competitors: Keepmeposted, JobsPlus, JobsinMalta, LinkedIn, Indeed, MaltaPark, marine dealers' own careers pages.
- Edge: visible salary, specific Volvo Penta focus, Marsa location, FAQ, inline apply, accurate JobPosting with baseSalary.

## 8 Entity SEO
Outreach Recruitment Ltd · Marsa, Malta · Grand Harbour · Volvo Penta · marine engines · preventive maintenance · O*NET 49-3051.00

## 9 Freshness & conversion
- datePosted 2026-12-14 (fact sheet), dateModified 2026-12-15. Daily sync mirrors the ATS and closes the page when the job closes.
- Inline application: lazy iframe (`job-apply-frame-template`, `data-src` = exact apply URL), title "Apply for Volvo Penta Mechanic", panel heading "Volvo Penta Mechanic", eligibility gate, back navigation, success handling, optional job alerts managed by Outreach Recruitment. Shared assets use `?v=20261107` — the version used by the current template and the other ~155 job pages (newer than the brief's `?v=20261106`).

## 10 Duplicate-content prevention
- Older closed `volvo-penta-mechanic` page exists (different uuid, location "Malta"); the new slug carries `-marsa` and its own copy, so no title/canonical clash with an open page.

## 11 Publishing
- Files: `jobs/volvo-penta-mechanic-marsa/index.html` and `jobs/volvo-penta-mechanic-marsa.html` (identical).
- Registry: entry at the top of `tools/jobs_registry.json` — Marine & Shipping, Marsa, Malta, On-Site, Full-Time, date 2026-12-14, valid_through 2029-12-30, salary "€25,000–€30,000 per year", fact-sheet apply_url, no status.
- Git: not committed or pushed (sync script handles that).
- Verification: `python3 tools/verify_job_page.py volvo-penta-mechanic-marsa` → OK ✅ (static + headless render).

## 12 Image SEO & checklist
- Image: /assets/jobs-malta-others.png (shared). Caption: "Volvo Penta Mechanic job opportunity in Marsa, Malta — Outreach Recruitment". Recommended later: dedicated marine image 1200×630.
- ✅ title/H1 match · ✅ meta title ≤60, description 120–155 with "Apply now" · ✅ salary in chip, sidebar, offer, FAQ, meta + baseSalary · ✅ no "gross" · ✅ on-site · ✅ ref & deadline private · ✅ FAQ closed, schema = visible · ✅ only this job's apply URL · ✅ no template leftovers · ✅ both files identical · ✅ verifier passes
