#!/usr/bin/env python3
"""Jobs in Malta ranking campaign: one supporting article draft per run (Tue/Wed/Thu/Sat).

Goal of the campaign: https://outreachrecruitment.net/jobs/ ranks on page 1 for "jobs in Malta".
Each article targets a related long-tail keyword (never the head term) and passes authority to
/jobs/ through internal links:
  * "jobs in Malta" -> /jobs/ in the first paragraphs, and again in the conclusion
  * the matching sector page (Hub in the topic notes)
  * "Current openings": 3-5 live jobs from tools/jobs_registry.json matching the topic
Picks the next approved topic of the campaign (highest priority = plan order), asks the existing
generate-seo-content Edge Function to write it, and saves a "review" draft (Articles → Jobs in
Malta – Ranking tab of /admin/seo). Never publishes. At most one draft per day (UTC).

Runs from .github/workflows/jobs-in-malta-campaign.yml.
"""
from __future__ import annotations

import json
import os
import re
import sys
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
CAMPAIGN_ID = "a9bb82ec-ae8f-4c34-ace2-d04a2d4141a4"  # seo_campaigns "Jobs in Malta – Ranking Campaign"
SITE = "https://outreachrecruitment.net"
JOBS = f"{SITE}/jobs/"
JOB_NAME = "Jobs in Malta ranking draft"
RULES = """Jobs in Malta campaign rules (follow strictly):
- Audience: people living in Malta and Europeans (EU/EEA/Swiss) who want to move to Malta for work. Write for job seekers, not employers. Practical, specific, friendly, no hype.
- Internal links: in the first two paragraphs link to https://outreachrecruitment.net/jobs/ with the exact anchor text "jobs in Malta". Link to it again in the ## Conclusion with a natural anchor such as "browse all current jobs in Malta". Also link once to the Hub page given in the brief with a descriptive anchor.
- Do not make "jobs in Malta" the main topic or the H1: focus on the keyword in the brief so this article supports the /jobs/ page instead of competing with it.
- Facts: no invented salaries, statistics, employer names, laws, certificates or fees. Do NOT state the minimum wage, tax rates, bonus amounts, leave days or any legal figure unless the topic is specifically about it; instead say which official body publishes the current figure (DIER for minimum wage, leave and bonuses; MTCA for tax) and link its homepage. Salary ranges only as broad ranges that say pay varies by employer, role and experience.
- Only link to homepages of official sources (e.g. https://dier.gov.mt/), never invent deeper URLs.
- Outreach Recruitment's job board has no candidate accounts or profiles: readers open a job and apply online through that job's Apply button.
- Work rights: EU/EEA/Swiss citizens do not need a work permit for Malta but register their residence with Identità. Non-EU nationals need a Single Permit applied for with an employer. Never promise jobs, permits, visas or outcomes.
- Use correct names: Jobsplus (Malta's public employment service), DIER (Department for Industrial and Employment Relations), MTCA (Malta Tax and Customs Administration), Identità, NSO (National Statistics Office), EURES.
- Official sources to prefer: https://jobsplus.gov.mt/, https://dier.gov.mt/, https://identita.gov.mt/, https://mtca.gov.mt/, https://nso.gov.mt/, https://eures.europa.eu/.
- Do not write a list of current vacancies yourself; a "Current openings" section with live jobs is added automatically."""


def env(name: str) -> str:
    v = os.environ.get(name, "").strip()
    if not v:
        print(f"::warning::{name} is not set; nothing to do.", file=sys.stderr)
        sys.exit(0)
    return v


URL, KEY = env("SUPABASE_URL").rstrip("/"), env("SUPABASE_SERVICE_ROLE_KEY")


def call(method: str, url: str, body=None, timeout=60):
    data = json.dumps(body).encode() if body is not None else None
    req = Request(url, data=data, method=method, headers={
        "apikey": KEY, "Authorization": f"Bearer {KEY}", "Content-Type": "application/json",
        "Prefer": "return=representation"})
    try:
        with urlopen(req, timeout=timeout) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except HTTPError as e:
        raise RuntimeError(f"{method} {url.split('?')[0]} -> {e.code}: {e.read().decode()[:400]}") from None


def rest(method: str, path: str, body=None):
    return call(method, f"{URL}/rest/v1/{path}", body)


