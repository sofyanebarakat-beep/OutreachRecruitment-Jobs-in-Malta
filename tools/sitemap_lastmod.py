#!/usr/bin/env python3
"""
sitemap_lastmod.py — genuine <lastmod> dates for the XML sitemaps.

A URL's lastmod is the date its SIGNIFICANT content last changed (Google: "the date of the last
significant update — main content, structured data or links — not a copyright date or a
cosmetic change"). It is never "today for everything".

Significant content of a page (fingerprint):
  - <title>, meta description, canonical
  - the visible text, links and images inside <main> — without the "similar jobs" carousel
    (other vacancies), inline scripts, styles and comments
  - every JSON-LD block, without dateModified (a date stamp, not content)
Site-wide menu/footer edits (outside <main>) therefore do not move every page's date.

/jobs/ is the vacancy list: its fingerprint is the open jobs in tools/jobs_registry.json (slug, title,
location, category, type, salary), so it changes the day a vacancy opens, closes or changes —
not every day the freshness line says "updated <today>".

State: tools/sitemap_lastmod.json  {url: {"fp": "<sha1>", "lastmod": "YYYY-MM-DD"}}
  bootstrap  walks git history once: lastmod = Malta date of the latest commit that changed the
             fingerprint (accurate past dates instead of today).
  refresh    (daily, called by update_jobs_listing.py) recomputes fingerprints from the files on
             disk; a changed fingerprint gets today's Malta date, an unchanged one keeps its date.
             Then rewrites the <lastmod> values in sitemaps/sitemap-pages.xml, sitemap-blog.xml and
             sitemap-blog-images.xml (entries are never added or removed here), and each child's
             lastmod in sitemap_index.xml = the newest lastmod inside that child.
A URL whose date cannot be established (no file, no history) gets NO <lastmod>.

Usage:
  python3 tools/sitemap_lastmod.py bootstrap      # one-off, from git history
  python3 tools/sitemap_lastmod.py refresh        # daily (also run by update_jobs_listing.py)
  python3 tools/sitemap_lastmod.py show <url>
"""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
STATE_PATH = ROOT / "tools" / "sitemap_lastmod.json"
REGISTRY = ROOT / "tools" / "jobs_registry.json"
BASE = "https://outreachrecruitment.net"
MALTA = ZoneInfo("Europe/Malta")
JOBS_URL = f"{BASE}/jobs/"
STATIC_SITEMAPS = ["sitemaps/sitemap-pages.xml", "sitemaps/sitemap-blog.xml", "sitemaps/sitemap-blog-images.xml"]
INDEX = ROOT / "sitemap_index.xml"
LEGACY = ROOT / "sitemap.xml"


def today() -> str:
    return datetime.now(MALTA).date().isoformat()


# ── fingerprints ────────────────────────────────────────────────────────────

