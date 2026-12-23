#!/usr/bin/env python3
"""
build_job_page.py — build a full-quality job page (job-seo-generator spec) from a JSON spec.

Clones the canonical open-job page jobs/hotel-general-manager/index.html, regenerates every job-specific part
(head/meta, JobPosting / BreadcrumbList / FAQPage / ImageObject JSON-LD, header badges + chips,
sidebar, all body sections, FAQ, similar-jobs carousel, share links, apply panel, JOB_REF),
checks for template leftovers, and writes BOTH jobs/<slug>/index.html and jobs/<slug>.html.
With --publish it also adds the registry entry and saves the careers-page fact sheet.

Usage:
  python3 tools/build_job_page.py spec.json [--publish]

Spec (JSON): uuid, slug, title, [meta_title — only for titles too long for the default],
  city, city_full, ref, date_posted, meta_desc, category,
  hub_url, hub_name, image, job_type ("Direct Job" | "Subcontracting"), employment_types (list),
  employment_label, target_location, applicant_country (or null), salary ({min,max,unit,label} or null),
  occupational_category, industry, experience, education, qualifications, work_hours,
  about[], responsibilities[], requirements[], offer[], skills[], preferred[], languages[],
  contract (or null), company, location_text, howto, extra_links [[href, text]], faq [[q, a]],
  keywords, registry_location
"""
from __future__ import annotations

import html
import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import sync_job_listings as SJL  # noqa: E402
from normalize_jobposting_enums import normalize_posting  # noqa: E402
from job_page_state import open_html  # noqa: E402

SITE = "https://outreachrecruitment.net"
ATS = "https://outreach-recruitment-agency.careers-page.com"
TEMPLATE = ROOT / "jobs" / "hotel-general-manager" / "index.html"
T_TITLE, T_SLUG, T_CITY, T_REF = "Hotel General Manager", "hotel-general-manager", "St Julian's", "OR-HOGM-2026-001"
E = html.escape


