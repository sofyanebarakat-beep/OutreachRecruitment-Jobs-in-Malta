"""
update_jobs_listing.py
======================
Regenerates index.html (homepage) and jobs/index.html (job board)
from tools/jobs_registry.json.

HOW TO USE
----------
- To add jobs in bulk:  python3 tools/add_jobs_from_csv.py your_file.csv
  (that script updates the registry AND calls this script automatically)

- To remove a filled job:
  1. Delete its entry from tools/jobs_registry.json
  2. Run: python3 tools/update_jobs_listing.py
  3. Commit and push

HOMEPAGE_LIMIT
--------------
Set how many jobs appear on the homepage scroll-track.
The homepage and jobs page show only open jobs.
"""
from __future__ import annotations
import json
import unicodedata
import re
from collections import Counter
from html import escape
from pathlib import Path
from datetime import date, timedelta
from urllib.parse import quote
import sys

ROOT     = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from google_indexing_api import job_page_path, job_page_url  # noqa: E402  (final slash only where the page has one)
REGISTRY = ROOT / "tools" / "jobs_registry.json"
SITEMAP_JOBS = ROOT / "sitemaps" / "sitemap-jobs.xml"
SITEMAP_INDEX = ROOT / "sitemap_index.xml"
SITEMAP_LEGACY = ROOT / "sitemap.xml"
BASE_URL = "https://outreachrecruitment.net"

# How many recent jobs to show on the homepage (0 = show all)
HOMEPAGE_LIMIT = 10
FEATURED_DISPLAY_LIMIT = 6


# ─────────────────────────────────────────────────────────────────────────────
# Load registry
# ─────────────────────────────────────────────────────────────────────────────

def load_jobs() -> list[dict]:
    if not REGISTRY.exists():
        raise FileNotFoundError(f"Registry not found: {REGISTRY}")
    jobs = json.loads(REGISTRY.read_text(encoding="utf-8"))
    # Ensure category has HTML-escaped version for display
    for j in jobs:
        j.setdefault("category_html", escape(j["category"], quote=False))
        j.setdefault("location_html", escape(j["location"], quote=False))
    return jobs


def active_jobs(jobs: list[dict], today: str) -> list[dict]:
    return [
        job for job in jobs
        if job.get("status", "active").lower() not in ("expired",)
        and job.get("valid_through", "9999-12-31") >= today
    ]


def is_closed(job: dict) -> bool:
    return job.get("status", "active").lower() == "closed"


# ─────────────────────────────────────────────────────────────────────────────
# HTML builders
# ─────────────────────────────────────────────────────────────────────────────

ARROW_SVG = (
    '<svg fill="none" height="100%" viewBox="0 0 24 24" width="100%" '
    'xmlns="http://www.w3.org/2000/svg"><path d="M5 12H19M19 12L12 5M19 12L12 19" '
    'stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" '
    'stroke-width="var(--_⚡️-icons---icon-stroke)"></path></svg>'
)
BUTTON_CIRCLE = (
    '<div class="button-circle w-variant-e60b93da-b1c9-73e7-16f0-c65a304e3ef0" '
    'data-wf--button-secondary-circle--variant="small">'
    '<div class="icon w-variant-e60b93da-b1c9-73e7-16f0-c65a304e3ef0 w-embed">'
    + ARROW_SVG + '</div></div>'
)


def homepage_row(job: dict, num: int) -> str:
    return (
        '<div class="w-dyn-item" role="listitem">'
        f'<a class="job-offer w-inline-block" href="{job_page_path(job["slug"])}">'
        '<div class="w-layout-hflex row gap-04">'
        f'<span class="or-num">{str(num).zfill(2)}</span>'
        f'<div class="text-large strong">{job["category_html"]}</div>'
        f'<div class="tag darker or-tag">{job["category_html"]}</div>'
        '<span class="tag or-new">New</span>'
        f'<div class="text-large muted">{job["location_html"]}</div>'
        '</div>' + BUTTON_CIRCLE + '</a></div>'
    )


