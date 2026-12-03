#!/usr/bin/env python3
"""Build hand-picked job list pages (/jobs/<slug>/) from the /jobs/ page template.

Config: tools/job_collections.json — slug, title, h1, subtitle, description and the job slugs
to show. The page is a copy of jobs/index.html with the grid, counts, filters and SEO tags
rewritten for those jobs only. Closed jobs are left out, so the page follows the daily sync.
Pages are noindex, follow (self canonical, not in the sitemap) so they never compete with /jobs/ for
"jobs in Malta". update_jobs_listing.py calls build_all() after rebuilding /jobs/.

Usage: python3 tools/build_job_collections.py
"""
from __future__ import annotations

import json
import re
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import update_jobs_listing as ujl  # noqa: E402

CONFIG = ROOT / "tools" / "job_collections.json"
GRID_OPEN = '<div class="opening-jobs-grid" id="opening-jobs-grid">'


def replace_grid(html: str, cards: str) -> str:
    start = html.find(GRID_OPEN)
    if start < 0:
        raise RuntimeError("opening-jobs-grid not found in jobs/index.html")
    content_start = start + len(GRID_OPEN)
    depth, i, end = 1, content_start, content_start
    while i < len(html) and depth > 0:
        nxt_open, nxt_close = html.find("<div", i), html.find("</div>", i)
        if nxt_close < 0:
            break
        if 0 <= nxt_open < nxt_close:
            depth, i = depth + 1, nxt_open + 4
        else:
            depth -= 1
            if depth == 0:
                end = nxt_close
            i = nxt_close + 6
    return html[:content_start] + cards + html[end:]


def sub1(pattern: str, repl: str, html: str, what: str, flags=0) -> str:
    out, n = re.subn(pattern, lambda m: m.expand(repl), html, count=1, flags=flags)
    if not n:
        raise RuntimeError(f"{what} not found in jobs/index.html template")
    return out


def build(col: dict, template: str, by_slug: dict[str, dict]) -> str:
    jobs = [by_slug[s] for s in col["jobs"] if s in by_slug and not ujl.is_closed(by_slug[s])]
    n = len(jobs)
    fill = lambda s: s.replace("{n}", str(n)).replace("{jobs_word}", "job" if n == 1 else "jobs")
    url = f"https://outreachrecruitment.net/jobs/{col['slug']}/"
    title, desc = escape(fill(col["title"])), escape(fill(col["description"]), quote=True)

    html = replace_grid(template, "".join(ujl.jobs_page_card(j) for j in jobs))
    html = sub1(r"<title>.*?</title>", f"<title>{title} | Outreach Recruitment</title>", html, "title", re.S)
    html = sub1(r'<meta content="[^"]*" name="description"/>', f'<meta content="{desc}" name="description"/>', html, "description")
    html = sub1(r'<link href="https://outreachrecruitment.net/jobs/" rel="canonical"/>', f'<link href="{url}" rel="canonical"/>', html, "canonical")
    html = re.sub(r'<meta content="[^"]*" name="robots"/>|<meta name="robots" content="[^"]*"/>', "", html)
    html = html.replace("</title>", '</title><meta name="robots" content="noindex, follow"/>', 1)
    html = sub1(r'<meta content="[^"]*" property="og:title"/>', f'<meta content="{title}" property="og:title"/>', html, "og:title")
    html = sub1(r'<meta content="[^"]*" property="og:description"/>', f'<meta content="{desc}" property="og:description"/>', html, "og:description")
    html = sub1(r'<meta content="[^"]*" property="og:url"/>', f'<meta content="{url}" property="og:url"/>', html, "og:url")
    html = re.sub(r'<meta content="[^"]*" (?:name|property)="twitter:(?:title|description)"/>', "", html)
    html = sub1(r'(<h1 class="heading-h1">).*?(</h1>)', rf'\g<1>{escape(fill(col["h1"]))}\g<2>', html, "h1", re.S)
    html = sub1(r'(<h2\b[^>]*>)Browse\s+\d+\+?\s+current job vacancies in Malta[^<]*(</h2>)',
                rf'\g<1>{escape(fill(col["subtitle"]))}\g<2>', html, "subtitle h2", re.I)
    # Counters and tabs
    word, role = ("job", "role") if n == 1 else ("jobs", "roles")
    html = re.sub(r'(<div class="opening-results-summary"[^>]*>)Showing \d+ jobs?(</div>)', rf'\g<1>Showing {n} {word}\2', html, count=1)
    html = re.sub(r'(<div class="opening-board-count">)\d+ roles? available(</div>)', rf'\g<1>{n} {role} available\2', html, count=1)
    html = re.sub(r'(<span id="or-open-pos-num">)\+?\d+ Open Positions(</span>)', rf'\g<1>+{n} Open Positions\2', html, count=1)
    featured = min(sum(1 for j in jobs if j.get("featured")), ujl.FEATURED_DISPLAY_LIMIT)
    html = re.sub(r'(data-opening-tab="featured"[^>]*>Featured <span>)\d+(</span>)', rf'\g<1>{featured}\2', html, count=1)
    html = re.sub(r'(data-opening-tab="latest"[^>]*>Latest <span>)\d+(</span>)', rf'\g<1>{n}\2', html, count=1)
    html = re.sub(r'(data-opening-tab="all"[^>]*>Open positions <span>)\d+(</span>)', rf'\g<1>{n}\2', html, count=1)
    # Filters list only what is on this page
    cats = sorted({j["category"] for j in jobs})
    opts = '<option value="">Choose...</option>' + "".join(f'<option value="{escape(c, quote=True)}">{escape(c)}</option>' for c in cats)
    html = re.sub(r'(<select class="text-field opening-filter-input" id="opening-category">).*?(</select>)', rf'\g<1>{opts}\2', html, count=1, flags=re.S)
    cities = sorted({j["location_slug"].split(",")[0].strip().title() for j in jobs})
    opts = '<option value="">Choose...</option>' + "".join(f'<option value="{c.lower()}">{c}, Malta</option>' for c in cities)
    html = re.sub(r'(<select class="text-field opening-filter-input" id="opening-location">).*?(</select>)', rf'\g<1>{opts}\2', html, count=1, flags=re.S)
    # Category chips: keep "All" + this page's categories (the others would show nothing here)
    html = re.sub(r'<a class="opening-cat-chip" href="/jobs/\?category=[^"]*" data-opening-chip="([^"]*)">[^<]*</a>\s*',
                  lambda m: m.group(0) if m.group(1).replace("&amp;", "&") in cats else "", html)
    return html, n


def build_all() -> None:
    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    template = (ROOT / "jobs" / "index.html").read_text(encoding="utf-8")
    by_slug = {j["slug"]: j for j in ujl.load_jobs()}
    for col in cfg["collections"]:
        missing = [s for s in col["jobs"] if s not in by_slug]
        html, n = build(col, template, by_slug)
        out = ROOT / "jobs" / col["slug"] / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html, encoding="utf-8")
        flat = ROOT / "jobs" / f"{col['slug']}.html"  # GitHub Pages serves a flat file over the folder
        if flat.exists():
            flat.unlink()
        print(f"  jobs/{col['slug']}/ — {n} open job(s)" + (f" · unknown slugs: {missing}" if missing else ""))


if __name__ == "__main__":
    build_all()
