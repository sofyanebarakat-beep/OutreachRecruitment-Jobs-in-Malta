#!/usr/bin/env python3
"""Audit JobPosting structured data on every job page against Google's rules
and the careers-page fact sheets (tools/ats_snapshots/<uuid>.json).

Read-only. Usage:
  python3 tools/audit_jobposting.py            # summary
  python3 tools/audit_jobposting.py --json out.json
"""
from __future__ import annotations

import json
import re
import sys
from collections import Counter
from datetime import date
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
REG = json.loads((ROOT / "tools/jobs_registry.json").read_text())
SNAP = ROOT / "tools/ats_snapshots"
TODAY = date.today().isoformat()
EMPLOYMENT = {"FULL_TIME", "PART_TIME", "CONTRACTOR", "TEMPORARY", "INTERN", "VOLUNTEER", "PER_DIEM", "OTHER"}
UNITS = {"HOUR", "DAY", "WEEK", "MONTH", "YEAR"}
REQUIRED = ["title", "description", "datePosted", "hiringOrganization"]
# validThrough is not counted: open jobs without a verified employer deadline must omit it.
RECOMMENDED = ["employmentType", "identifier", "baseSalary", "directApply"]
TITLE_JUNK = re.compile(r"apply|urgent|hiring|immediate|€|\beur\b|salary|\bper (hour|month|year)\b|[!*|]|"
                        r"\b(in|–|-) ?malta\b|job in|jobs in|position closed", re.I)
COUNTRY = {"Malta": "MT", "France": "FR", "Italy": "IT", "United Kingdom": "GB", "Germany": "DE",
           "United Arab Emirates": "AE", "Spain": "ES", "Ireland": "IE", "Netherlands": "NL", "Belgium": "BE"}


def served(slug: str) -> Path | None:
    for p in (ROOT / f"jobs/{slug}.html", ROOT / f"jobs/{slug}/index.html"):
        if p.exists():
            return p
    return None


def postings(html: str) -> tuple[list[dict], int]:
    out, bad = [], 0
    for b in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', html, re.S | re.I):
        try:
            d = json.loads(b)
        except Exception:
            bad += 1
            continue
        stack = d if isinstance(d, list) else d.get("@graph", [d]) if isinstance(d, dict) else []
        for it in stack:
            if isinstance(it, dict) and it.get("@type") == "JobPosting":
                out.append(it)
    return out, bad


def visible(html: str) -> str:
    h = re.sub(r"<script.*?</script>|<style.*?</style>|<head.*?</head>", " ", html, flags=re.S | re.I)
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", h)))


def uuid_of(job: dict) -> str:
    m = re.search(r"/jobs/([0-9a-f-]{36})", job.get("apply_url", ""))
    return m.group(1) if m else ""