def jobs_page_card(job: dict, today: date) -> str:
    cat   = job["category"]
    title = escape(job["title"])
    search_data = escape(
        (job["title"] + " " + job.get("keywords", "")).lower().strip(),
        quote=True
    )
    closed = is_closed(job)
    posted = date.fromisoformat(job["date"])
    is_new = 0 <= (today - posted).days <= 7
    badges = []
    if is_new:
        badges.append('<span class="jobs-card-badge jobs-card-badge--new">New</span>')
    if job.get("salary"):
        badges.append('<span class="jobs-card-badge jobs-card-badge--salary">Salary shown</span>')
    badge_html = f'<div class="jobs-card-badges">{"".join(badges)}</div>' if badges else ''

    if closed:
        inner = (
            f'<div class="opening-job-link opening-job-link--closed" '
            f'style="cursor:default;opacity:0.55;pointer-events:none;display:block;text-decoration:none;">'
            f'<div class="opening-card-day" style="background:#9e9e9e;color:#fff">Closed</div>'
            '<img class="opening-job-logo" src="/assets/job-card-logo.jpg" '
            'alt="Outreach Recruitment job logo"/>'
            f'<h3 class="heading-h5" style="color:#666">{title}</h3>'
            f'<div class="opening-job-company">{job["location_html"]}</div>'
            '<div class="opening-job-meta">'
            f'<span>{escape(job["employment_type"])}</span>'
            f'<span style="background:#f44336;color:#fff;border-radius:4px;padding:2px 8px">Position Closed</span>'
            '</div></div>'
        )
    else:
        inner = (
            f'<a class="opening-job-link" href="{job_page_path(job["slug"])}">'
            f'{badge_html}'
            '<img class="opening-job-logo" src="/assets/job-card-logo.jpg" '
            'alt="Outreach Recruitment job logo"/>'
            f'<h3 class="heading-h5">{title}</h3>'
            f'<div class="opening-job-company">{job["location_html"]}</div>'
            '<div class="opening-job-meta">'
            f'<span>{escape(job["employment_type"])}</span>'
            f'<span>{escape(cat)}</span>'
            + (f'<span>Salary Range: {escape(job["salary"])}</span>' if job.get("salary") else '')
            + '</div></a>'
        )

    return (
        f'<article class="opening-job-card" data-opening-job '
        f'data-job-slug="{escape(job["slug"], quote=True)}" '
        f'data-featured="{"true" if job.get("featured") else "false"}" '
        f'data-latest="{"true" if is_new else "false"}" '
        f'data-has-salary="{"true" if job.get("salary") else "false"}" '
        f'data-title="{search_data}" '
        f'data-category="{escape(cat, quote=True)}" '
        f'data-location="{escape(job["location_slug"], quote=True)}" '
        f'data-date="{job["date"]}">'
        f'{inner}</article>'
    )


# ─────────────────────────────────────────────────────────────────────────────
# Page updaters
# ─────────────────────────────────────────────────────────────────────────────

def update_homepage(all_jobs: list[dict]) -> None:
    path = ROOT / "index.html"
    html = path.read_text(encoding="utf-8")

    # Most recent first; limit for homepage
    jobs = sorted(all_jobs, key=lambda j: j["date"], reverse=True)
    display = jobs[:HOMEPAGE_LIMIT] if HOMEPAGE_LIMIT else jobs
    n_display = len(display)
    n_total   = len(all_jobs)

    # Scroll track
    track_html = "".join(homepage_row(j, i + 1) for i, j in enumerate(display))
    html = re.sub(
        r'(<div class="or-scroll-track" role="list">)(.*?)(</div></div></div>)',
        lambda m: m.group(1) + track_html + m.group(3),
        html, count=1, flags=re.S,
    )

    # Counter number (show total, not limited)
    html = re.sub(
        r'(<span class="heading-h4 or-counter-num">)\d+(</span>)',
        rf'\g<1>{n_total}\2', html, count=1,
    )

    # Counter label
    label = "open position now" if n_total == 1 else "open positions now"
    html = re.sub(
        r'(<span class="text-small muted">)open positions? now(</span>)',
        rf'\g<1>{label}\2', html, count=1,
    )

    path.write_text(html, encoding="utf-8")
    print(f"  index.html — {n_total} total, showing {n_display} on homepage")


