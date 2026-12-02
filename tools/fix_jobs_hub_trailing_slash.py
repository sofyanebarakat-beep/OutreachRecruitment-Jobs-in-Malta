#!/usr/bin/env python3
"""Point every link, canonical, og:url, breadcrumb and sitemap entry for the jobs hub at /jobs/.

GitHub Pages serves the hub at /jobs/ (200) and 301-redirects /jobs to it, so the hub must never
be referenced as /jobs: a canonical or sitemap URL that redirects tells Google the page is not the
main version. Idempotent: run it again any time (e.g. after an old page is restored).

Only an exact /jobs followed by a quote, '<', '#', '?' or whitespace changes, so /jobs/<slug>,
/jobs-in-malta… and similar URLs are never touched.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {"node_modules", ".git", "reports", "admin", "src", "supabase", "tools"}
PAT = re.compile(r'(?<=["\'>(])((?:https://outreachrecruitment\.net)?/jobs)(?=["\'<#?)\s])')


def main() -> int:
    changed = total = 0
    for p in ROOT.rglob("*"):
        if p.suffix not in (".html", ".xml") or not p.is_file():
            continue
        if SKIP & set(p.relative_to(ROOT).parts):
            continue
        text = p.read_text(encoding="utf-8", errors="surrogateescape")
        new, n = PAT.subn(r"\1/", text)
        if n:
            p.write_text(new, encoding="utf-8", errors="surrogateescape")
            changed += 1
            total += n
    print(f"jobs hub URLs fixed: {total} in {changed} files")
    return 0


if __name__ == "__main__":
    sys.exit(main())
