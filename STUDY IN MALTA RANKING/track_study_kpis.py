#!/usr/bin/env python3
"""Weekly SEO tracker for the Study in Malta campaign (landing page + News & Updates articles).

Reuses the existing tooling only:
  * Google Search Console + URL Inspection API  (service account, via tools/seo_course_automation.py)
  * GA4 Data API                                (existing tag G-FK09PDN6TK; GA4_PROPERTY_ID in tools/private/seo_automation.env)
  * Supabase seo_articles                       (Study in Malta campaign, read-only)
No tracking script is added to the website. No personal data is collected: only aggregates.

Writes / updates one row per week in "STUDY IN MALTA RANKING/22-WEEKLY-SEO-TRACKING.csv"
(a re-run for the same week replaces that week's row).

Usage:
  python3 "STUDY IN MALTA RANKING/track_study_kpis.py"                   # last full 7 days of final GSC data
  python3 "STUDY IN MALTA RANKING/track_study_kpis.py" --end 2026-12-27
  python3 "STUDY IN MALTA RANKING/track_study_kpis.py" --no-inspect      # skip URL Inspection (saves ~1 min)
  python3 "STUDY IN MALTA RANKING/track_study_kpis.py" --env /path/to/tools/private/seo_automation.env
  python3 "STUDY IN MALTA RANKING/track_study_kpis.py" --commit       # also git commit + push the CSV (Mondays, run_sync_agent.sh)
"""
import argparse, csv, datetime as dt, json, os, re, subprocess, sys, time, urllib.request
from pathlib import Path
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "tools"))
import seo_course_automation as S  # noqa: E402

CSV_PATH = HERE / "22-WEEKLY-SEO-TRACKING.csv"
BASE = "https://outreachrecruitment.net"
LANDING = "/study-in-malta"
CAMPAIGN_ID = "6b6c7011-9e7f-4159-b59d-713839afd87f"  # Supabase "Study in Malta" campaign
KEYWORDS = ["study in malta", "study in malta 2027", "study in malta for international students",
            "english courses in malta", "universities in malta", "malta student visa",
            "cost of studying in malta", "study and work in malta"]
# Same definitions as 20-GSC-PERFORMANCE-REPORT.md
STUDY_PAGE = re.compile(r"study|student|english-language|universit|mba|course|-programs|webinar|scholarship|ielts|college|"
                        r"is-malta-good|is-malta-a-good|why-malta-is-becoming|king-mba")
STUDY_QUERY = re.compile(r"stud(y|ies|ent)|universit|college|course|ielts|cambridge|\bmba\b|degree|bachelor|master|scholarship|"
                         r"diploma|tuition|campus|learn english|english (school|course|language|lesson|class)|language school|education|\bschool")
FIELDS = (["week_start", "week_end", "run_date", "site_clicks", "site_impr",
           "study_pages_clicks", "study_pages_impr", "study_pages_ctr", "study_pages_pos",
           "study_query_clicks", "study_query_impr", "study_query_pos",
           "landing_clicks", "landing_impr", "landing_pos"]
          + [f"kw_{i}_{k}" for i in range(1, len(KEYWORDS) + 1) for k in ("pos", "impr", "page")]
          + ["study_urls_in_sitemaps", "study_urls_indexed", "study_urls_not_indexed",
             "articles_published_this_week", "articles_published_total",
             "ga4_study_organic_sessions", "ga4_landing_sessions", "ga4_landing_organic_sessions",
             "consultation_clicks", "study_apply_clicks", "student_leads", "notes"])


def path(url):
    return url.replace(BASE, "").split("#")[0].split("?")[0] or "/"


def is_study_page(url):
    p = path(url)
    return bool(STUDY_PAGE.search(p)) and "job" not in p and "pre-departure" not in p


def is_study_query(q):
    return "outreach" not in q and not re.search(r"pre.?departure", q) and bool(STUDY_QUERY.search(q)) \
        and not re.search(r"\bjobs?\b|vacanc|hiring", q)


def agg(rows):
    c = sum(r["clicks"] for r in rows); i = sum(r["impressions"] for r in rows)
    pos = round(sum(r["position"] * r["impressions"] for r in rows) / i, 1) if i else ""
    return c, i, (round(100 * c / i, 2) if i else ""), pos