def build(spec: dict) -> str:
    sp = spec
    title, slug, city, city_full = sp["title"], sp["slug"], sp["city"], sp["city_full"]
    url = f"{SITE}/jobs/{slug}"
    today = date.today().isoformat()
    sal = sp.get("salary")
    sal_label = sal["label"] if sal else "Competitive salary"
    meta_title = sp.get("meta_title") or f"{title} Job in {city}, Malta | Outreach"
    if not sp.get("meta_title") and len(f"{meta_title} Recruitment") <= 60:
        meta_title += " Recruitment"
    assert len(meta_title) <= 60, f"meta title {len(meta_title)} > 60"
    assert 120 <= len(sp["meta_desc"]) <= 155, f"meta description {len(sp['meta_desc'])} not 120–155"

    # The template job may itself be closed: always start from its open version.
    s = open_html(TEMPLATE.read_text(encoding="utf-8"))
    old_uuid = re.search(r"careers-page\.com/jobs/([0-9a-f-]{36})/apply", s).group(1)

    # head
    s = re.sub(r"<title>.*?</title>", f"<title>{E(meta_title)}</title>", s, count=1, flags=re.S)
    def meta(attr, name, value):
        nonlocal s
        s = re.sub(rf'<meta content="[^"]*" {attr}="{re.escape(name)}"/>', f'<meta content="{E(value)}" {attr}="{name}"/>', s)
    for a, n in (("name", "description"), ("property", "og:description"), ("name", "twitter:description")):
        meta(a, n, sp["meta_desc"])
    for a, n in (("property", "og:title"), ("name", "twitter:title")):
        meta(a, n, meta_title)
    meta("property", "og:url", url)
    img = f"{SITE}/assets/{sp['image']}"
    meta("property", "og:image", img); meta("name", "twitter:image", img)
    s = re.sub(r'(<link[^>]+rel="canonical"[^>]+href=")[^"]*(")', rf"\g<1>{url}\g<2>", s)
    s = re.sub(r'(<link[^>]+href=")[^"]*("[^>]+rel="canonical")', rf"\g<1>{url}\g<2>", s)

    p = lambda t: f"<p>{E(t)}</p>"
    ul = lambda items: '<ul role="list">' + "".join(f"<li>{E(i)}</li>" for i in items) + "</ul>"
    desc_html = ("".join(p(x) for x in sp["about"]) + "<h3>Key Responsibilities</h3>" + ul(sp["responsibilities"])
                 + "<h3>Requirements</h3>" + ul(sp["requirements"]) + "<h3>What’s on Offer</h3>" + ul(sp["offer"]))

    blocks = []
    for m in re.finditer(r'(<script type="application/ld\+json">)(.*?)(</script>)', s, re.S):
        d = json.loads(m.group(2))
        t = d.get("@type")
        if t == "JobPosting":
            d.pop("validThrough", None)  # no invented expiry; a verified deadline goes in the spec
            if sp.get("application_deadline"):
                d["validThrough"] = f"{sp['application_deadline']}T23:59:59"
            d.update({
                "title": title, "description": desc_html, "datePosted": sp["date_posted"], "dateModified": today, "url": url,
                "employmentType": sp["employment_types"][0] if len(sp["employment_types"]) == 1 else sp["employment_types"],
                "jobLocation": {"@type": "Place", "address": {"@type": "PostalAddress",
                                "addressLocality": city, "addressRegion": "Malta", "addressCountry": "MT"}},
                "identifier": {"@type": "PropertyValue", "name": "Outreach Recruitment Ltd", "value": slug},
                "occupationalCategory": sp["occupational_category"], "industry": sp["industry"],
                "experienceRequirements": sp["experience"], "qualifications": sp["qualifications"],
                "responsibilities": "; ".join(sp["responsibilities"]), "skills": ", ".join(sp["skills"]),
                "jobBenefits": "; ".join(sp["offer"]), "workHours": sp["work_hours"],
            })
            if sp.get("education"):
                d["educationRequirements"] = sp["education"]
            else:
                d.pop("educationRequirements", None)
            if sp.get("applicant_country"):
                d["applicantLocationRequirements"] = {"@type": "Country", "name": sp["applicant_country"]}
            else:
                d.pop("applicantLocationRequirements", None)
            if sal:
                d["baseSalary"] = {"@type": "MonetaryAmount", "currency": "EUR", "value": {
                    "@type": "QuantitativeValue", "minValue": sal["min"], "maxValue": sal["max"], "unitText": sal["unit"]}}
            else:
                d.pop("baseSalary", None)
        elif t == "BreadcrumbList":
            d["itemListElement"] = [
                {"@type": "ListItem", "position": 1, "name": "Home", "item": f"{SITE}/"},
                {"@type": "ListItem", "position": 2, "name": "Jobs in Malta", "item": f"{SITE}/jobs/"},
                {"@type": "ListItem", "position": 3, "name": sp["hub_name"], "item": SITE + sp["hub_url"]},
                {"@type": "ListItem", "position": 4, "name": title, "item": url}]
        elif t == "FAQPage":
            d["mainEntity"] = [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in sp["faq"]]
        elif t == "ImageObject":
            d.update({"url": img, "caption": f"{title} job opportunity in {city_full} — Outreach Recruitment"})
        if t == "JobPosting":
            normalize_posting(d)  # Google-valid enums (GSC "Invalid enum value")
        blocks.append((m.group(0), m.group(1) + json.dumps(d, indent=2, ensure_ascii=False) + m.group(3)))
    for old, new in blocks:
        s = s.replace(old, new, 1)

    # breadcrumb + header
    # breadcrumb hub = 3rd link of the visible breadcrumb, whatever category the template currently has
    b0 = s.index('class="job-breadcrumb"'); b1 = s.index("</nav>", b0)
    bc = re.sub(r'(<a href="/jobs/?">[^<]*</a><span aria-hidden="true">›</span>)<a href="[^"]*">[^<]*</a>',
                lambda m: m.group(1) + f'<a href="{sp["hub_url"]}">{E(sp["hub_name"])}</a>', s[b0:b1], count=1)
    s = s[:b0] + bc + s[b1:]
    s = s.replace(f'<span aria-current="page">{T_TITLE}</span>', f'<span aria-current="page">{E(title)}</span>')
    if sp["job_type"] != "Direct Job":
        s = s.replace('<span class="job-badge job-badge-type">Direct Job</span>', f'<span class="job-badge job-badge-type">{E(sp["job_type"])}</span>', 1)
    s = re.sub(rf'(<h1 class="heading-h1 job-header-title">){T_TITLE}(</h1>)', rf"\g<1>{E(title)}\g<2>", s)
    hs = s.index('<div class="job-header-meta">'); he = s.index('<div class="job-header-actions">', hs)
    # header chips, in template order: category, salary, employment type, location
    chips = iter([sp["category"], sal_label, sp["employment_label"], city_full])
    hm = re.sub(r"(</svg>)[^<]*(</span>)", lambda m: m.group(1) + E(next(chips)) + m.group(2), s[hs:he])
    assert next(chips, None) is None, "template header chips changed — update build_job_page.py"
    s = s[:hs] + hm + s[he:]

    def side(label, value):
        nonlocal s
        s = re.sub(rf'(<div class="caption blue-caption">{re.escape(label)}</div><div class="text-medium">)[^<]*(</div>)',
                   lambda m: m.group(1) + E(value) + m.group(2), s, count=1)
    side("Category", sp["category"]); side("Employment Type", sp["employment_label"]); side("Salary", sal_label)
    side("Work Mode", "On-Site"); side("Job Type", sp["job_type"] + (" Contract" if sp["job_type"] == "Subcontracting" else ""))
    side("Target Location", sp["target_location"])

    # article
    def section(t, inner, alt=False, sid=None):
        cls = "stack gap-07 job-section-alt" if alt else "stack gap-07"
        return f'<div class="{cls}" data-gsap-scroll="stagger"{f" id={chr(34)}{sid}{chr(34)}" if sid else ""}><h2 class="heading-h4">{E(t)}</h2><div class="w-richtext">{inner}</div></div>'
    a0 = s.index('<div class="cms-article">') + len('<div class="cms-article">')
    a1 = s.index('<div class="stack gap-07" data-gsap-scroll="stagger"><div class="job-share-row">')
    buttons = re.search(r'<div class="buttons".*?</a></div>', s[a0:a1], re.S).group(0)
    links = " · ".join(f'<a href="{h}">{E(t)}</a>' for h, t in sp.get("extra_links", []))
    parts = [f'<div class="stack gap-07" data-gsap-scroll="fade"><div class="heading-h5">{E(title)} — {E(city_full)}</div></div>',
             f"<!-- Internal reference (private, not displayed): {sp['ref']} -->",
             section("About the Role", "".join(p(x) for x in sp["about"]), sid="about-role"),
             section("Key Responsibilities", ul(sp["responsibilities"]), sid="key-responsibilities"),
             section("Requirements", ul(sp["requirements"]), alt=True, sid="requirements"),
             section("What’s on Offer", ul(sp["offer"]), alt=True, sid="whats-on-offer"),
             section("Skills Required", ul(sp["skills"]))]
    if sp.get("preferred"):
        parts.append(section("Preferred Qualifications", ul(sp["preferred"]), alt=True))
    if sp.get("languages"):
        parts.append(section("Languages Required", ul(sp["languages"])))
    if sp.get("contract"):
        parts.append(section("Contract Type", p(sp["contract"]), alt=True))
    parts += [section("About the Company", p(sp["company"])),
              section("Location", f'<p id="neighbourhood-desc">{E(sp["location_text"])}</p>', alt=True),
              section("About Outreach Recruitment", p("Outreach Recruitment Ltd is a Malta-based recruitment agency connecting employers with qualified local and international talent across hospitality, retail, finance, technology, healthcare, construction, engineering, maritime, and other industries.")),
              f'<div class="stack gap-07" data-gsap-scroll="stagger" id="how-to-apply"><h2 class="heading-h4">How To Apply</h2><div class="w-richtext">{p(sp["howto"])}'
              + (f"<p>Browse more roles: {links}</p>" if links else "") + f"{buttons}</div></div>"]
    s = s[:a0] + "".join(parts) + s[a1:]

    # FAQ
    f0 = s.index('<div class="faq-list"'); f0e = s.index(">", f0) + 1
    items = re.findall(r'<div class="faq-item">.*?</p></div></div></div>', s[f0:], re.S)
    tpl = items[0]
    new_items = "".join(
        re.sub(r'(<h3 class="text-large strong">).*?(</h3>)', lambda m, q=q: m.group(1) + E(q) + m.group(2),
               re.sub(r'(<p class="text-medium">).*?(</p>)', lambda m, a=a: m.group(1) + E(a) + m.group(2), tpl, flags=re.S), flags=re.S)
        for q, a in sp["faq"])
    last = s.index(items[-1], f0) + len(items[-1])
    s = s[:f0e] + new_items + s[last:]

    # leftovers outside structured parts
    s = s.replace(old_uuid, sp["uuid"]).replace(T_REF, sp["ref"])
    s = re.sub(r"(wa\.me/\?text=)[^\"]*?(%20-%20https)", lambda m: m.group(1) + quote(f"{title} role in {city_full}") + m.group(2), s)
    s = s.replace(T_SLUG, slug).replace(T_TITLE, title)
    for tc in (T_CITY, T_CITY.replace("'", "&#x27;")):
        s = s.replace(f"{tc}, Malta", E(city_full) if "&#" in tc else city_full).replace(tc, E(city) if "&#" in tc else city)

    # similar jobs: open jobs of the same category
    reg = json.loads((ROOT / "tools" / "jobs_registry.json").read_text(encoding="utf-8"))
    pool = [j for j in sorted(reg, key=lambda j: j.get("date", ""), reverse=True)
            if j.get("category") == sp["category"] and j.get("status", "") not in ("closed", "expired")
            and j["slug"] != slug and "Malta" in j.get("location", "")]
    for card, job in zip(SJL.CARD_RE.findall(s), pool):
        s = s.replace(card, SJL.fill_card(card, job), 1)
    s = re.sub(r"Similar Jobs in [^<]+<", f"Similar Jobs in {E(sp['category'])}<", s)

    core = s[s.index("<head"):s.index("<nav")] + s[s.index("<main"):s.index("</main>")]
    core = re.sub(r'<div[^>]*id="similar-jobs".*?(?=</section>)', " ", core, flags=re.S)
    leaks = [b for b in (T_TITLE, T_SLUG, T_CITY, T_CITY.replace("'", "&#x27;"), "HOGM", old_uuid, "Hotel%20General",
                         "52,000", "55,000", "Hospitality Jobs in Malta", "</svg>Hospitality<")
             if b in core and b.lower() not in json.dumps(sp, ensure_ascii=False).lower()
             and b != f"</svg>{sp['category']}<"]  # the job's own category chip is not a leftover
    if leaks:
        raise SystemExit(f"Template leftovers found: {leaks}")
    expected_apply_url = sp.get("apply_url", f"{ATS}/jobs/{sp['uuid']}/apply")
    app_template = re.search(r'<template id="job-apply-frame-template">(.*?)</template>', s, re.S)
    app_iframe = re.search(r"<iframe\b[^>]*>", app_template.group(1), re.S) if app_template else None
    app_attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', app_iframe.group(0))) if app_iframe else {}
    if 'id="job-apply-panel"' not in s or 'data-job-apply-trigger' not in s or not app_iframe:
        raise SystemExit("Generated page is missing the inline application panel or Apply controls")
    if app_attrs.get("data-src") != expected_apply_url or "src" in app_attrs:
        raise SystemExit("Generated application iframe does not use this job's lazy-loaded ATS apply URL")
    if html.unescape(app_attrs.get("title", "")) != f"Apply for {title}":
        raise SystemExit("Generated application iframe title does not match this job")
    required_assets = (
        "job-eligibility-gate.css",
        "job-alert-launcher.css",
        "job-alert-focus.css",
        "job-alert-subscribe.js",
        "job-alert-after-apply.js",
        "job-eligibility-gate.js",
    )
    missing_assets = [
        asset for asset in required_assets
        if not re.search(rf'(?:href|src)="/assets/{re.escape(asset)}\?v=[^"]+"', s)
    ]
    if missing_assets:
        raise SystemExit("Generated page is missing application assets: " + ", ".join(missing_assets))
    return s