def update_jobs_page(all_jobs: list[dict], open_n: int) -> None:
    path = ROOT / "jobs" / "index.html"
    html = path.read_text(encoding="utf-8")
    n        = len(all_jobs)
    # "in Malta" claims count Malta/Gozo jobs only; the grid and neutral counters list every job.
    malta_jobs = [j for j in all_jobs if is_malta_job(j)]
    malta_n    = len(malta_jobs)
    featured = sum(1 for j in all_jobs if j.get("featured"))
    featured_display = min(featured, FEATURED_DISPLAY_LIMIT)
    updated_dates = [
        date.fromisoformat(j.get("lastmod") or j["date"])
        for j in all_jobs
        if j.get("lastmod") or j.get("date")
    ]
    latest_update = max(updated_dates, default=None)
    # The list is checked against the careers site on every daily run, so "updated" = the run date.
    from datetime import datetime as _dt
    from zoneinfo import ZoneInfo as _Zone
    latest_update = _dt.now(_Zone("Europe/Malta")).date()
    updated_label = (
        f"{latest_update.strftime('%B')} {latest_update.day}, {latest_update.year}"
        if latest_update else ""
    )

    # Job cards (newest first)
    jobs_sorted = sorted(all_jobs, key=lambda j: j["date"], reverse=True)
    cards_html = "".join(jobs_page_card(j, latest_update) for j in jobs_sorted)

    # Replace grid contents using div-depth matching (regex fails — first </div>
    # is inside a card, not the grid's own closing tag)
    GRID_OPEN = '<div class="opening-jobs-grid" id="opening-jobs-grid">'
    start_idx = html.find(GRID_OPEN)
    if start_idx >= 0:
        content_start = start_idx + len(GRID_OPEN)
        depth, i = 1, content_start
        end_idx = content_start
        while i < len(html) and depth > 0:
            next_open  = html.find("<div",  i)
            next_close = html.find("</div>", i)
            if next_close < 0:
                break
            if 0 <= next_open < next_close:
                depth += 1
                i = next_open + 4
            else:
                depth -= 1
                if depth == 0:
                    end_idx = next_close
                i = next_close + 6
        html = html[:content_start] + cards_html + html[end_idx:]
    else:
        print("  WARNING: opening-jobs-grid div not found")

    # Keep the visible freshness headline tied to open registry content.
    headline_update = f" — updated {updated_label}" if updated_label else ""
    html, headline_count = re.subn(
        r'(<h2\b[^>]*>)Browse\s+\d+\+?\s+current job vacancies in Malta'
        r'(?:\s*[—-]\s*updated\s+[^<]*)?(</h2>)',
        rf'\g<1>Browse {malta_n} current job vacancies in Malta{headline_update}\g<2>',
        html,
        count=1,
        flags=re.I,
    )
    if not headline_count:
        raise RuntimeError("Jobs freshness headline not found; refusing to publish stale count/date")
    html = re.sub(
        r'\d+\+ current job vacancies in Malta',
        f'{malta_n} current job vacancies in Malta',
        html,
    )
    html = upsert_jobs_answer(html, malta_jobs, malta_n, latest_update, international_note(all_jobs))
    html = upsert_jobs_facts(html, malta_jobs, latest_update, international_note(all_jobs))
    html = upsert_jobs_browse_links(html, malta_jobs)
    html = upsert_jobs_sort(html)
    html = upsert_jobs_sort_script(html)
    if '/assets/jobs-week-2.css' not in html:
        html = html.replace('</head>', '<link href="/assets/jobs-week-2.css" rel="stylesheet" type="text/css"/></head>', 1)
    if '/assets/featured-jobs.css' not in html:
        html = html.replace(
            '</head>',
            '<link href="/assets/featured-jobs.css" rel="stylesheet" type="text/css"/></head>',
            1,
        )
    if '/assets/featured-jobs.js' not in html:
        html = html.replace(
            '</body>',
            '<script src="/assets/featured-jobs.js"></script></body>',
            1,
        )

    # Counters
    word = "job" if n == 1 else "jobs"
    open_word = "job" if open_n == 1 else "jobs"
    html = re.sub(
        r'(<div class="opening-results-summary"[^>]*>)Showing \d+ jobs?(</div>)',
        rf'\g<1>Showing {open_n} {open_word}\2', html, count=1,
    )
    role_word = "role" if open_n == 1 else "roles"
    html = re.sub(
        r'(<div class="opening-board-count">)\d+ roles? available(</div>)',
        rf'\g<1>{open_n} {role_word} available\2', html, count=1,
    )

    # Open positions animated tag (true open count, excludes closed cards)
    html = re.sub(
        r'(<span id="or-open-pos-num">)\+?\d+ Open Positions(</span>)',
        rf'\g<1>+{open_n} Open Positions\2', html, count=1,
    )

    # Tab counts
    html = re.sub(r'(data-opening-tab="featured"[^>]*>Featured <span>)\d+(</span>)',
                  rf'\g<1>{featured_display}\2', html, count=1)
    latest_count = sum(1 for j in all_jobs if 0 <= (latest_update - date.fromisoformat(j["date"])).days <= 7)
    html = re.sub(r'(data-opening-tab="latest"[^>]*>Latest <span>)\d+(</span>)',
                  rf'\g<1>{latest_count}\2', html, count=1)
    html = re.sub(r'(data-opening-tab="all"[^>]*>Open positions <span>)\d+(</span>)',
                  rf'\g<1>{open_n}\2', html, count=1)

    # Category filter
    cats = sorted({j["category"] for j in all_jobs})
    cat_opts = '<option value="">Choose...</option>' + "".join(
        f'<option value="{escape(c, quote=True)}">{escape(c)}</option>' for c in cats
    )
    html = re.sub(
        r'(<select class="text-field opening-filter-input" id="opening-category">).*?(</select>)',
        rf'\g<1>{cat_opts}\2', html, count=1, flags=re.S,
    )

    # Town filter — one option per town, spelled as in the registry ("St. Julian's", "Valletta").
    # A location that is only the country ("Malta") or outside Malta gets no option.
    towns: dict[str, str] = {}
    for j in all_jobs:
        parts = [p.strip() for p in j["location"].split(",")]
        if len(parts) < 2 or parts[-1].lower() != "malta":
            continue
        towns.setdefault(parts[0].lower(), parts[0])
    loc_opts = '<option value="">Choose...</option>' + "".join(
        f'<option value="{escape(k, quote=True)}">{escape(towns[k])}</option>'
        for k in sorted(towns, key=lambda k: unicodedata.normalize("NFKD", k).encode("ascii", "ignore"))
    )
    html = re.sub(
        r'(<select class="text-field opening-filter-input" id="opening-location">).*?(</select>)',
        rf'\g<1>{loc_opts}\2', html, count=1, flags=re.S,
    )

    html = update_jobs_guide_counts(html, malta_jobs)
    html = upsert_jobs_faq(html, malta_jobs)
    html = update_jobs_page_meta(html, malta_n, malta_jobs)
    html = update_jobs_itemlist_description(html, all_jobs)

    path.write_text(html, encoding="utf-8")
    print(f"  jobs/index.html — {n} job(s), {featured} featured, {len(cats)} categories")



