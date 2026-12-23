"""
Normalize JobPosting JSON-LD so Google Search Console stops flagging
"Invalid enum value" warnings (Enhancements -> Job postings).

Google only accepts:
  experienceRequirements: OccupationalExperienceRequirements{monthsOfExperience}
                          or the literal string "no requirements"
  educationRequirements:  EducationalOccupationalCredential{credentialCategory}
                          with credentialCategory in VALID_CREDENTIALS,
                          or the literal string "no requirements"

Free-text values ("Previous experience as a Chef...", "O-Level standard...")
and credentialCategory "no requirements" are invalid. This script maps them to
valid values WITHOUT inventing anything:
  * a number of years/months stated in the text -> monthsOfExperience
  * "preferred / an asset / advantage / not mandatory" -> "no requirements"
  * required but no duration stated -> the field is removed (the human-readable
    requirement stays on the page and in "qualifications")

It also fixes small baseSalary / address shape problems:
  * baseSalary value as a text range ("PLN 21,000 - 24,000") -> min/max numbers
  * baseSalary with only minValue -> value (the source's stated figure)
  * placeholder address parts are removed, never added: postalCode "0000" and a
    streetAddress that only repeats the town or country ("Luqa, Malta") are not
    real addresses (Google: no false location data). Malta addresses without a
    region get addressRegion "Malta".
  * hiringOrganization "Outreach Recruitment" becomes {"name": "confidential"}:
    Outreach recruits on behalf of undisclosed clients, and Google asks staffing
    agencies hiring for an anonymous employer to use the value "confidential".
  * directApply becomes false on pages with the residence check (job-eligibility-gate):
    Google's direct apply means no intermediate steps and no information given twice.

baseSalary is never added when the source gives no salary.

Usage:  python3 tools/normalize_jobposting_enums.py [--dry-run]
Import: from normalize_jobposting_enums import normalize_posting, normalize_html
Idempotent.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VALID_CREDENTIALS = {
    "high school", "associate degree", "bachelor degree",
    "professional certificate", "postgraduate degree",
}
NO_REQ = "no requirements"

NUM_WORDS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10, "twelve": 12,
}
OPTIONAL_RE = re.compile(
    r"\bpreferred\b|an asset|advantage|not mandatory|not essential|not a requirement|"
    r"would be considered|will be considered|is considered|not specified|"
    r"no minimum|entry level|internship|trainee|however, individuals",
    re.I,
)


def _months(text: str) -> int | None:
    t = text.lower()
    for w, n in NUM_WORDS.items():
        t = re.sub(rf"\b{w}\b", str(n), t)
    found = []
    for num, unit in re.findall(r"(\d+)\s*(?:\+|[–-]\s*\d+)?\s*(?:\+)?\s*(years?|yrs?|months?)", t):
        n = int(num)
        found.append(n * 12 if unit.startswith(("y",)) else n)
    return min(found) if found else None


def experience_value(value):
    """Return a valid experienceRequirements value, or None to drop the field."""
    if isinstance(value, dict):
        if value.get("@type") == "OccupationalExperienceRequirements" and value.get("monthsOfExperience"):
            return value
        return None
    if not isinstance(value, str) or not value.strip():
        return None
    if value.strip().lower() == NO_REQ:
        return NO_REQ
    months = _months(value)
    if months:
        return {"@type": "OccupationalExperienceRequirements", "monthsOfExperience": months}
    if OPTIONAL_RE.search(value):
        return NO_REQ
    return None


def credential_category(text: str) -> str | None:
    t = text.lower()
    if t.startswith("no formal") or "no formal" in t[:40] or t.strip() == NO_REQ:
        return NO_REQ
    if re.search(r"high school|\bo-level|\ba-level|secondary", t):
        return "high school"
    if OPTIONAL_RE.search(t):
        return NO_REQ
    if re.search(r"postgraduate|master'?s degree|\bphd\b|doctorate", t):
        return "postgraduate degree"
    if re.search(r"acca|professional qualification|level \d qualification|technical qualification|certificat|licen[cs]e", t):
        return "professional certificate"
    if re.search(r"diploma|\bhtd\b|mcast|associate", t):
        return "associate degree"
    if re.search(r"degree|bachelor|university", t):
        return "bachelor degree"
    return None


def education_value(value):
    """Return a valid educationRequirements value, or None to drop the field."""
    if isinstance(value, list):
        out = [v for v in (education_value(x) for x in value) if v]
        creds = [v for v in out if isinstance(v, dict)]
        return creds[0] if creds else (NO_REQ if out else None)
    if isinstance(value, dict):
        cat = str(value.get("credentialCategory", "")).strip().lower()
        if cat in VALID_CREDENTIALS:
            return {**value, "credentialCategory": cat}
        mapped = credential_category(cat) if cat else None
    elif isinstance(value, str) and value.strip():
        mapped = credential_category(value)
    else:
        return None
    if mapped is None:
        return None
    if mapped == NO_REQ:
        return NO_REQ
    return {"@type": "EducationalOccupationalCredential", "credentialCategory": mapped}


def _num(s: str) -> float:
    n = float(s.replace(",", ""))
    return int(n) if n.is_integer() else n


def fix_salary(posting: dict) -> None:
    sal = posting.get("baseSalary")
    if not isinstance(sal, dict):
        return
    qv = sal.get("value")
    if not isinstance(qv, dict):
        return
    v = qv.get("value")
    if isinstance(v, str):
        cur = re.match(r"\s*([A-Z]{3})\b", v)
        nums = re.findall(r"\d[\d,]*(?:\.\d+)?", v)
        if cur and not sal.get("currency"):
            sal["currency"] = cur.group(1)
        if cur and sal.get("currency") != cur.group(1):
            sal["currency"] = cur.group(1)
        qv.pop("value")
        if len(nums) >= 2:
            qv["minValue"], qv["maxValue"] = _num(nums[0]), _num(nums[1])
        elif nums:
            qv["value"] = _num(nums[0])
        else:
            posting.pop("baseSalary")
            return
    if "minValue" in qv and "maxValue" not in qv and "value" not in qv:
        qv["value"] = qv.pop("minValue")


PLACEHOLDER_POSTCODES = {"0000", "00000", "n/a", "na", "-", "tbc"}
COUNTRY_NAMES = {"MT": "Malta", "FR": "France", "IT": "Italy", "GB": "United Kingdom", "DE": "Germany"}


def _plain(s: str) -> str:
    return re.sub(r"[^a-z]", "", str(s).lower())


def fix_address(posting: dict) -> None:
    locs = posting.get("jobLocation")
    for loc in (locs if isinstance(locs, list) else [locs]):
        if not isinstance(loc, dict):
            continue
        a = loc.get("address")
        if not isinstance(a, dict):
            continue
        if str(a.get("postalCode", "")).strip().lower() in PLACEHOLDER_POSTCODES:
            a.pop("postalCode")
        street = a.get("streetAddress")
        if street is not None:
            country = COUNTRY_NAMES.get(a.get("addressCountry"), a.get("addressCountry") or "")
            parts = [_plain(x) for x in str(street).split(",") if _plain(x)]
            fake = {_plain(a.get("addressLocality", "")), _plain(a.get("addressRegion", "")),
                    _plain(country), "malta", "gozo", ""}
            if all(p in fake for p in parts):
                a.pop("streetAddress")
        if a.get("addressCountry") == "MT":
            a.setdefault("addressRegion", "Malta")


AGENCY_NAMES = re.compile(r"^\s*outreach recruitment", re.I)


def fix_hiring_org(posting: dict) -> None:
    org = posting.get("hiringOrganization")
    name = org.get("name", "") if isinstance(org, dict) else str(org or "")
    if AGENCY_NAMES.search(name):
        posting["hiringOrganization"] = {"@type": "Organization", "name": "confidential"}


def fix_direct_apply(posting: dict, gated: bool) -> None:
    """Pages with the residence check (job-eligibility-gate.js) are not "direct apply" in Google's
    sense: the visitor gives their country, confirms, continues, then fills the form — information
    is provided more than once with an intermediate step. So directApply is false there."""
    if gated and posting.get("directApply") is not False:
        posting["directApply"] = False


def normalize_posting(p: dict, gated: bool = False) -> dict:
    if "experienceRequirements" in p:
        v = experience_value(p["experienceRequirements"])
        if v is None:
            p.pop("experienceRequirements")
        else:
            p["experienceRequirements"] = v
    if "educationRequirements" in p:
        v = education_value(p["educationRequirements"])
        if v is None:
            p.pop("educationRequirements")
        else:
            p["educationRequirements"] = v
    fix_salary(p)
    fix_address(p)
    fix_hiring_org(p)
    fix_direct_apply(p, gated)
    return p


def _walk(node, gated: bool = False) -> None:
    if isinstance(node, list):
        for x in node:
            _walk(x, gated)
    elif isinstance(node, dict):
        if node.get("@type") == "JobPosting":
            normalize_posting(node, gated)
        for k in ("@graph", "itemListElement", "item", "mainEntity"):
            if k in node:
                _walk(node[k], gated)


LD_RE = re.compile(r'(<script[^>]*type="application/ld\+json"[^>]*>)(.*?)(</script>)', re.S)


def normalize_html(html: str) -> str:
    gated = "job-eligibility-gate" in html  # residence check before the application form

    def repl(m):
        body = m.group(2)
        if "JobPosting" not in body:
            return m.group(0)
        try:
            data = json.loads(body)
        except json.JSONDecodeError:
            return m.group(0)
        before = json.dumps(data, sort_keys=True)
        _walk(data, gated)
        if json.dumps(data, sort_keys=True) == before:
            return m.group(0)
        lead = body[: len(body) - len(body.lstrip())]
        trail = body[len(body.rstrip()):]
        return m.group(1) + lead + json.dumps(data, indent=2, ensure_ascii=False) + trail + m.group(3)
    return LD_RE.sub(repl, html)


def main() -> None:
    dry = "--dry-run" in sys.argv
    changed = []
    for path in sorted((ROOT / "jobs").rglob("*.html")):
        html = path.read_text(encoding="utf-8")
        if "JobPosting" not in html:
            continue
        new = normalize_html(html)
        if new != html:
            changed.append(path.relative_to(ROOT))
            if not dry:
                path.write_text(new, encoding="utf-8")
    print(f"{'Would update' if dry else 'Updated'} {len(changed)} job pages")


if __name__ == "__main__":
    main()