LD_RE = re.compile(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', re.S | re.I)


def _drop_div_block(html: str, marker: str) -> str:
    """Remove every <div|section ...marker...>…</div|section> block (balanced)."""
    while True:
        m = re.search(r'<(div|section)\b[^>]*' + re.escape(marker) + r'[^>]*>', html)
        if not m:
            return html
        tag, depth, i = m.group(1), 1, m.end()
        opener, closer = re.compile(rf"<{tag}\b", re.I), f"</{tag}>"
        while depth and i < len(html):
            nxt_close = html.find(closer, i)
            if nxt_close < 0:
                return html[:m.start()]
            nxt_open = opener.search(html, i, nxt_close)
            if nxt_open:
                depth += 1
                i = nxt_open.end()
            else:
                depth -= 1
                i = nxt_close + len(closer)
        html = html[:m.start()] + html[i:]


def _jsonld(html: str) -> list:
    out = []
    for block in LD_RE.findall(html):
        try:
            data = json.loads(block)
        except Exception:
            out.append(re.sub(r"\s+", " ", block).strip())
            continue

        def clean(x):
            if isinstance(x, dict):
                return {k: clean(v) for k, v in x.items() if k != "dateModified"}
            if isinstance(x, list):
                return [clean(v) for v in x]
            return x
        out.append(clean(data))
    return out


_MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December"
_DATE_RE = re.compile(
    rf"\b\d{{1,2}}(?:st|nd|rd|th)? (?:{_MONTHS}),? \d{{4}}\b"      # 28 December 2026
    rf"|\b(?:{_MONTHS}) \d{{1,2}}(?:st|nd|rd|th)?,? \d{{4}}\b"     # December 28, 2026
    rf"|\b(?:{_MONTHS}) \d{{4}}\b"                                 # December 2026
    r"|\b\d{4}-\d{2}-\d{2}\b")                                    # 2026-12-28


def _undate(s: str) -> str:
    """Printed "Updated <date>" / "(<Month Year>)" stamps change daily without the
    page changing: they must not move lastmod. JSON-LD dates are not touched."""
    return _DATE_RE.sub("<date>", s)


def page_fingerprint(html: str) -> str:
    head = {}
    t = re.search(r"<title>(.*?)</title>", html, re.S | re.I)
    head["title"] = re.sub(r"\s+", " ", t.group(1)).strip() if t else ""
    for name in ("description",):
        m = re.search(r'<meta[^>]*(?:name=["\']%s["\'][^>]*content=["\']([^"\']*)|content=["\']([^"\']*)["\'][^>]*name=["\']%s["\'])'
                      % (name, name), html, re.I)
        head[name] = (m.group(1) or m.group(2)) if m else ""
    c = re.search(r'<link[^>]*rel=["\']canonical["\'][^>]*href=["\']([^"\']+)|<link[^>]*href=["\']([^"\']+)["\'][^>]*rel=["\']canonical', html, re.I)
    head["canonical"] = (c.group(1) or c.group(2)) if c else ""
    a, b = html.find("<main"), html.rfind("</main>")
    main = html[a:b] if a >= 0 and b > a else html
    main = re.sub(r"<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->", " ", main, flags=re.S | re.I)
    main = _drop_div_block(main, "similar-jobs")
    # weekly auto-refreshed "By the numbers" box (tools/article_sources_facts.py):
    # a date/count stamp, not a significant edit of the article itself
    main = _drop_div_block(main, "data-or-facts")
    links = re.findall(r'\b(?:href|src)=["\']([^"\']+)["\']', main)
    text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", main)).strip()
    head["title"], text = _undate(head["title"]), _undate(text)
    payload = json.dumps({"head": head, "text": text, "links": links, "ld": _jsonld(html)},
                         sort_keys=True, ensure_ascii=False)
    return hashlib.sha1(payload.encode("utf-8")).hexdigest()


def jobs_listing_fingerprint(registry_text: str) -> str:
    try:
        reg = json.loads(registry_text)
    except Exception:
        return ""
    rows = sorted(
        (j.get("slug", ""), j.get("title", ""), j.get("location", ""), j.get("category", ""),
         j.get("employment_type", ""), j.get("salary") or "")
        for j in reg if str(j.get("status", "")).lower() not in ("closed", "expired"))
    return hashlib.sha1(json.dumps(rows, ensure_ascii=False).encode("utf-8")).hexdigest()


# ── URL → file (as GitHub Pages serves it) ─────────────────────────────────

def file_for(url: str) -> Path | None:
    if not url.startswith(BASE):
        return None
    path = url[len(BASE):].split("?")[0].split("#")[0] or "/"
    rel = path.lstrip("/")
    if path.endswith("/"):
        f = ROOT / rel / "index.html"
        return f if f.is_file() else None
    flat = ROOT / f"{rel}.html"
    if flat.is_file():
        return flat
    f = ROOT / rel
    return f if f.is_file() else None


def fingerprint_url(url: str, text_of=None) -> str:
    """Fingerprint of a URL now (text_of: optional reader for a historic revision)."""
    if url == JOBS_URL:
        txt = text_of("tools/jobs_registry.json") if text_of else REGISTRY.read_text(encoding="utf-8")
        return jobs_listing_fingerprint(txt) if txt else ""
    f = file_for(url)
    if not f:
        return ""
    rel = str(f.relative_to(ROOT))
    txt = text_of(rel) if text_of else f.read_text(encoding="utf-8", errors="ignore")
    return page_fingerprint(txt) if txt else ""


# ── state ───────────────────────────────────────────────────────────────────

def load_state() -> dict:
    try:
        return json.loads(STATE_PATH.read_text(encoding="utf-8"))
    except Exception:
        return {}


def save_state(state: dict) -> None:
    STATE_PATH.write_text(json.dumps(dict(sorted(state.items())), indent=1, ensure_ascii=False) + "\n",
                          encoding="utf-8")


def lastmod_for(url: str, state: dict, day: str | None = None) -> str | None:
    """Current fingerprint vs state: unchanged → stored date; changed or new → today."""
    fp = fingerprint_url(url)
    if not fp:
        return None
    cur = state.get(url)
    if cur and cur.get("fp") == fp:
        return cur.get("lastmod")
    if not cur:  # first time this URL is seen: date it from git history, not "today"
        boot = bootstrap_url(url)
        if boot:
            state[url] = boot
            return boot["lastmod"]
    day = day or today()
    # Keep the last state from before today: if a page is edited and put back within the
    # same daily run (an intermediate step, then a later normaliser), it keeps its old date.
    prev = cur.get("prev") if cur and cur.get("lastmod") == day else (
        {"fp": cur["fp"], "lastmod": cur.get("lastmod")} if cur else None)
    if prev and prev.get("fp") == fp:
        state[url] = prev
        return prev.get("lastmod")
    state[url] = {"fp": fp, "lastmod": day, **({"prev": prev} if prev else {})}
    return day


# ── bootstrap from git history ──────────────────────────────────────────────

def _git(*args: str) -> str:
    return subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True, text=True).stdout