ANSWER_RE = re.compile(r'<p class="jobs-answer"[^>]*>.*?</p>', re.S)
SUBTITLE = 'Find your next job in Malta</p>'
FACTS_RE = re.compile(r'<!-- jobs-facts:start -->.*?<!-- jobs-facts:end -->', re.S)
BROWSE_RE = re.compile(r'<!-- jobs-browse:start -->.*?<!-- jobs-browse:end -->', re.S)
SORT_RE = re.compile(r'<!-- jobs-sort:start -->.*?<!-- jobs-sort:end -->', re.S)


def _sector(name: str) -> str:
    """'Engineering & Maintenance' -> 'engineering & maintenance', keeping acronyms like IT."""
    return " ".join(w if (w.isupper() and len(w) > 1) else w.lower() for w in name.split())


def upsert_jobs_answer(html: str, open_jobs: list[dict], open_n: int, day: date, abroad: str = "") -> str:
    """Answer block right under the /jobs/ H1 + subtitle (40–60 words), rebuilt from the registry on every run."""
    counts: dict[str, int] = {}
    for j in open_jobs:
        counts[j["category"]] = counts.get(j["category"], 0) + 1
    top = [c for c, _ in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:3]]
    sectors = (", ".join(_sector(c) for c in top[:-1]) + " and " + _sector(top[-1])) if len(top) > 1 else (_sector(top[0]) if top else "")
    with_salary = sum(1 for j in open_jobs if j.get("salary"))
    text = (f"{open_n} open jobs in Malta today, updated {day.day} {day.strftime('%B %Y')}. "
            + (f"Most roles are in {sectors}; " if sectors else "")
            + f"{with_salary} publish a salary. EU/EEA citizens can apply directly. Non-EU candidates need a work permit "
              "(Single Permit) arranged with the employer. Every role is checked by our recruitment team before it goes live."
            + (f" Also listed: {abroad}." if abroad else ""))
    block = ('<p class="jobs-answer" id="jobs-answer" style="max-width:680px;margin:.9rem auto 0;font-size:1.05rem;'
             f'line-height:1.6;">{escape(text, quote=False)}</p>')
    if ANSWER_RE.search(html):
        return ANSWER_RE.sub(lambda m: block, html, count=1)
    if SUBTITLE not in html:
        print("  WARNING: /jobs/ subtitle not found — answer block not added")
        return html
    return html.replace(SUBTITLE, SUBTITLE + block, 1)


def _annual_salary_bounds(salary: str) -> tuple[int, int] | None:
    """Return comparable annual bounds for yearly/monthly/weekly published salaries (hourly: None)."""
    values = [float(v.replace(",", "")) for v in re.findall(r'€\s*([\d,.]+)', salary)]
    low = salary.lower()
    if not values or "per hour" in low:
        return None
    multiplier = 12 if "per month" in low else 52 if "per week" in low else 1
    values = [round(v * multiplier) for v in values]
    return min(values), max(values)


def is_malta_job(job: dict) -> bool:
    """Located in Malta or Gozo (registry location ends in "Malta"). Every "in Malta" count on
    /jobs/ uses only these; roles abroad (e.g. Biot, France) stay listed but are counted apart."""
    return job.get("location", "").split(",")[-1].strip().lower() in ("malta", "gozo")


def international_note(jobs: list[dict]) -> str:
    """'3 international roles in France' — empty when every open job is in Malta."""
    abroad = [j for j in jobs if not is_malta_job(j)]
    if not abroad:
        return ""
    countries = sorted({j.get("location", "").split(",")[-1].strip() or "abroad" for j in abroad})
    where = ", ".join(countries[:-1]) + " and " + countries[-1] if len(countries) > 1 else countries[0]
    return f"{len(abroad)} international {'role' if len(abroad) == 1 else 'roles'} in {where}"


