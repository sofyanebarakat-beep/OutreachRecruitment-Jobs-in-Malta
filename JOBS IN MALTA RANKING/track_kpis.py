#!/usr/bin/env python3
"""Weekly KPI tracker for ranking https://outreachrecruitment.net/jobs/ for "jobs in Malta".

Pulls Google Search Console (service account in tools/private/search-console-bot.json, same as
tools/seo_course_automation.py) and measures on-site signals from the repo, then:
  * writes   reports/jobs-in-malta-kpis/<date>.md   (human report)
  * appends  JOBS IN MALTA RANKING/kpi-tracker.csv  (one row per run, for charts)

Runs automatically every day from tools/run_sync_agent.sh (launchd, after the 07:00 job sync) with --commit.
One row per day in kpi-tracker.csv (a re-run the same day replaces that day's row).
Reports: reports/jobs-in-malta-kpis/latest.md every day + a dated copy on Mondays.

Usage:  python3 "JOBS IN MALTA RANKING/track_kpis.py"            # last 28 days (ending 3 days ago)
        python3 "JOBS IN MALTA RANKING/track_kpis.py" --days 7
        python3 "JOBS IN MALTA RANKING/track_kpis.py" --commit   # also commit + push the CSV and reports
No personal data is collected: only queries, pages and aggregate numbers.
"""
import argparse, csv, datetime as dt, json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "tools"))
import seo_course_automation as sca  # noqa: E402  (gsc_query, google_token, load_env)

TARGET = "https://outreachrecruitment.net/jobs/"
HOME = "https://outreachrecruitment.net/"
HEAD = "jobs in malta"
# Head + close variants that /jobs/ should own (not the homepage, not sector hubs)
CORE = ["jobs in malta", "malta jobs", "job vacancies malta", "vacancies malta", "jobs malta",
        "vacancies in malta", "job vacancies in malta", "careers malta", "jobs in malta for foreigners",
        "jobs in malta for eu citizens", "work in malta", "malta job vacancies", "find a job in malta"]
CLUSTER_RE = re.compile(r"\bmalta\b.*\b(jobs?|vacanc\w*|careers?|work|hiring|employment)\b|\b(jobs?|vacanc\w*|careers?|work|hiring|employment)\b.*\bmalta\b")
CSV_PATH = HERE / "kpi-tracker.csv"
OUT_DIR = ROOT / "reports" / "jobs-in-malta-kpis"
FIELDS = ["run_date", "start", "end", "head_pos_jobs", "head_pos_home", "head_ranking_page", "head_impr", "head_clicks",
          "core_impr", "core_clicks", "core_pos_jobs", "cluster_queries", "cluster_impr", "cluster_clicks",
          "jobs_page_clicks", "jobs_page_impr", "jobs_page_ctr", "jobs_page_pos", "jobs_page_queries", "jobs_top10_queries",
          "open_jobs", "jobs_with_salary", "internal_links_to_jobs", "exact_anchor_links", "jobs_page_words", "site_clicks", "site_impr"]


def wavg(rows, key="position"):
    i = sum(r["impressions"] for r in rows)
    return round(sum(r[key] * r["impressions"] for r in rows) / i, 1) if i else None


def norm(url):
    return url.split("#")[0].split("?")[0]


def gsc(days):
    sca.load_env(ROOT / "tools" / "private" / "seo_automation.env")
    tok = sca.google_token(["https://www.googleapis.com/auth/webmasters.readonly"])
    end = dt.date.today() - dt.timedelta(days=3)
    start = end - dt.timedelta(days=days - 1)
    S, E = start.isoformat(), end.isoformat()
    qp = sca.gsc_query(tok, S, E, ["query", "page"])
    pages = sca.gsc_query(tok, S, E, ["page"])
    site = sca.gsc_query(tok, S, E, [])
    return start, end, qp, pages, site[0] if site else {"clicks": 0, "impressions": 0}