def bootstrap_url(url: str) -> dict | None:
    """Latest commit (Malta date) whose version changed the URL's fingerprint."""
    if url == JOBS_URL:
        rel = "tools/jobs_registry.json"
    else:
        f = file_for(url)
        if not f:
            return None
        rel = str(f.relative_to(ROOT))
    current = fingerprint_url(url)
    if not current:
        return None
    log = [ln.split(" ", 1) for ln in _git("log", "--format=%H %aI", "--", rel).splitlines() if ln.strip()]
    if not log:  # a page created in this run, not committed yet
        return {"fp": current, "lastmod": today()}
    # newest → oldest: walk back while the fingerprint equals the current one
    changed_at = None
    for sha, when in log:
        txt = _git("show", f"{sha}:{rel}")
        fp = (jobs_listing_fingerprint(txt) if url == JOBS_URL else page_fingerprint(txt)) if txt else ""
        if fp != current:
            break
        changed_at = when
    if not changed_at:  # working tree differs from the last commit: it changes today
        return {"fp": current, "lastmod": today()}
    day = datetime.fromisoformat(changed_at).astimezone(MALTA).date().isoformat()
    return {"fp": current, "lastmod": day}


# ── sitemap rewriting ───────────────────────────────────────────────────────

URL_BLOCK = re.compile(r"<url>(.*?)</url>", re.S)


def rewrite_sitemap(rel: str, state: dict, day: str) -> tuple[int, str | None]:
    """Set each <url>'s <lastmod> to its genuine date; returns (changed entries, newest date)."""
    path = ROOT / rel
    xml = path.read_text(encoding="utf-8")
    changed, newest = 0, None

    def fix(m: re.Match) -> str:
        nonlocal changed, newest
        body = m.group(1)
        loc = re.search(r"<loc>\s*([^<\s]+)\s*</loc>", body)
        if not loc:
            return m.group(0)
        lm = lastmod_for(loc.group(1), state, day)
        old = re.search(r"<lastmod>[^<]*</lastmod>", body)
        if lm:
            newest = max(newest or lm, lm)
            new_tag = f"<lastmod>{lm}</lastmod>"
            if old:
                new_body = body[:old.start()] + new_tag + body[old.end():]
            else:
                new_body = re.sub(r"(</loc>)", r"\1\n    " + new_tag, body, count=1)
        else:  # no reliable date: no lastmod rather than a wrong one
            new_body = re.sub(r"\s*<lastmod>[^<]*</lastmod>", "", body)
        if new_body != body:
            changed += 1
        return "<url>" + new_body + "</url>"

    new_xml = URL_BLOCK.sub(fix, xml)
    if new_xml != xml:
        path.write_text(new_xml, encoding="utf-8")
    return changed, newest