def _malta_town(job: dict) -> str | None:
    parts = [p.strip() for p in job.get("location", "").split(",")]
    if len(parts) < 2 or parts[-1].lower() != "malta":
        return None
    if len(parts) >= 3 and parts[-2].lower() == "gozo":
        return "Gozo"
    return parts[0]


def upsert_jobs_facts(html: str, jobs: list[dict], day: date, abroad: str = "") -> str:
    sectors = Counter(j["category"] for j in jobs).most_common(5)
    towns = Counter(t for j in jobs if (t := _malta_town(j))).most_common(3)
    salaries = [j["salary"] for j in jobs if j.get("salary")]
    bounds = [b for s in salaries if (b := _annual_salary_bounds(s))]
    week_ago = day - timedelta(days=7)
    new_count = sum(1 for j in jobs if week_ago <= date.fromisoformat(j["date"]) <= day)
    sector_text = " · ".join(f"{escape(name)} ({count})" for name, count in sectors)
    town_text = ", ".join(escape(name) for name, _ in towns) or "Malta"
    range_text = (f" · range <strong>€{min(b[0] for b in bounds):,}–€{max(b[1] for b in bounds):,}</strong> a year "
                  "(gross, annualised where monthly or weekly pay is published)") if bounds else ""
    block = ('<!-- jobs-facts:start --><section class="jobs-facts" aria-labelledby="jobs-facts-title">'
             '<h2 id="jobs-facts-title">Jobs in Malta at a glance</h2><ul>'
             f'<li>Open vacancies in Malta: <strong>{len(jobs)}</strong> · New in the last 7 days: <strong>{new_count}</strong></li>'
             f'<li>Top sectors: {sector_text}</li>'
             f'<li>Salary shown: <strong>{len(salaries)}</strong> jobs{range_text}</li>'
             f'<li>Top towns: {town_text}</li>'
             + (f'<li>Also listed below: {escape(abroad)} (not included in the Malta figures)</li>' if abroad else '')
             + f'<li>Last updated: {day.day} {day.strftime("%B %Y")}. Source: Outreach Recruitment live listings</li>'
             '</ul></section><!-- jobs-facts:end -->')
    if FACTS_RE.search(html):
        return FACTS_RE.sub(lambda _: block, html, count=1)
    answer = ANSWER_RE.search(html)
    return html[:answer.end()] + block + html[answer.end():] if answer else html


GUIDE_SALARY_RE = re.compile(r'(id="malta-job-salaries">.*?</h3>)<p>.*?</p>', re.S)
GUIDE_SECTORS_RE = re.compile(r'(id="sectors-hiring">.*?</h3>)<p>.*?</p>', re.S)


def update_jobs_guide_counts(html: str, jobs: list[dict]) -> str:
    """Live numbers inside the candidate guide (cards 4 and 5): open roles, salaries shown, largest sectors."""
    salaries = [j["salary"] for j in jobs if j.get("salary")]
    bounds = [b for s in salaries if (b := _annual_salary_bounds(s))]
    pay = f"<p>Among the <strong>{len(jobs)} open roles in Malta</strong> currently listed, <strong>{len(salaries)} publish pay</strong>."
    if bounds:
        pay += (f" The annualised advertised range runs from approximately <strong>€{min(b[0] for b in bounds):,} to "
                f"€{max(b[1] for b in bounds):,} gross per year</strong> (monthly and weekly pay annualised; hourly rates not included).")
    pay += "</p>"
    top = [_sector_link(name, f"<strong>{escape(_sector(name).replace(' & ', ' and '))} ({count})</strong>")
           for name, count in Counter(j["category"] for j in jobs).most_common(5)]
    listed = ", ".join(top[:-1]) + f", and {top[-1]}" if len(top) > 1 else "".join(top)
    sectors = f"<p>The largest groups in today’s live Malta listings are {listed}.</p>"
    for pattern, text in ((GUIDE_SALARY_RE, pay), (GUIDE_SECTORS_RE, sectors)):
        html, n = pattern.subn(lambda m, t=text: m.group(1) + t, html, count=1)
        if not n:
            print(f"  WARNING: /jobs/ guide text not found: {pattern.pattern[:35]}")
    return html


def _sector_link(name: str, inner: str) -> str:
    """Wrap text in a link to the sector hub page (canonical /<hub>/ URL) when the sector has one."""
    href = SECTOR_HUBS.get(name, "")
    return f'<a href="{href}">{inner}</a>' if href.endswith("-jobs-in-malta/") else inner