class GSC:
    def __init__(self):
        self.tok = S.google_token(["https://www.googleapis.com/auth/webmasters.readonly"])
        self.site = quote(S.SITE_URL, safe="")

    def query(self, start, end, dims, state="final"):
        rows, start_row = [], 0
        while True:
            body = {"startDate": str(start), "endDate": str(end), "dimensions": dims, "rowLimit": 25000,
                    "startRow": start_row, "dataState": state, "type": "web"}
            st, p = S.request_json(f"https://www.googleapis.com/webmasters/v3/sites/{self.site}/searchAnalytics/query",
                                   method="POST", headers={"Authorization": f"Bearer {self.tok}"}, body=body)
            if st != 200:
                raise RuntimeError(f"Search Console {st}: {p}")
            batch = p.get("rows", []); rows += batch
            if len(batch) < 25000:
                return rows
            start_row += 25000

    def inspect(self, url):
        st, p = S.request_json("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", method="POST",
                               headers={"Authorization": f"Bearer {self.tok}"},
                               body={"inspectionUrl": url, "siteUrl": S.SITE_URL})
        return p.get("inspectionResult", {}).get("indexStatusResult", {}) if st == 200 else {"verdict": f"ERROR {st}"}


def sitemap_study_urls():
    """Study URLs currently listed in the live sitemaps (pages + blog)."""
    urls = []
    for sm in ("sitemaps/sitemap-pages.xml", "sitemaps/sitemap-blog.xml"):
        with urllib.request.urlopen(f"{BASE}/{sm}", timeout=30) as r:
            urls += re.findall(r"<loc>([^<]+)</loc>", r.read().decode("utf-8", "ignore"))
    return sorted({u for u in urls if is_study_page(u)})


def ga4(start, end):
    pid = os.environ.get("GA4_PROPERTY_ID", "")
    if not pid:
        return None, "GA4_PROPERTY_ID missing"
    rep = S.ga4_report(pid, ["landingPagePlusQueryString", "sessionDefaultChannelGroup"], ["sessions"], start=str(start), end=str(end))
    study_org = landing = landing_org = 0
    for row in rep.get("rows", []):
        page, channel = [x["value"] for x in row["dimensionValues"]]
        n = int(float(row["metricValues"][0]["value"])); p = page.split("?")[0]
        if p.rstrip("/").removesuffix(".html") == LANDING:
            landing += n; landing_org += n if channel == "Organic Search" else 0
        if channel == "Organic Search" and is_study_page(p):
            study_org += n
    clicks = S.ga4_report(pid, ["linkDomain"], ["eventCount"], start=str(start), end=str(end),
                          dimension_filter={"filter": {"fieldName": "eventName", "stringFilter": {"matchType": "EXACT", "value": "click"}}})
    consult = apply_ = 0
    for row in clicks.get("rows", []):
        dom = row["dimensionValues"][0]["value"]; n = int(float(row["metricValues"][0]["value"]))
        consult += n if dom == "consultation.outreachstudy.eu" else 0
        apply_ += n if dom == "apply.outreachstudy.eu" else 0
    return {"ga4_study_organic_sessions": study_org, "ga4_landing_sessions": landing,
            "ga4_landing_organic_sessions": landing_org, "consultation_clicks": consult, "study_apply_clicks": apply_}, ""