def publish(sp: dict) -> None:
    from ats_facts import parse_job_page, save_snapshot
    from daily_job_sync import fetch
    status, body = fetch(f"{ATS}/jobs/{sp['uuid']}")
    if status == 200:
        save_snapshot(parse_job_page(sp["uuid"], body))
    path = ROOT / "tools" / "jobs_registry.json"
    reg = json.loads(path.read_text(encoding="utf-8"))
    reg = [j for j in reg if sp["uuid"] not in j.get("apply_url", "") or j.get("status") in ("closed", "expired")]
    entry = {"slug": sp["slug"], "title": sp["title"], "category": sp["category"],
             "location": sp.get("registry_location", sp["city_full"]), "location_slug": sp.get("registry_location", sp["city_full"]).lower(),
             "employment_type": "Full-Time" if "FULL_TIME" in sp["employment_types"] else "Part-Time", "work_mode": "On-Site",
             "date": sp["date_posted"],
             "apply_url": f"{ATS}/jobs/{sp['uuid']}/apply", "keywords": sp.get("keywords", ""), "featured": True,
             "lastmod": date.today().isoformat()}
    if sp.get("application_deadline"):
        entry["application_deadline"] = sp["application_deadline"]
    if sp.get("salary"):
        entry["salary"] = sp["salary"]["label"]
    if sp["job_type"] == "Subcontracting":
        entry["job_type"] = "Subcontracting"
    reg.insert(0, entry)
    path.write_text(json.dumps(reg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    page = build(spec)
    (ROOT / "jobs" / spec["slug"]).mkdir(exist_ok=True)
    (ROOT / "jobs" / spec["slug"] / "index.html").write_text(page, encoding="utf-8")
    (ROOT / "jobs" / f"{spec['slug']}.html").write_text(page, encoding="utf-8")
    print(f"built jobs/{spec['slug']}/ ({len(page):,} bytes)")
    if "--publish" in sys.argv:
        publish(spec)
        print("registry entry + fact sheet saved")