SECTOR_HUBS = {
    "Hospitality": "/hospitality-jobs-in-malta/", "Engineering & Maintenance": "/engineering-jobs-in-malta/",
    "Sales": "/sales-jobs-in-malta/", "Customer Service": "/customer-service-jobs-in-malta/",
    "Finance & Accounting": "/finance-jobs-in-malta/", "IT & Technology": "/it-jobs-in-malta/",
    "Construction": "/construction-jobs-in-malta/", "Manufacturing": "/manufacturing-jobs-in-malta/",
    "Marine & Shipping": "/marine-jobs-in-malta/", "Healthcare": "/jobs/?category=Healthcare",  # no hub page exists
    "Logistics": "/jobs/?category=Logistics", "Retail": "/retail-jobs-in-malta/",
}


FAQ_UPDATED = ("How often are the vacancies updated?",
               "Every morning our system checks this page against Outreach Recruitment’s live careers page: new "
               "roles are added and roles that have closed are removed. If a vacancy is no longer listed, it is no "
               "longer open for applications.")


def _faq_live(jobs: list[dict]) -> list[tuple[str, str, str]]:
    """(question, answer HTML, answer text) for the FAQ answers that quote live figures."""
    n = len(jobs)
    ft = sum(1 for j in jobs if str(j.get("employment_type", "")).lower().replace("-", " ") == "full time")
    if ft == n:
        ft_text = f"Yes. All {n} vacancies in Malta listed today are full-time."
    else:
        ft_text = f"Yes. {ft} of the {n} vacancies in Malta listed today are full-time."
    ft_text += " Each job page states the employment type, hours and any shift pattern."
    top = Counter(j["category"] for j in jobs).most_common(3)
    names = [(name, f"{_sector(name).replace(' & ', ' and ')} ({count})") for name, count in top]
    def join(parts): return ", ".join(parts[:-1]) + f" and {parts[-1]}" if len(parts) > 1 else "".join(parts)
    ind_html = (f"In today’s live Malta listings the largest groups are "
                f"{join([_sector_link(nm, escape(t)) for nm, t in names])}. Counts change as employers open and "
                "close roles; use the sector pages or the category filter above for the current list.")
    ind_text = (f"In today’s live Malta listings the largest groups are {join([t for _, t in names])}. Counts "
                "change as employers open and close roles; use the sector pages or the category filter above for "
                "the current list.")
    return [("What industries are currently hiring in Malta?", ind_html, ind_text),
            ("Are full-time jobs available in Malta?", escape(ft_text), ft_text),
            (FAQ_UPDATED[0], escape(FAQ_UPDATED[1]), FAQ_UPDATED[1])]


def upsert_jobs_faq(html: str, jobs: list[dict]) -> str:
    """Keep three FAQ answers in the candidate guide (and the matching FAQPage JSON-LD) in step with the
    live listings. Idempotent: inserts the items once, then only refreshes their text."""
    if 'id="jobs-faq"' not in html:
        print("  WARNING: /jobs/ FAQ not found")
        return html
    for q, a_html, a_text in _faq_live(jobs):
        key = re.sub(r"[^a-z]+", "-", q.lower()).strip("-")
        item = f'<details data-faq="{key}"><summary>{escape(q)}</summary><p>{a_html}</p></details>'
        pat = re.compile(rf'<details data-faq="{key}">.*?</details>', re.S)
        if pat.search(html):
            html = pat.sub(lambda m: item, html, count=1)
        else:
            i = html.find("</section>", html.find('id="jobs-faq"'))
            html = html[:i] + item + html[i:]
        def fix_ld(m):
            try:
                data = json.loads(m.group(2))
            except Exception:
                return m.group(0)
            if data.get("@type") != "FAQPage":
                return m.group(0)
            ents = data.setdefault("mainEntity", [])
            ent = {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a_text}}
            for k, e in enumerate(ents):
                if e.get("name") == q:
                    ents[k] = ent
                    break
            else:
                ents.append(ent)
            return m.group(1) + json.dumps(data, ensure_ascii=False) + m.group(3)
        html = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', fix_ld, html, flags=re.S)
    return html


def upsert_jobs_browse_links(html: str, jobs: list[dict]) -> str:
    sectors = Counter(j["category"] for j in jobs)
    sector_links = "".join(f'<a href="{href}">{escape(name)} <span>({sectors[name]})</span></a>'
                           for name, href in SECTOR_HUBS.items() if sectors[name])
    towns = Counter(t for j in jobs if (t := _malta_town(j)))
    town_links = "".join(f'<a href="/jobs/?location={quote(name.lower())}">{escape(name)} <span>({count})</span></a>'
                         for name, count in sorted(towns.items(), key=lambda item: (-item[1], item[0])) if count >= 3)
    block = ('<!-- jobs-browse:start --><section class="jobs-browse" aria-label="Browse jobs by sector or town">'
             f'<div><h2>Browse jobs in Malta by sector</h2><nav>{sector_links}</nav></div>'
             f'<div><h2>Browse jobs in Malta by town</h2><nav>{town_links}</nav></div>'
             '</section><!-- jobs-browse:end -->')
    if BROWSE_RE.search(html):
        return BROWSE_RE.sub(lambda _: block, html, count=1)
    marker = '<div class="opening-load-more-wrap" id="opening-pagination"'
    pos = html.find(marker)
    return html[:pos] + block + html[pos:] if pos >= 0 else html