def log(status: str, message: str, article_id=None):
    try:
        rest("POST", "seo_automation_logs", {"job_name": JOB_NAME, "status": status, "message": message[:900],
             "article_id": article_id, "ended_at": datetime.now(timezone.utc).isoformat()})
    except Exception as exc:
        print(f"warning: could not write log: {exc}", file=sys.stderr)


def note(notes: str, field: str) -> str:
    m = re.search(rf"^{field}:\s*(.+)$", notes or "", re.M)
    v = m.group(1).strip() if m else ""
    return "" if v == "-" else v


def unique_slug(slug: str) -> str:
    slug = re.sub(r"[^a-z0-9-]+", "-", slug.lower()).strip("-")[:90] or "jobs-in-malta-guide"
    base, n = slug, 2
    while rest("GET", f"seo_articles?select=id&slug=eq.{quote(slug)}&limit=1") or (ROOT / slug).exists():
        slug, n = f"{base}-{n}", n + 1
    return slug


def open_jobs(categories: list[str], keywords: list[str], limit: int = 5) -> list[dict]:
    """Live jobs for the "Current openings" section, newest first; falls back to the newest jobs."""
    today = date.today().isoformat()
    jobs = [j for j in json.loads((ROOT / "tools" / "jobs_registry.json").read_text())
            if str(j.get("status") or "active").lower() not in ("closed", "expired") and (j.get("valid_through") or "9999") >= today]
    jobs.sort(key=lambda j: str(j.get("date") or ""), reverse=True)
    kw = [k.lower() for k in keywords]
    by_cat = [j for j in jobs if j.get("category") in categories]
    by_kw = [j for j in jobs if j not in by_cat and any(k in f"{j['title']} {j.get('location', '')}".lower() for k in kw)]
    match = by_cat + by_kw
    picked = match[:limit]
    if len(picked) < 3:
        picked += [j for j in jobs if j not in picked][: 3 - len(picked)]
    return picked


def openings_section(jobs: list[dict], hub: str) -> str:
    lines = ["## Current openings at Outreach Recruitment", "",
             "These roles were open on our job board when this guide was written. Each link shows the full description and how to apply:", ""]
    for j in jobs:
        facts = " · ".join(x for x in (j.get("location"), j.get("employment_type"), j.get("salary")) if x)
        lines.append(f"- [{j['title']}]({JOBS}{j['slug']}/) — {facts}")
    more = f" or see the [sector page]({hub})" if hub and hub != JOBS else ""
    lines += ["", f"New roles are added every week: [browse all current jobs in Malta]({JOBS}){more}.", ""]
    return "\n".join(lines)


def tidy_body(body: str, keyword: str, hub: str, jobs: list[dict]) -> str:
    if "\\n" in body and body.count("\\n") >= body.count("\n"):
        body = body.replace("\\r\\n", "\n").replace("\\n", "\n").replace('\\"', '"')
    # The AI sometimes writes its own (empty) openings section: drop it, ours is added below.
    body = re.sub(r"^##\s+[^\n]*current openings[^\n]*\n.*?(?=^##\s|\Z)", "", body, flags=re.S | re.M | re.I)
    body = check_links(body)
    body = re.sub(r"\]\(https://outreachrecruitment\.net/jobs\)", f"]({JOBS})", body)
    # 1) "jobs in Malta" -> /jobs/ near the top (first two paragraphs after the answer box).
    head, _, rest_ = body.partition("\n## ")
    if f"]({JOBS})" not in head:
        m = re.search(r"(?<![\[\w])jobs in Malta(?![\w\]])", head, re.I)
        if m:
            head = head[:m.start()] + f"[{m.group(0)}]({JOBS})" + head[m.end():]
        else:
            head = head.rstrip() + f"\n\nLooking for work right now? See the latest [jobs in Malta]({JOBS}) on our job board.\n"
        body = head + ("\n## " + rest_ if rest_ else "")
    # 2) Sector hub link.
    if hub and hub != JOBS and hub.rstrip("/") not in body:
        body = re.sub(r"(\n## (?!Conclusion)[^\n]+\n)", rf"\1\nSee also our [{keyword.replace(' in malta', '')} page]({hub}) for an overview of this sector.\n", body, count=1)
    # 3) Current openings before the conclusion (or FAQ, or the end).
    section = openings_section(jobs, hub)
    m = re.search(r"^##\s+(Conclusion|Frequently asked questions|FAQ)", body, re.M | re.I)
    body = body[:m.start()] + section + "\n" + body[m.start():] if m else body.rstrip() + "\n\n" + section
    # 4) Conclusion links back to /jobs/.
    m = re.search(r"^##\s+Conclusion.*?(?=^##\s|\Z)", body, re.S | re.M)
    if m and JOBS not in m.group(0):
        linked = re.sub(r"(?<![\[\w])(browse all current jobs in Malta|jobs in Malta)(?![\w\]])", rf"[\1]({JOBS})", m.group(0), count=1, flags=re.I)
        if linked != m.group(0):
            body = body[:m.start()] + linked + body[m.end():]
            m = None
    if m and JOBS not in m.group(0):
        cta = f"\n\nWhen you are ready, [browse all current jobs in Malta]({JOBS}) and apply online in a few minutes."
        body = body[:m.end()].rstrip() + cta + "\n\n" + body[m.end():].lstrip()
    return body.strip() + "\n"


