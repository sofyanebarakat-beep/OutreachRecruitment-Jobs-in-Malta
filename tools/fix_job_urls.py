#!/usr/bin/env python3
"""
fix_job_urls.py — one address per job page, the one GitHub Pages really serves.

  jobs/<slug>.html exists      -> /jobs/<slug>    (200)
  only jobs/<slug>/index.html  -> /jobs/<slug>/   (/jobs/<slug> is a 301 redirect)

  * Job pages: canonical, og:url and JSON-LD use that address (never a redirecting one).
  * Listing pages (/jobs/, homepage, sector hubs): job links and ItemList URLs use it too.

No page address changes; only the references to it. The sitemap is written by update_jobs_listing.py.
Idempotent: daily_job_sync.py runs it after the listings update. Usage: python3 tools/fix_job_urls.py [--dry]
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from google_indexing_api import BASE_URL, job_page_path, job_page_url  # noqa: E402

LINK_RE = re.compile(r'href="(?:' + re.escape(BASE_URL) + r')?/jobs/([a-z0-9-]+)/?(?=["?#])')
FULL_RE = re.compile(r'"' + re.escape(BASE_URL) + r'/jobs/([a-z0-9-]+)/?"')


def has_page(slug: str) -> bool:
    return (ROOT / "jobs" / f"{slug}.html").exists() or (ROOT / "jobs" / slug / "index.html").exists()


def fix_own_url(text: str, slug: str) -> str:
    """The job page's references to itself, wherever they are."""
    return re.sub(r'"' + re.escape(f"{BASE_URL}/jobs/{slug}") + r'/?"', f'"{job_page_url(slug)}"', text)


def fix_listing(text: str) -> str:
    text = LINK_RE.sub(lambda m: f'href="{job_page_path(m[1])}' if has_page(m[1]) else m[0], text)
    return FULL_RE.sub(lambda m: f'"{job_page_url(m[1])}"' if has_page(m[1]) else m[0], text)


def listing_pages() -> list[Path]:
    pages = [ROOT / "jobs" / "index.html", ROOT / "index.html"]
    for path in sorted(ROOT.glob("*.html")) + sorted(ROOT.glob("*/index.html")):
        if path not in pages and "opening-job-card" in path.read_text(encoding="utf-8", errors="ignore"):
            pages.append(path)
    return pages


def run(dry: bool = False) -> list[str]:
    changed: list[str] = []

    def save(path: Path, old: str, new: str) -> None:
        if new != old:
            changed.append(str(path.relative_to(ROOT)))
            if not dry:
                path.write_text(new, encoding="utf-8")

    for path in sorted((ROOT / "jobs").glob("*.html")) + sorted((ROOT / "jobs").glob("*/index.html")):
        slug = path.parent.name if path.name == "index.html" else path.stem
        if path.parent == ROOT / "jobs" and path.name == "index.html":
            continue
        text = path.read_text(encoding="utf-8")
        save(path, text, fix_own_url(text, slug))
    for path in listing_pages():
        text = path.read_text(encoding="utf-8")
        save(path, text, fix_listing(text))
    print(f"job addresses: {len(changed)} file(s) {'would change' if dry else 'updated'}")
    return changed


if __name__ == "__main__":
    run(dry="--dry" in sys.argv)