def upsert_jobs_sort(html: str) -> str:
    block = ('<!-- jobs-sort:start --><label class="jobs-sort" for="opening-sort"><span>Sort jobs</span>'
             '<select id="opening-sort"><option value="newest">Newest first</option>'
             '<option value="oldest">Oldest first</option><option value="title">Job title A–Z</option>'
             '</select></label><!-- jobs-sort:end -->')
    if SORT_RE.search(html):
        return SORT_RE.sub(lambda _: block, html, count=1)
    marker = '<div class="opening-board-count">'
    pos = html.find(marker)
    return html[:pos] + block + html[pos:] if pos >= 0 else html


def upsert_jobs_sort_script(html: str) -> str:
    script = ('<script id="jobs-week-2-sort">(function(){var select=document.getElementById("opening-sort");'
              'var grid=document.getElementById("opening-jobs-grid");if(!select||!grid)return;'
              'select.addEventListener("change",function(){var cards=Array.prototype.slice.call(grid.querySelectorAll("[data-opening-job]"));'
              'cards.sort(function(a,b){if(select.value==="title")return a.querySelector("h3").textContent.localeCompare(b.querySelector("h3").textContent);'
              'var diff=(a.getAttribute("data-date")||"").localeCompare(b.getAttribute("data-date")||"");return select.value==="oldest"?diff:-diff;});'
              'cards.forEach(function(card){grid.appendChild(card);});var category=document.getElementById("opening-category");'
              'if(category)category.dispatchEvent(new Event("change"));});})();</script>')
    html = re.sub(r'<script id="jobs-week-2-sort">.*?</script>', '', html, flags=re.S)
    return html.replace('</body>', script + '</body>', 1)


def update_jobs_page_meta(html: str, open_n: int, open_jobs: list[dict] | None = None) -> str:
    """Title, description, og/twitter and WebPage name on /jobs/: live open count + current month.

    Runs daily with the job sync, so the count and "(December 2026)" never go stale.
    """
    from datetime import datetime
    from zoneinfo import ZoneInfo

    month = datetime.now(ZoneInfo("Europe/Malta")).strftime("%B %Y")
    vac = "Vacancy" if open_n == 1 else "Vacancies"
    title = f"Jobs in Malta – {open_n} {vac}, Updated Daily ({month})"
    open_jobs = open_jobs or []
    today_mt = datetime.now(ZoneInfo("Europe/Malta")).date()
    week_ago = (today_mt - timedelta(days=7)).isoformat()
    new_7d = sum(1 for j in open_jobs if (j.get("date") or "") >= week_ago)  # same 7 days as "at a glance" and the New badge
    with_salary = sum(1 for j in open_jobs if j.get("salary"))
    new_part = f" ({new_7d} new this week)" if new_7d else ""
    desc = (f"Browse {open_n} jobs in Malta{new_part}. Hospitality, engineering, sales, finance and more. "
            f"{with_salary} with salary shown. EU and non-EU candidates welcome. Apply online.")
    social_title = f"Jobs in Malta – {open_n} Current {vac} | Outreach Recruitment"
    social_desc = (f"{open_n} current job vacancies in Malta — hospitality, finance, IT, healthcare, construction "
                   f"and more. EU and non-EU candidates welcome. Apply through Outreach Recruitment Agency Malta.")
    e = lambda t: escape(t, quote=True)
    subs = [
        (r"<title>[^<]*</title>", f"<title>{escape(title)}</title>"),
        (r'<meta content="[^"]*" name="description"/>', f'<meta content="{e(desc)}" name="description"/>'),
        (r'<meta content="[^"]*" property="og:title"/>', f'<meta content="{e(social_title)}" property="og:title"/>'),
        (r'<meta content="[^"]*" name="twitter:title"/>', f'<meta content="{e(social_title)}" name="twitter:title"/>'),
        (r'<meta content="[^"]*" property="og:description"/>', f'<meta content="{e(social_desc)}" property="og:description"/>'),
        (r'<meta content="[^"]*" name="twitter:description"/>', f'<meta content="{e(social_desc)}" name="twitter:description"/>'),
        (r'("@type": "(?:WebPage|CollectionPage)",\s*"name": ")[^"]*(")', None),
    ]
    for pat, rep in subs:
        if rep is None:
            html, k = re.subn(pat, lambda m: m.group(1) + title + m.group(2), html, count=1)
        else:
            html, k = re.subn(pat, lambda m, r=rep: r, html, count=1)
        if not k:
            print(f"  WARNING: /jobs/ meta tag not found: {pat[:40]}")
    return html