def onsite():
    reg = json.loads((ROOT / "tools" / "jobs_registry.json").read_text(encoding="utf-8"))
    jobs = reg if isinstance(reg, list) else reg.get("jobs", list(reg.values()) if isinstance(reg, dict) else [])
    open_jobs = [j for j in jobs if isinstance(j, dict) and str(j.get("status") or "open").lower() not in ("closed", "expired")]
    with_salary = [j for j in open_jobs if any(j.get(k) for k in ("salary", "salary_text", "salary_min", "base_salary"))]
    links = exact = 0
    href = re.compile(r'<a\b[^>]*href="(?:https://outreachrecruitment\.net)?/jobs/?"[^>]*>(.*?)</a>', re.S | re.I)
    for p in ROOT.rglob("*.html"):
        if any(part in {"admin", "node_modules", ".git", "reports"} for part in p.parts):
            continue
        try:
            t = p.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for m in href.finditer(t):
            links += 1
            if "jobs in malta" in re.sub(r"<[^>]+>", " ", m.group(1)).lower():
                exact += 1
    page = (ROOT / "jobs" / "index.html").read_text(encoding="utf-8")
    body = re.sub(r"<(script|style|svg)\b.*?</\1>", " ", page, flags=re.S | re.I)
    words = len(re.sub(r"<[^>]+>", " ", body).split())
    return len(open_jobs), len(with_salary), links, exact, words


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--days", type=int, default=28)
    ap.add_argument("--commit", action="store_true", help="git commit + push the CSV and reports"); a = ap.parse_args()
    start, end, qp, pages, site = gsc(a.days)
    for r in qp:
        r["q"], r["page"] = r["keys"][0].strip().lower(), norm(r["keys"][1])
    head = [r for r in qp if r["q"] == HEAD]
    head_jobs = [r for r in head if r["page"].rstrip("/") == TARGET.rstrip("/")]
    head_home = [r for r in head if r["page"] == HOME]
    best = max(head, key=lambda r: r["impressions"], default=None)
    core = [r for r in qp if r["q"] in CORE]
    core_jobs = [r for r in core if r["page"].rstrip("/") == TARGET.rstrip("/")]
    cluster = [r for r in qp if CLUSTER_RE.search(r["q"])]
    jp = [r for r in pages if norm(r["keys"][0]).rstrip("/") == TARGET.rstrip("/")]
    jq = [r for r in qp if r["page"].rstrip("/") == TARGET.rstrip("/")]
    oj, sal, links, exact, words = onsite()
    jc, ji = sum(r["clicks"] for r in jp), sum(r["impressions"] for r in jp)
    row = {
        "run_date": dt.date.today().isoformat(), "start": start.isoformat(), "end": end.isoformat(),
        "head_pos_jobs": wavg(head_jobs), "head_pos_home": wavg(head_home),
        "head_ranking_page": (best["page"].replace("https://outreachrecruitment.net", "") if best else ""),
        "head_impr": sum(r["impressions"] for r in head), "head_clicks": sum(r["clicks"] for r in head),
        "core_impr": sum(r["impressions"] for r in core), "core_clicks": sum(r["clicks"] for r in core), "core_pos_jobs": wavg(core_jobs),
        "cluster_queries": len({r["q"] for r in cluster}), "cluster_impr": sum(r["impressions"] for r in cluster),
        "cluster_clicks": sum(r["clicks"] for r in cluster),
        "jobs_page_clicks": jc, "jobs_page_impr": ji, "jobs_page_ctr": round(100 * jc / ji, 2) if ji else 0,
        "jobs_page_pos": wavg(jp), "jobs_page_queries": len({r["q"] for r in jq}),
        "jobs_top10_queries": len({r["q"] for r in jq if r["position"] <= 10}),
        "open_jobs": oj, "jobs_with_salary": sal, "internal_links_to_jobs": links, "exact_anchor_links": exact,
        "jobs_page_words": words, "site_clicks": site["clicks"], "site_impr": site["impressions"],
    }
    old = []
    if CSV_PATH.exists():
        with CSV_PATH.open(newline="", encoding="utf-8") as f:
            old = [r for r in csv.DictReader(f)]
    if a.days == 28:  # only the standard window goes into the daily history
        hist = [r for r in old if r["run_date"] != row["run_date"]] + [{k: row[k] for k in FIELDS}]
        with CSV_PATH.open("w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=FIELDS); w.writeheader(); w.writerows(hist)
    prev = [r for r in old if r["run_date"] < row["run_date"]]
    base = prev[0] if prev else None
    week = next((r for r in reversed(prev) if r["run_date"] <= (dt.date.today() - dt.timedelta(days=7)).isoformat()), None)

    def delta(key, better="up"):
        out = []
        for lab, ref in (("7 d", week), ("start", base)):
            if not ref or ref.get(key) in (None, "") or row[key] in (None, ""):
                continue
            d = float(row[key]) - float(ref[key])
            good = d > 0 if better == "up" else d < 0
            out.append(f"{'+' if d > 0 else ''}{d:g} vs {lab}{' ✅' if d and good else ' ⚠️' if d else ''}")
        return " · ".join(out) or "—"

    top_jobs = sorted(jq, key=lambda r: -r["impressions"])[:25]
    lost = sorted([r for r in cluster if r["page"].rstrip("/") != TARGET.rstrip("/") and r["q"] in CORE], key=lambda r: -r["impressions"])[:15]
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    md = [f"# Jobs in Malta — KPI report {row['run_date']}", f"Search Console window: {row['start']} → {row['end']} ({a.days} days)\n",
          "| KPI | Value | Change | Target |", "|---|---|---|---|",
          f"| Page Google ranks for \"jobs in malta\" | `{row['head_ranking_page'] or '—'}` | {'✅ /jobs/ is the ranking page' if row['head_ranking_page'].rstrip('/') == '/jobs' else '—'} | `/jobs/` |",
          f"| /jobs/ position for \"jobs in malta\" | {row['head_pos_jobs'] or 'not shown'} | {delta('head_pos_jobs', 'down')} | ≤ 3 (then 1) |",
          f"| Homepage position for \"jobs in malta\" | {row['head_pos_home'] or 'not shown'} | {delta('head_pos_home', 'up')} | should fade as /jobs/ takes over |",
          f"| \"jobs in malta\" impressions / clicks | {row['head_impr']} / {row['head_clicks']} | clicks {delta('head_clicks')} | clicks > 0, CTR ≥ 10 % at top 3 |",
          f"| Core variants (malta jobs, vacancies malta…) impr / clicks | {row['core_impr']} / {row['core_clicks']} | /jobs/ pos {row['core_pos_jobs'] or '—'}: {delta('core_pos_jobs', 'down')} | /jobs/ avg pos ≤ 5 |",
          f"| Jobs+Malta cluster: queries / impr / clicks | {row['cluster_queries']} / {row['cluster_impr']} / {row['cluster_clicks']} | clicks {delta('cluster_clicks')} | +25 % per month |",
          f"| /jobs/ page clicks / impr / CTR / avg pos | {jc} / {ji} / {row['jobs_page_ctr']} % / {row['jobs_page_pos']} | clicks {delta('jobs_page_clicks')} | CTR ≥ 5 %, pos ≤ 8 |",
          f"| /jobs/ ranking queries (top 10) | {row['jobs_page_queries']} ({row['jobs_top10_queries']}) | top 10 {delta('jobs_top10_queries')} | top-10 count rising |",
          f"| Open jobs / with salary | {oj} / {sal} | salary {delta('jobs_with_salary')} | salary on ≥ 60 % |",
          f"| Internal links to /jobs/ (anchor \"jobs in Malta\") | {links} ({exact}) | — | keep, don't inflate |",
          f"| /jobs/ words (incl. cards) | {words} | {delta('jobs_page_words')} | + 900–1,300 words of guide text |",
          f"| Whole site clicks / impressions | {site['clicks']} / {site['impressions']} | clicks {delta('site_clicks')} | — |", "",
          "## Queries /jobs/ appears for", "| Query | Impr | Clicks | Pos |", "|---|---|---|---|"]
    md += [f"| {r['q']} | {r['impressions']} | {r['clicks']} | {r['position']:.1f} |" for r in top_jobs]
    md += ["", "## Core queries won by another page (should move to /jobs/)", "| Query | Page | Impr | Pos |", "|---|---|---|---|"]
    md += [f"| {r['q']} | {r['page'].replace('https://outreachrecruitment.net', '')} | {r['impressions']} | {r['position']:.1f} |" for r in lost]
    text = "\n".join(md) + "\n"
    (OUT_DIR / "latest.md").write_text(text, encoding="utf-8")
    if dt.date.today().weekday() == 0 or not any(OUT_DIR.glob("20*.md")):  # dated snapshot on Mondays
        (OUT_DIR / f"{row['run_date']}.md").write_text(text, encoding="utf-8")
    print("\n".join(md[:17]))
    if a.commit:
        git = lambda *args: subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
        git("add", "--", str(CSV_PATH.relative_to(ROOT)), str(OUT_DIR.relative_to(ROOT)))
        if git("diff", "--cached", "--quiet").returncode:
            git("commit", "-m", f"Jobs in Malta KPIs ({row['run_date']}): /jobs/ pos {row['head_pos_jobs'] or '-'}, ranking page {row['head_ranking_page'] or '-'}")
            git("pull", "--no-rebase", "--no-edit", "origin", "main")
            r = git("push", "origin", "main")
            print("pushed" if r.returncode == 0 else f"push failed: {r.stderr.strip()[:300]}")


if __name__ == "__main__":
    main()
