#!/usr/bin/env python3
"""Sector hubs: one URL each, with a trailing slash (https://outreachrecruitment.net/<hub>/).

Plan "Jobs in Malta ranking", Week 1: self-canonical + trailing slash on every sector hub.

GitHub Pages serves /<hub> from <hub>.html and /<hub>/ from <hub>/index.html. The automations
(sync_job_listings.py, update_construction_hub.py, …) keep the job cards in <hub>.html up to date,
so that file stays the source. For every hub this script:
  * sets ONE canonical, og:url and the JSON-LD url/@id/breadcrumb to https://outreachrecruitment.net/<hub>/
  * copies the page to <hub>/index.html, so /<hub>/ serves the same, current page (200)
    (marine: <hub>.html is already a redirect stub to /<hub>/, so the folder page is the source)
  * points every internal link and the sitemaps at /<hub>/ (same rule as fix_jobs_hub_trailing_slash.py:
    only an exact /<hub> followed by a quote, '<', '#', '?', ')' or whitespace changes)

Idempotent: daily_job_sync.py runs it after the listings update. Usage: python3 tools/fix_hub_canonicals.py [--dry]
Returns the set of changed files (relative paths) from run().
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://outreachrecruitment.net"
HUBS = ["construction", "customer-service", "engineering", "finance", "hospitality", "insurance", "it",
        "manufacturing", "marine", "retail", "sales", "subcontracting"]
SLUGS = [f"{h}-jobs-in-malta" for h in HUBS]
# Hubs served ONLY from <hub>/index.html: no <hub>.html file, so GitHub Pages answers /<hub> with one 301 to
# /<hub>/ (query string kept) instead of a second 200 copy. If an automation writes <hub>.html again, its
# content becomes the folder page and the flat file is removed. (Day 3 technical SEO, 2026-12-22)
FOLDER_ONLY = {"hospitality-jobs-in-malta", "manufacturing-jobs-in-malta", "construction-jobs-in-malta"}
HTML_LINK_PAT = re.compile(r'(?<=["\'>(])((?:https://outreachrecruitment\.net)?/(?:' + "|".join(map(re.escape, sorted(FOLDER_ONLY))) + r'))\.html(?=["\'<#?)\s])')
SKIP = {"node_modules", ".git", "reports", "admin", "src", "supabase", "tools", "JOBS IN MALTA RANKING"}
LINK_PAT = re.compile(r'(?<=["\'>(])((?:https://outreachrecruitment\.net)?/(?:' + "|".join(map(re.escape, SLUGS)) + r'))(?=["\'<#?)\s])')
CANON_RE = re.compile(r'<link\b(?=[^>]*\brel=["\']canonical["\'])[^>]*>\s*', re.I)


def is_stub(text: str) -> bool:
    return len(text) < 4000 and 'http-equiv="refresh"' in text


def fix_page(text: str, slug: str) -> str:
    url = f"{SITE}/{slug}/"
    text = LINK_PAT.sub(r"\1/", text)  # og:url, JSON-LD, breadcrumbs, links to this and other hubs
    text = CANON_RE.sub("", text)
    tag = f'<link href="{url}" rel="canonical"/>'
    if "</title>" in text:
        text = text.replace("</title>", "</title>\n" + tag, 1)
    else:
        text = text.replace("</head>", tag + "\n</head>", 1)
    if not re.search(r'property="og:url"|og:url"', text):
        text = text.replace(tag, tag + f'\n<meta content="{url}" property="og:url"/>', 1)
    return text


def write(p: Path, text: str, changed: set[str], dry: bool) -> None:
    old = p.read_text(encoding="utf-8", errors="surrogateescape") if p.exists() else None
    if old != text:
        changed.add(str(p.relative_to(ROOT)))
        if not dry:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(text, encoding="utf-8", errors="surrogateescape")


def run(dry: bool = False) -> set[str]:
    changed = run_once(dry)
    if not dry:  # a page fixed late in the first pass can feed a hub copied earlier: one more pass settles it
        changed |= run_once(dry)
    return changed


def run_once(dry: bool = False) -> set[str]:
    changed: set[str] = set()
    for slug in SLUGS:
        flat, folder = ROOT / f"{slug}.html", ROOT / slug / "index.html"
        flat_text = flat.read_text(encoding="utf-8", errors="surrogateescape") if flat.exists() else ""
        if slug in FOLDER_ONLY:
            src = flat_text if flat_text and not is_stub(flat_text) else (
                folder.read_text(encoding="utf-8", errors="surrogateescape") if folder.exists() else "")
            if src:
                write(folder, fix_page(src, slug), changed, dry)
            if flat.exists():
                changed.add(str(flat.relative_to(ROOT)))
                if not dry:
                    flat.unlink()
            continue
        if flat_text and not is_stub(flat_text):
            page = fix_page(flat_text, slug)
            write(flat, page, changed, dry)
            write(folder, page, changed, dry)
        elif folder.exists():  # source is the folder page; the flat file redirects to /<slug>/
            page = fix_page(folder.read_text(encoding="utf-8", errors="surrogateescape"), slug)
            write(folder, page, changed, dry)
            if flat_text:
                write(flat, LINK_PAT.sub(r"\1/", flat_text), changed, dry)
    hub_files = {f"{s}.html" for s in SLUGS} | {f"{s}/index.html" for s in SLUGS}
    for p in ROOT.rglob("*"):
        if p.suffix not in (".html", ".xml", ".txt") or not p.is_file():
            continue
        rel = p.relative_to(ROOT)
        if SKIP & set(rel.parts) or str(rel) in hub_files:
            continue
        text = p.read_text(encoding="utf-8", errors="surrogateescape")
        new = LINK_PAT.sub(r"\1/", HTML_LINK_PAT.sub(r"\1/", text))
        if new != text:
            write(p, new, changed, dry)
    return changed


def main() -> int:
    dry = "--dry" in sys.argv
    changed = run(dry)
    print(f"sector hubs: {len(changed)} file(s) {'would change' if dry else 'updated'} (canonical + trailing slash)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