ITEMLIST_DESC_RE = re.compile(r'("@type": "ItemList",\s*(?:"@id": "[^"]*",\s*)?"name": "[^"]*",\s*"description": ")[^"]*(")')


def update_jobs_itemlist_description(html: str, all_jobs: list[dict]) -> str:
    """The ItemList lists every open job (numberOfItems = all cards); say so when some are abroad."""
    abroad = international_note(all_jobs)
    desc = ("Browse current job vacancies in Malta through Outreach Recruitment Agency"
            + (f", plus {abroad}." if abroad else "."))
    html, k = ITEMLIST_DESC_RE.subn(lambda m: m.group(1) + desc + m.group(2), html, count=1)
    if not k:
        print("  WARNING: /jobs/ ItemList description not found")
    return html


def update_jobs_sitemap(all_jobs: list[dict], today: str) -> None:
    jobs_sorted = sorted(all_jobs, key=lambda j: (j["date"], j["slug"]), reverse=True)
    entries = [
        '  <url>\n'
        f'    <loc>{BASE_URL}/jobs/</loc>\n'
        f'    <lastmod>{today}</lastmod>\n'
        '    <changefreq>daily</changefreq>\n'
        '    <priority>0.9</priority>\n'
        '  </url>\n'
    ]

    for job in jobs_sorted:
        entries.append(
            '  <url>\n'
            f'    <loc>{job_page_url(job["slug"])}</loc>\n'
            f'    <lastmod>{job.get("lastmod", job["date"])}</lastmod>\n'
            '    <changefreq>weekly</changefreq>\n'
            '    <priority>0.8</priority>\n'
            '  </url>\n'
        )

    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n\n'
        '  <!-- Job listing index -->\n'
        + "".join(entries)
        + '\n</urlset>\n'
    )
    SITEMAP_JOBS.write_text(xml, encoding="utf-8")
    print(f"  sitemaps/sitemap-jobs.xml — {len(all_jobs) + 1} URL(s)")


def update_sitemap_indexes(today: str) -> None:
    if SITEMAP_INDEX.exists():
        xml = SITEMAP_INDEX.read_text(encoding="utf-8")
        xml = re.sub(
            r'(<loc>https://outreachrecruitment\.net/sitemaps/sitemap-jobs\.xml</loc>\s*<lastmod>)\d{4}-\d{2}-\d{2}(</lastmod>)',
            rf'\g<1>{today}\2',
            xml,
            count=1,
        )
        SITEMAP_INDEX.write_text(xml, encoding="utf-8")
        print("  sitemap_index.xml — jobs sitemap lastmod refreshed")

    if SITEMAP_LEGACY.exists():
        xml = SITEMAP_LEGACY.read_text(encoding="utf-8")
        xml = re.sub(
            r'(<lastmod>)\d{4}-\d{2}-\d{2}(</lastmod>)',
            rf'\g<1>{today}\2',
            xml,
            count=1,
        )
        SITEMAP_LEGACY.write_text(xml, encoding="utf-8")
        print("  sitemap.xml — compatibility lastmod refreshed")


# ─────────────────────────────────────────────────────────────────────────────
# Entry point
# ─────────────────────────────────────────────────────────────────────────────

def main() -> None:
    jobs = load_jobs()
    today = date.today().isoformat()
    current_jobs = active_jobs(jobs, today)   # includes both open + closed
    open_jobs    = [j for j in current_jobs if not is_closed(j)]
    closed_jobs  = [j for j in current_jobs if is_closed(j)]
    expired_count = len(jobs) - len(current_jobs)
    print(f"Updating listings ({today}) — {len(open_jobs)} open, {len(closed_jobs)} closed, {expired_count} expired/hidden")
    # Public listing pages show only jobs that are still open.
    update_homepage(open_jobs)
    update_jobs_page(open_jobs, len(open_jobs))
    update_jobs_sitemap(open_jobs, today)   # don't index closed pages in sitemap
    update_sitemap_indexes(today)
    try:
        import build_job_collections  # hand-picked /jobs/<slug>/ lists (tools/job_collections.json)
        build_job_collections.build_all()
    except Exception as exc:  # must never block the main listing update
        print(f"  WARNING: job collections not updated: {exc}")
    try:
        import update_construction_hub
        update_construction_hub.main()
    except Exception as exc:  # hub refresh must never block the main listing update
        print(f"  WARNING: construction hub not updated: {exc}")
    print("\nDone. Run: git add -A && git commit -m 'Update job listings' && git push origin main")


if __name__ == "__main__":
    main()
