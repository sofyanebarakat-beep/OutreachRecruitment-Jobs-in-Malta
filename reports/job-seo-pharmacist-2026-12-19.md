# Job SEO Package — Pharmacist (Birkirkara, Malta)

Source: https://outreach-recruitment-agency.careers-page.com/jobs/6ee20377-0b3c-4d99-b4a5-fa7c181ec4a4
Built: 2026-12-19 · Page: https://outreachrecruitment.net/jobs/pharmacist
Built from: `tools/build_job_page.py` cloning `jobs/hotel-general-manager/index.html`, re-opened in memory with `job_page_state.open_html()` (template on disk unchanged — it is currently a closed job). Spec: `tools/job_specs/pharmacist.json`.
Inputs (fact sheet `tools/ats_snapshots/6ee20377-0b3c-4d99-b4a5-fa7c181ec4a4.json`): Full-Time · Direct Job · On-site · Candidate Origin: **Open** · Immediate Start: Not stated · Salary: **none** → "Competitive salary", no baseSalary · Languages: none stated (no languages section; page in English per default) · Experience: community pharmacy experience an asset · datePosted 2026-12-18.

## 1 SEO
- Meta title (58): Pharmacist Job in Birkirkara, Malta | Outreach Recruitment
- Meta description (154): Pharmacist job in Birkirkara, Malta: full-time, on-site community pharmacy role dispensing medicines and advising patients. Competitive salary. Apply now.
- Slug: `pharmacist` · Canonical: https://outreachrecruitment.net/jobs/pharmacist
- Search intent: warranted pharmacists in Malta looking for community pharmacy roles.
- Primary keyword: pharmacist jobs Malta · Secondary: pharmacist Birkirkara, community pharmacist Malta, pharmacy jobs Malta, healthcare jobs Malta, pharmacist vacancy Malta
- Long-tail: full-time pharmacist job Birkirkara Malta, community pharmacy pharmacist vacancy Malta, pharmacist with Maltese warrant job, POYC pharmacist job Malta, on-site pharmacist job central Malta
- Primary category: Healthcare · Secondary: Retail (pharmacy), Wellness
- OG/Twitter = meta title/description; image /assets/jobs-malta-others.png

## 2 Google Jobs
FULL_TIME · Direct Job · Birkirkara, Malta (MT) · On-site · Competitive salary (no baseSalary) · Target "Residents in Malta & Europeans" · category Healthcare · industry Healthcare · occupationalCategory 29-1051.00 Pharmacists · experience: previous community pharmacy experience an asset · qualifications: valid Maltese Pharmacist Warrant, legal right to practise in Malta · education omitted (warrant listed under qualifications) · work hours: full-time, on-site (hours not stated) · datePosted 2026-12-18 · validThrough 2029-12-30 (private) · reference OR-PHBI-2026-001 (HTML comment only) · apply online at the fact sheet apply_url.

## 3 AI search
Direct answer: Outreach Recruitment is hiring a full-time Pharmacist for an on-site community pharmacy role in Birkirkara, Malta, with a competitive salary. The client is a growing healthcare organisation with community pharmacies and clinics across Malta. A valid Maltese Pharmacist Warrant is required; community pharmacy experience is an asset. Apply online through Outreach Recruitment.

Key facts: Position Pharmacist · Category Healthcare · Location Birkirkara, Malta · Salary Competitive salary · Direct Job · Residents in Malta & Europeans · Full-time · On-site · Experience: community pharmacy an asset · Requirement: Maltese Pharmacist Warrant · Visa support not stated · Apply online.

## 4 Content on the page
- Chips: Healthcare · Competitive salary · Full-Time · Birkirkara, Malta. Sidebar matches (Work Mode On-Site, Job Type Direct Job).
- Sections: About the Role (3) · Key Responsibilities (11, from source) · Requirements (7, from source) · What's on Offer (5, nothing invented — no benefits listed by source) · Skills Required (7) · Preferred Qualifications (community pharmacy experience) · About the Company (anonymised, from source) · Location (Birkirkara) · About Outreach Recruitment · How To Apply.
- FAQ (6, closed): pay / warrant / experience / day-to-day / full-time & on-site / how to apply.

## 5 JobPosting JSON-LD
- Included: title, description, identifier, url, datePosted, dateModified, validThrough, employmentType, workHours, industry, occupationalCategory, hiringOrganization, jobLocation, experienceRequirements, qualifications, responsibilities, skills, jobBenefits, directApply.
- Supporting: BreadcrumbList (Home › Jobs in Malta › Healthcare Jobs in Malta (/jobs/?category=Healthcare) › Pharmacist), FAQPage (= 6 visible), ImageObject.
- Omitted: baseSalary, educationRequirements, applicantLocationRequirements, jobImmediateStart.

## 6 Internal linking
- Links: Healthcare Jobs in Malta (/jobs/?category=Healthcare — there is no /healthcare-jobs-in-malta/ hub page yet), Malta salary calculator, All jobs in Malta.
- Carousel retitled "More Open Jobs in Malta": health-claims-associate (only other open Healthcare job) + 3 open Hospitality jobs from the template (chef-de-partie-breakfast, hotel-maintenance-assistant, housekeeper-rabat).
- Recommendation: create a /healthcare-jobs-in-malta/ hub (already referenced in `update_jobs_listing.py` SECTOR_HUBS but the page doesn't exist).

## 7 SERP / competitors
Keepmeposted, JobsPlus, JobsinMalta, LinkedIn, Indeed, MaltaPark, pharmacy chains' own careers pages. Edge: clear location, warrant/POYC detail, FAQ, inline apply, accurate schema.

## 8 Entity SEO
Outreach Recruitment Ltd · Birkirkara, Malta · Pharmacist · community pharmacy · Maltese Pharmacist Warrant · Pharmacy of Your Choice (POYC) scheme · O*NET 29-1051.00

## 9 Freshness & conversion
datePosted 2026-12-18 (fact sheet), dateModified 2026-12-19. Inline application: lazy iframe of the exact apply URL, title "Apply for Pharmacist", panel heading "Pharmacist" / "Birkirkara, Malta", eligibility gate, success handling, optional alerts managed by Outreach Recruitment; assets `?v=20261107` (the version 159 live job pages and the template use; the brief's `?v=20261106` is outdated).

## 10 Duplicate-content prevention
No other pharmacist page or registry entry exists (checked slug and uuid). Unique copy from the source description.

## 11 Publishing
- Files: `jobs/pharmacist/index.html` + `jobs/pharmacist.html` (identical).
- Registry: top of `tools/jobs_registry.json` — Healthcare, Birkirkara, Malta, date 2026-12-18, valid_through 2029-12-30, no salary, no status.
- Git: not committed/pushed. Verification: `verify_job_page.py pharmacist` → OK ✅.

## 12 Image SEO & checklist
- Image /assets/jobs-malta-others.png (no healthcare image exists yet); caption "Pharmacist job opportunity in Birkirkara, Malta — Outreach Recruitment".
- ✅ title/H1 · ✅ meta lengths + "Apply now" · ✅ "Competitive salary" everywhere, no baseSalary · ✅ no "gross" · ✅ on-site · ✅ ref & deadline private · ✅ FAQ closed, schema = visible · ✅ only this apply URL · ✅ no template leftovers · ✅ files identical · ✅ verifier passes