def newest_in(rel: str) -> str | None:
    dates = re.findall(r"<url>.*?<lastmod>(\d{4}-\d{2}-\d{2})", (ROOT / rel).read_text(encoding="utf-8"), re.S)
    return max(dates) if dates else None


def update_index() -> None:
    """Each <sitemap> lastmod in sitemap_index.xml = newest lastmod inside that child sitemap."""
    if not INDEX.exists():
        return
    xml = INDEX.read_text(encoding="utf-8")

    def fix(m: re.Match) -> str:
        loc = m.group(2)
        rel = loc[len(BASE) + 1:] if loc.startswith(BASE + "/") else ""
        newest = newest_in(rel) if rel and (ROOT / rel).is_file() else None
        if not newest:
            return m.group(0)
        return re.sub(r"<lastmod>[^<]*</lastmod>", f"<lastmod>{newest}</lastmod>", m.group(0), count=1)

    new = re.sub(r"(<sitemap>\s*<loc>)([^<]+)(</loc>.*?</sitemap>)", fix, xml, flags=re.S)
    if new != xml:
        INDEX.write_text(new, encoding="utf-8")
    if LEGACY.exists():  # /sitemap.xml only points at the index: same date as the index's newest child
        dates = re.findall(r"<lastmod>(\d{4}-\d{2}-\d{2})</lastmod>", new)
        if dates:
            leg = LEGACY.read_text(encoding="utf-8")
            leg2 = re.sub(r"<lastmod>[^<]*</lastmod>", f"<lastmod>{max(dates)}</lastmod>", leg, count=1)
            if leg2 != leg:
                LEGACY.write_text(leg2, encoding="utf-8")


JOBS_SITEMAP = "sitemaps/sitemap-jobs.xml"


def refresh(day: str | None = None, include_jobs: bool = False) -> dict:
    """Re-date every entry from its current content. include_jobs=True also re-dates the
    jobs sitemap: the daily sync runs it last, after every step that edits pages."""
    day = day or today()
    state = load_state()
    res = {}
    for rel in STATIC_SITEMAPS + ([JOBS_SITEMAP] if include_jobs else []):
        if (ROOT / rel).exists():
            res[rel] = rewrite_sitemap(rel, state, day)[0]
    save_state(state)
    update_index()
    return res


def bootstrap(urls: list[str]) -> dict:
    state = load_state()
    for i, u in enumerate(urls, 1):
        r = bootstrap_url(u)
        if r:
            state[u] = r
        else:
            state.pop(u, None)
        if i % 25 == 0:
            print(f"  {i}/{len(urls)}", flush=True)
    save_state(state)
    return state


def all_sitemap_urls() -> list[str]:
    urls = []
    for rel in ["sitemaps/sitemap-jobs.xml", *STATIC_SITEMAPS]:
        p = ROOT / rel
        if p.exists():
            urls += re.findall(r"<url>\s*<loc>\s*([^<\s]+)", p.read_text(encoding="utf-8"))
    return list(dict.fromkeys(urls))


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "bootstrap":
        urls = sys.argv[2:] or all_sitemap_urls()
        st = bootstrap(urls)
        print(f"bootstrapped {len(urls)} URL(s); state has {len(st)}")
    elif cmd == "refresh":
        print("lastmod entries changed:", refresh())
    elif cmd == "show":
        st = load_state()
        for u in sys.argv[2:]:
            print(u, st.get(u), "now:", fingerprint_url(u)[:10])
    else:
        print(__doc__)