BROKEN: list[str] = []
UNVERIFIED: list[str] = []


def check_links(body: str) -> str:
    """Unlink external URLs that do not open (the AI sometimes invents deep links)."""
    def ok(url: str) -> bool | None:
        """True = opens, False = broken, None = site blocks checks (403/429): cannot tell."""
        for method in ("HEAD", "GET"):
            try:
                with urlopen(Request(url, method=method, headers={"User-Agent": "Mozilla/5.0 (link check)"}), timeout=15) as r:
                    if r.status < 400:
                        return True
            except HTTPError as e:
                if e.code in (401, 403, 405, 429, 503):
                    return None
            except Exception:
                continue
        return False
    cache: dict[str, bool | None] = {}

    def fix(m: re.Match) -> str:
        text, url = m.group(1), m.group(2)
        if url.startswith("/"):
            return fix_relative(text, url)
        if url.startswith(SITE) or not url.startswith("http"):
            return m.group(0)
        if url not in cache:
            cache[url] = ok(url)
        if cache[url] is None and re.sub(r"^https?://[^/]+", "", url).strip("/"):
            UNVERIFIED.append(url)  # deep link on a site that blocks checks: a human must open it
        if cache[url] is not False:
            return m.group(0)
        BROKEN.append(url)
        return text
    return re.sub(r"\[([^\]]+)\]\(((?:https?://|/)[^)\s]*)\)", fix, body)


OFFICIAL = {"identita": "https://identita.gov.mt/", "dier": "https://dier.gov.mt/", "jobsplus": "https://jobsplus.gov.mt/",
            "mtca": "https://mtca.gov.mt/", "cfr": "https://mtca.gov.mt/", "nso": "https://nso.gov.mt/", "eures": "https://eures.europa.eu/"}


def fix_relative(text: str, path: str) -> str:
    """The AI sometimes writes /identita or /dier: point to the official site, or keep real site pages."""
    clean = path.split("#")[0].split("?")[0].strip("/")
    key = re.sub(r"[^a-z]", "", clean.lower())
    if key in OFFICIAL:
        return f"[{text}]({OFFICIAL[key]})"
    if clean == "" or (ROOT / clean / "index.html").exists() or (ROOT / f"{clean}.html").exists() or (ROOT / clean).is_file():
        return f"[{text}]({SITE}/{clean}{'/' if (ROOT / clean / 'index.html').exists() else ''})"
    BROKEN.append(path)
    return text


def review_flags(body: str) -> list[str]:
    """Sentences a human must verify before publishing."""
    flags = [f"Removed a link that does not open: {u}" for u in BROKEN]
    flags += [f"Open this link and check it is the right page (the site blocks automatic checks): {u}" for u in UNVERIFIED]
    for sent in re.split(r"(?<=[.!?])\s+|\n", body):
        s2 = sent.strip()
        if not s2 or s2.startswith("- [") or "](https://outreachrecruitment.net/jobs/" in s2:
            continue
        if re.search(r"€\s?\d|\d\s?(?:euro|EUR)\b|minimum wage|per cent|\d+\s?%|IELTS|\bNVQ\b|create (?:a|your) profile|register on outreach|licen[cs]e|licensing|within \d+ days|\bNEBOSH\b|\bIOSH\b", s2, re.I):
            flags.append(f"Check: {s2[:220]}")
    return flags[:15]