def supabase_published(start, end):
    url, key = os.environ.get("SUPABASE_URL", ""), os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not url or not key:
        return "", "", "Supabase env missing"
    def get(q):
        req = urllib.request.Request(f"{url}/rest/v1/{q}", headers={"apikey": key, "Authorization": f"Bearer {key}"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read())
    base = f"seo_articles?select=slug,published_at,published_url&campaign_id=eq.{CAMPAIGN_ID}&status=eq.published"
    total = get(base)
    week = [a for a in total if a.get("published_at") and str(start) <= a["published_at"][:10] <= str(end)]
    return len(week), len(total), ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--end", help="last day (YYYY-MM-DD); default = latest final Search Console day")
    ap.add_argument("--no-inspect", action="store_true")
    ap.add_argument("--env", default=str(ROOT / "tools" / "private" / "seo_automation.env"))
    ap.add_argument("--commit", action="store_true", help="git commit + push the CSV")
    a = ap.parse_args()
    env = Path(a.env); S.load_env(env)
    cred = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "")
    if cred and not Path(cred).is_absolute() and not (ROOT / cred).exists():
        os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = str(env.resolve().parents[2] / cred)  # running from a worktree

    g = GSC(); notes = []
    if a.end:
        end = dt.date.fromisoformat(a.end)
    else:
        days = g.query(dt.date.today() - dt.timedelta(days=10), dt.date.today(), ["date"])
        end = dt.date.fromisoformat(days[-1]["keys"][0])
    start = end - dt.timedelta(days=6)
    row = {"week_start": str(start), "week_end": str(end), "run_date": str(dt.date.today())}

    site = g.query(start, end, [])
    row["site_clicks"], row["site_impr"] = (site[0]["clicks"], site[0]["impressions"]) if site else (0, 0)
    pages = g.query(start, end, ["page"])
    sp = [r for r in pages if is_study_page(r["keys"][0])]
    row["study_pages_clicks"], row["study_pages_impr"], row["study_pages_ctr"], row["study_pages_pos"] = agg(sp)
    queries = g.query(start, end, ["query"])
    c, i, _, p = agg([r for r in queries if is_study_query(r["keys"][0])])
    row["study_query_clicks"], row["study_query_impr"], row["study_query_pos"] = c, i, p
    c, i, _, p = agg([r for r in pages if path(r["keys"][0]) == LANDING])
    row["landing_clicks"], row["landing_impr"], row["landing_pos"] = c, i, p

    qp = g.query(start, end, ["query", "page"])
    for n, kw in enumerate(KEYWORDS, 1):
        hits = [r for r in qp if r["keys"][0].strip() == kw]
        tot = [r for r in queries if r["keys"][0].strip() == kw]
        best = max(hits, key=lambda r: r["impressions"]) if hits else None
        row[f"kw_{n}_pos"] = round(tot[0]["position"], 1) if tot else ""
        row[f"kw_{n}_impr"] = tot[0]["impressions"] if tot else 0
        row[f"kw_{n}_page"] = path(best["keys"][1]) if best else ""

    urls = sitemap_study_urls(); row["study_urls_in_sitemaps"] = len(urls)
    if a.no_inspect:
        row["study_urls_indexed"] = row["study_urls_not_indexed"] = ""; notes.append("URL Inspection skipped")
    else:
        bad = []
        for u in urls:
            r = g.inspect(u); time.sleep(0.3)
            if r.get("verdict") != "PASS":
                bad.append(f"{path(u)}={r.get('coverageState') or r.get('verdict')}")
        row["study_urls_indexed"] = len(urls) - len(bad); row["study_urls_not_indexed"] = "; ".join(bad)

    try:
        wk, total, err = supabase_published(start, end)
        row["articles_published_this_week"], row["articles_published_total"] = wk, total
        if err: notes.append(err)
    except Exception as e:  # keep the GSC row even if Supabase is down
        row["articles_published_this_week"] = row["articles_published_total"] = ""; notes.append(f"Supabase error: {e}")
    try:
        data, err = ga4(start, end)
        if data: row.update(data)
        if err: notes.append(err)
    except Exception as e:
        notes.append(f"GA4 error: {e}")
    row["student_leads"] = "n/a"
    notes.append("leads are captured on consultation.outreachstudy.eu (separate site): not measurable from this property")
    row["notes"] = " | ".join(notes)

    old = []
    if CSV_PATH.exists():
        with CSV_PATH.open(newline="") as f:
            old = [r for r in csv.DictReader(f) if r.get("week_end") != row["week_end"]]
    with CSV_PATH.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS); w.writeheader()
        for r in sorted(old + [row], key=lambda r: r["week_end"]):
            w.writerow({k: r.get(k, "") for k in FIELDS})
    print(json.dumps({k: row[k] for k in FIELDS if not k.startswith("kw_")}, indent=1))
    if a.commit:
        git = lambda *args: subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
        git("add", "--", str(CSV_PATH.relative_to(ROOT)))
        if git("diff", "--cached", "--quiet").returncode:
            git("commit", "-m", f"Study in Malta KPIs (week to {row['week_end']}): study clicks {row['study_pages_clicks']}, "
                                f"impr {row['study_pages_impr']}, consultation clicks {row.get('consultation_clicks', '-')}")
            git("pull", "--no-rebase", "--no-edit", "origin", "main")
            r = git("push", "origin", "main")
            print("pushed" if r.returncode == 0 else f"push failed: {r.stderr.strip()[:200]}")
    print("keywords:", [(kw, row[f"kw_{n}_pos"], row[f"kw_{n}_impr"], row[f"kw_{n}_page"]) for n, kw in enumerate(KEYWORDS, 1)])


if __name__ == "__main__":
    main()