def audit_job(job: dict) -> dict:
    slug = job["slug"]
    status = (job.get("status") or "active").lower()
    r = {"slug": slug, "status": status, "title": job["title"], "errors": [], "warnings": [], "missing_rec": []}
    path = served(slug)
    if not path:
        r["errors"].append("no page file")
        return r
    r["file"] = path.relative_to(ROOT).as_posix()
    html = path.read_text(encoding="utf-8", errors="ignore")
    ps, bad = postings(html)
    if bad:
        r["errors"].append(f"{bad} JSON-LD block(s) do not parse")
    if len(ps) != 1:
        r["errors" if status == "active" or len(ps) > 1 else "warnings"].append(f"{len(ps)} JobPosting blocks")
    if not ps:
        return r
    p = ps[0]
    snap = {}
    u = uuid_of(job)
    if u and (SNAP / f"{u}.json").exists():
        snap = json.loads((SNAP / f"{u}.json").read_text())
    r["has_snapshot"] = bool(snap)
    for k in REQUIRED:
        if not p.get(k):
            r["errors"].append(f"missing {k}")
    jl = p.get("jobLocation")
    remote = p.get("jobLocationType") == "TELECOMMUTE"
    if not jl and not (remote and p.get("applicantLocationRequirements")):
        r["errors"].append("missing jobLocation")
    for k in RECOMMENDED:
        if k not in p:
            r["missing_rec"].append(k)
    # title
    t = str(p.get("title", ""))
    if TITLE_JUNK.search(t):
        r["warnings"].append(f"title has extra text: {t!r}")
    if snap and t and snap.get("title") and t.strip().lower() != snap["title"].strip().lower():
        r["warnings"].append(f"title differs from careers page: {t!r} vs {snap['title']!r}")
    # description
    d = str(p.get("description", ""))
    if len(re.sub(r"<[^>]+>", "", d)) < 200:
        r["warnings"].append("description shorter than 200 characters")
    # dates
    dp, vt = str(p.get("datePosted", ""))[:10], str(p.get("validThrough", ""))[:10]
    if dp > TODAY:
        r["errors"].append(f"datePosted in the future ({dp})")
    if snap.get("date_posted") and dp and dp != snap["date_posted"]:
        r["warnings"].append(f"datePosted {dp} differs from careers page {snap['date_posted']}")
    if status == "active" and vt and vt < TODAY:
        r["errors"].append(f"open job but validThrough in the past ({vt})")
    if status != "active" and (not vt or vt >= TODAY):
        r["errors"].append(f"closed job still eligible (validThrough {vt or 'missing'})")
    if status == "active" and vt and vt != str(job.get("application_deadline", ""))[:10]:
        r["errors"].append(f"open job has an unverified validThrough ({vt})")
    if vt:
        r["validThrough"] = vt
    # employment type
    et = p.get("employmentType")
    ets = et if isinstance(et, list) else [et] if et else []
    if any(e not in EMPLOYMENT for e in ets):
        r["errors"].append(f"invalid employmentType {et}")
    # hiring organization
    ho = p.get("hiringOrganization") or {}
    r["hiringOrganization"] = ho.get("name") if isinstance(ho, dict) else str(ho)
    # identifier
    if "identifier" in p:
        r["identifier"] = p["identifier"].get("value") if isinstance(p["identifier"], dict) else p["identifier"]
    # location
    locs = jl if isinstance(jl, list) else [jl] if jl else []
    r["locations"] = []
    for loc in locs:
        a = (loc or {}).get("address") or {}
        if isinstance(a, str):
            r["errors"].append("address is a string")
            continue
        r["locations"].append({k: a.get(k) for k in ("streetAddress", "addressLocality", "addressRegion",
                                                       "postalCode", "addressCountry")})
        if not a.get("addressCountry"):
            r["errors"].append("address missing addressCountry")
        if str(a.get("postalCode", "")).strip() in ("0000", "00000", "N/A", "-"):
            r["warnings"].append(f"placeholder postalCode {a.get('postalCode')!r}")
        if snap.get("country"):
            want = COUNTRY.get(snap["country"], snap["country"])
            got = a.get("addressCountry")
            got = got.get("name") if isinstance(got, dict) else got
            if got and got not in (want, snap["country"]):
                r["errors"].append(f"addressCountry {got} but careers page says {snap['country']}")
        if snap.get("city") and a.get("addressLocality"):
            norm = lambda s: re.sub(r"[^a-z]", "", s.lower().replace("ż", "z").replace("ġ", "g")
                                    .replace("ħ", "h").replace("ċ", "c").replace("għ", "gh"))
            if norm(snap["city"]) not in norm(a["addressLocality"]) and norm(a["addressLocality"]) not in norm(snap["city"]):
                r["warnings"].append(f"locality {a['addressLocality']!r} vs careers page {snap['city']!r}")
    if remote and not p.get("applicantLocationRequirements"):
        r["warnings"].append("TELECOMMUTE without applicantLocationRequirements")
    if snap.get("work_mode") and snap["work_mode"].lower().startswith("remote") and not remote:
        r["warnings"].append("careers page says remote but no TELECOMMUTE")
    if remote and snap.get("work_mode") and not snap["work_mode"].lower().startswith("remote"):
        r["errors"].append(f"TELECOMMUTE but careers page says {snap['work_mode']}")
    # salary
    bs = p.get("baseSalary")
    s = snap.get("salary") or {}
    if bs:
        v = bs.get("value") or {}
        cur, unit = bs.get("currency"), v.get("unitText")
        lo, hi = v.get("minValue", v.get("value")), v.get("maxValue", v.get("value"))
        r["salary"] = f"{lo}-{hi} {cur}/{unit}"
        if unit not in UNITS:
            r["errors"].append(f"salary unitText {unit!r}")
        if not cur:
            r["errors"].append("salary without currency")
        if snap:
            if not s.get("min") and not s.get("max"):
                r["errors"].append("salary in schema but none on careers page")
            else:
                try:
                    same = (abs(float(lo) - float(s.get("min") or s.get("max"))) < 0.01 and
                            abs(float(hi) - float(s.get("max") or s.get("min"))) < 0.01)
                except (TypeError, ValueError):
                    same = False
                if not same or (s.get("currency") and cur != s.get("currency")):
                    r["errors"].append(f"salary {r['salary']} vs careers page {s.get('min')}-{s.get('max')} "
                                       f"{s.get('currency')}/{s.get('unit')}")
                elif s.get("unit") and unit != s.get("unit"):
                    r["errors"].append(f"salary unit {unit} vs careers page {s.get('unit')}")
    elif snap and (s.get("min") or s.get("max")):
        r["warnings"].append(f"careers page salary {s.get('min')}-{s.get('max')} {s.get('currency')}/{s.get('unit')} "
                             "not in schema")
    # direct apply / apply link
    if p.get("directApply") is True:
        r["directApply"] = True
    vis = visible(html)
    if status == "active":
        if job.get("apply_url") and job["apply_url"] not in html:
            r["warnings"].append("apply_url from registry not on page")
        if t and t.split(" — ")[0].lower()[:25] not in vis.lower():
            r["warnings"].append("schema title not visible on page")
    return r


