#!/usr/bin/env python3
"""Internal links for the Study in Malta cluster (keyword plan, 22 Dec 2026).

1. Body links whose text is "Study in Malta" and that promise an *overview*
   now point to the landing page /study-in-malta (the only page that targets
   "Study in Malta"). Links about the programme table, browsing programmes or
   applying stay on the consultation platform. The menu is not touched.
2. The first "health insurance" mention in the body of the visa and student
   pages links to the healthcare guide Google already prefers.

Idempotent: a second run changes nothing. Run with --check to preview.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLATFORM = "https://consultation.outreachstudy.eu/"
LANDING = "/study-in-malta"
HEALTH = "/malta-study-guide/healthcare-for-students-in-malta"
SKIP_DIRS = {"STUDY IN MALTA SKILLS", "admin", "jobs", "node_modules", ".git"}

STYLE = ' style="color:#442DFA;font-weight:600;"'
# (old, new): exact phrases; only the href changes.
LANDING_SWAPS = [
    (f'Visit our <a href="{PLATFORM}"{STYLE}>Study in Malta</a> page for a full overview',
     f'Visit our <a href="{LANDING}"{STYLE}>Study in Malta</a> page for a full overview'),
    (f'Visit our <a href="{PLATFORM}"{STYLE}>Study in Malta</a> overview page',
     f'Visit our <a href="{LANDING}"{STYLE}>Study in Malta</a> overview page'),
    (f'Looking for the full overview? Visit our <a href="{PLATFORM}"{STYLE}>Study in Malta</a> page',
     f'Looking for the full overview? Visit our <a href="{LANDING}"{STYLE}>Study in Malta</a> page'),
    (f'This guide explains how to <a href="{PLATFORM}">study in Malta</a> from',
     f'This guide explains how to <a href="{LANDING}">study in Malta</a> from'),
    (f'Read our full overview at <a href="{PLATFORM}">Study in Malta</a>',
     f'Read our full overview at <a href="{LANDING}">Study in Malta</a>'),
    # old .html address of the landing page (served as a redirect)
    ('href="/study-in-malta.html"', f'href="{LANDING}"'),
]

HEALTH_PAGES = [
    "is-malta-good-for-international-students.html",
    "malta-student-visa-complete-guide.html",
    "malta-study-guide/malta-student-visa-complete-guide.html",
    "malta-student-visa-requirements.html",
    "malta-study-guide/malta-student-visa-requirements.html",
    "malta-student-visa-process.html",
    "how-the-malta-student-visa-process-works.html",
    "how-eu-non-eu-students-apply-study-malta.html",
    "study-in-malta-for-international-students.html",
    "study-in-malta-for-international-students/index.html",
    "study-in-malta-from-india.html",
    "study-in-malta-from-india/index.html",
    "study-in-malta-from-morocco.html",
    "study-in-malta-from-morocco/index.html",
]


def masked(s: str) -> str:
    """Blank out head, scripts, styles, tags, headings, table cells and existing
    links so that only plain body text can match."""
    def blank(m: re.Match) -> str:
        return " " * len(m.group(0))
    body = s.find("</head>")
    out = " " * max(body, 0) + s[max(body, 0):]
    for pat in (r"<script\b.*?</script>", r"<style\b.*?</style>", r"<a\b.*?</a>",
                r"<h[1-6]\b.*?</h[1-6]>", r"<td\b.*?</td>", r"<th\b.*?</th>", r"<[^>]*>"):
        out = re.sub(pat, blank, out, flags=re.S | re.I)
    return out


def add_health_link(s: str) -> str:
    if HEALTH in s:
        return s
    m = re.search(r"health insurance", masked(s), re.I)
    if not m:
        return s
    i, j = m.span()
    return s[:i] + f'<a href="{HEALTH}">{s[i:j]}</a>' + s[j:]


def main() -> int:
    check = "--check" in sys.argv
    changed = []
    health = set(HEALTH_PAGES)
    for path in sorted(ROOT.rglob("*.html")):
        rel = path.relative_to(ROOT).as_posix()
        if set(Path(rel).parts[:-1]) & SKIP_DIRS or path.is_symlink():
            continue
        s = path.read_text(encoding="utf-8")
        if "http-equiv=\"refresh\"" in s[:3000] and "has moved" in s:
            continue  # redirect stubs
        new = s
        for old, rep in LANDING_SWAPS:
            new = new.replace(old, rep)
        if rel in health:
            new = add_health_link(new)
        if new != s:
            changed.append(rel)
            if not check:
                path.write_text(new, encoding="utf-8")
    for rel in changed:
        print(("would change " if check else "changed ") + rel)
    print(f"{len(changed)} file(s)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