def main() -> int:
    camp = (rest("GET", f"seo_campaigns?select=*&id=eq.{CAMPAIGN_ID}") or [None])[0]
    if not camp or camp.get("status") != "active":
        print("Jobs in Malta ranking campaign is not active; skipping.")
        return 0
    today = datetime.now(timezone.utc).date().isoformat()
    if os.environ.get("FORCE") != "1" and rest("GET", f"seo_articles?select=id&campaign_id=eq.{CAMPAIGN_ID}&created_at=gte.{today}T00:00:00Z&limit=1"):
        print("Today's draft already exists.")
        return 0
    topics = rest("GET", f"seo_topics?select=*&campaign_id=eq.{CAMPAIGN_ID}&status=eq.approved"
                         "&order=priority.desc,created_at.asc&limit=1") or []
    if not topics:
        log("skipped", "No approved topics left in the Jobs in Malta ranking campaign - add more in Keywords & Topics.")
        print("No approved topics left.")
        return 0
    t = topics[0]
    notes = t.get("notes") or ""
    hub = note(notes, "Hub") or JOBS
    cats = [c.strip() for c in note(notes, "Job categories").split(";") if c.strip()]
    kws = [k.strip() for k in note(notes, "Job keywords").split(";") if k.strip()]
    brief = (f"{t['suggested_title']}\n\nAudience: {note(notes, 'Audience')}\nWhat to cover: {note(notes, 'Focus')}\n"
             f"Sector page to link: {hub}\nCampaign objective: {camp.get('objective') or ''}\n\n{RULES}")
    content = call("POST", f"{URL}/functions/v1/generate-seo-content", {
        "action": "article", "title": brief, "keyword": t["keyword"], "tone": "professional",
        "language": camp.get("language") or "English", "target_words": camp.get("target_words") or 1600}, timeout=180)
    if not content or content.get("error"):
        raise RuntimeError(f"Generator error: {content and content.get('error')}")
    body = content.get("body") or ""
    if "### Practical action" in body or "requires careful research, a relevant application" in body or len(body.split()) < 400:
        log("failed", f"AI providers unavailable or draft too short; no draft created for '{t['keyword']}'. Will retry next run.")
        print("Generator returned the offline fallback; no draft saved.")
        return 1
    jobs = open_jobs(cats, kws)
    final_body = tidy_body(body, t["keyword"], hub, jobs)
    flags = review_flags(final_body)
    title = (content.get("title") or t["suggested_title"]).split("\n")[0].strip()
    img = note(notes, "Image") or "/assets/blog-featured/best-industries-hiring-in-malta.png"
    links = [JOBS] + ([hub] if hub != JOBS else []) + [f"{JOBS}{j['slug']}/" for j in jobs]
    row = {k: content.get(k) for k in ("excerpt", "seo_title", "meta_description", "faqs", "suggested_image_prompt") if content.get(k) is not None}
    row.update({
        "title": title, "slug": unique_slug(content.get("slug") or t["keyword"]),
        "body": final_body, "social_copy": content.get("social_posts") or {},
        "internal_links": links + [u for u in (content.get("internal_links") or []) if isinstance(u, str) and u not in links],
        "focus_keyword": t["keyword"], "topic_id": t["id"], "service_id": t.get("service_id") or camp.get("service_id"),
        "campaign_id": CAMPAIGN_ID, "category": "Jobs in Malta", "status": "review", "language": "English",
        "author_name": camp.get("author_name") or "Outreach Recruitment", "template_style": "editorial",
        "indexable": True, "featured_image_url": SITE + img, "featured_image_alt": f"{t['keyword'].capitalize()} - Outreach Recruitment",
        "auto_selected": False,
        "quality_notes": f"Jobs in Malta ranking draft ({note(notes, 'Slot')}, {today}). Links to /jobs/ and lists {len(jobs)} live jobs. "
                         "Replace the image if you have a better one, complete the review and click Publish now."
                         + ("\n\nFIX BEFORE PUBLISHING (verify against the official source or delete):\n- " + "\n- ".join(flags) if flags else ""),
    })
    art = rest("POST", "seo_articles", row)[0]
    rest("PATCH", f"seo_topics?id=eq.{t['id']}", {"status": "drafted", "updated_at": datetime.now(timezone.utc).isoformat()})
    log("success", f"Draft ready for review: {title} (/{art['slug']}/)", art["id"])
    print(json.dumps({"created": art["id"], "slug": art["slug"], "keyword": t["keyword"], "jobs": len(jobs)}))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        log("failed", str(exc))
        print(f"error: {exc}", file=sys.stderr)
        sys.exit(1)