def main() -> int:
    res = [audit_job(j) for j in REG]
    act = [r for r in res if r["status"] == "active"]
    clo = [r for r in res if r["status"] != "active"]
    c = Counter()
    for r in act:
        c["valid" if not r["errors"] else "invalid"] += 1
        c["complete" if not r["errors"] and not r["missing_rec"] else "incomplete"] += 1
    print(f"active {len(act)}: valid {c['valid']}, invalid {c['invalid']}, fully complete {c['complete']}")
    print(f"closed/expired {len(clo)}: still eligible {sum(any('still eligible' in e for e in r['errors']) for r in clo)}")
    for label, rows in (("ACTIVE errors", act), ("CLOSED errors", clo)):
        print(f"\n{label}:")
        for k, v in Counter(re.sub(r"[\d.]+|'.*?'|\(.*?\)|\{.*?\}", "#", e) for r in rows for e in r["errors"]).most_common(25):
            print(f"  {v:4} {k}")
    print("\nACTIVE warnings:")
    for k, v in Counter(re.sub(r"[\d.]+|'.*?'|\".*?\"|\(.*?\)", "#", w) for r in act for w in r["warnings"]).most_common(25):
        print(f"  {v:4} {k}")
    print("\nACTIVE missing recommended:", Counter(m for r in act for m in r["missing_rec"]).most_common())
    print("hiringOrganization (active):", Counter(r.get("hiringOrganization") for r in act).most_common(6))
    print("validThrough (active):", Counter(r.get("validThrough") for r in act).most_common(6))
    print("countries (active):", Counter(l.get("addressCountry") if not isinstance(l.get("addressCountry"), dict)
                                         else l["addressCountry"].get("name") for r in act for l in r.get("locations", [])).most_common())
    print("postalCode (active):", Counter(l.get("postalCode") for r in act for l in r.get("locations", [])).most_common(5))
    print("with snapshot:", sum(1 for r in act if r.get("has_snapshot")), "| directApply true:",
          sum(1 for r in act if r.get("directApply")), "| salary in schema:", sum(1 for r in act if r.get("salary")))
    if "--json" in sys.argv:
        Path(sys.argv[sys.argv.index("--json") + 1]).write_text(json.dumps(res, indent=1, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
