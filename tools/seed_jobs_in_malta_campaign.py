#!/usr/bin/env python3
"""Create / update the "Jobs in Malta – Ranking Campaign" and its topics in Supabase.

Source of truth: tools/campaigns/jobs_in_malta_ranking.json (campaign settings + 48 topics,
12 weeks x 4 slots). Idempotent: the campaign is matched by name, topics by keyword; topics
that already exist (in any campaign) are left alone so nothing is duplicated.

Usage: python3 tools/seed_jobs_in_malta_campaign.py   (uses tools/private/seo_automation.env)
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from urllib.parse import quote
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
PLAN = json.loads((ROOT / "tools" / "campaigns" / "jobs_in_malta_ranking.json").read_text())


def env() -> dict:
    out = {}
    for line in (ROOT / "tools" / "private" / "seo_automation.env").read_text().splitlines():
        m = re.match(r"^([A-Z_]+)=(.*)$", line.strip())
        if m:
            out[m.group(1)] = m.group(2).strip().strip('"')
    return out


E = env()


def rest(method: str, path: str, body=None):
    req = Request(E["SUPABASE_URL"].rstrip("/") + "/rest/v1/" + path, method=method,
                  data=json.dumps(body).encode() if body is not None else None,
                  headers={"apikey": E["SUPABASE_SERVICE_ROLE_KEY"], "Authorization": f"Bearer {E['SUPABASE_SERVICE_ROLE_KEY']}",
                           "Content-Type": "application/json", "Prefer": "return=representation"})
    try:
        with urlopen(req, timeout=40) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except HTTPError as e:
        raise RuntimeError(f"{method} {path.split('?')[0]} -> {e.code}: {e.read().decode()[:400]}") from None


def topic_notes(t: dict) -> str:
    return "\n".join([
        f"Slot: {t['slot']} (week {t['week']})",
        f"Audience: {t['audience']}",
        f"Focus: {t['focus']}",
        f"Hub: {t['hub']}",
        f"Job categories: {'; '.join(t['job_categories']) or '-'}",
        f"Job keywords: {'; '.join(t['job_keywords']) or '-'}",
        f"Image: {t['image']}",
    ])


def main() -> int:
    c = PLAN["campaign"]
    found = rest("GET", f"seo_campaigns?select=id&name=eq.{quote(c['name'])}") or []
    if found:
        cid = found[0]["id"]
        rest("PATCH", f"seo_campaigns?id=eq.{cid}", c)
        print(f"campaign updated: {cid}")
    else:
        cid = rest("POST", "seo_campaigns", c)[0]["id"]
        print(f"campaign created: {cid}")
    existing = {t["keyword"].lower(): t for t in rest("GET", "seo_topics?select=id,keyword,status,campaign_id&limit=10000") or []}
    # An unused idea with no campaign is adopted into this campaign instead of being skipped.
    for t in PLAN["topics"]:
        old = existing.get(t["keyword"].lower())
        if old and not old.get("campaign_id") and old.get("status") == "idea":
            rest("PATCH", f"seo_topics?id=eq.{old['id']}", {"campaign_id": cid, "status": "approved", "priority": 100 - t["order"],
                 "suggested_title": t["title"], "notes": topic_notes(t), "category": c["category"], "target_location": c["target_location"]})
            print(f"adopted existing idea: {t['keyword']}")
    rows = [{
        "keyword": t["keyword"], "suggested_title": t["title"], "intent": "informational",
        "campaign_id": cid, "service_id": c.get("service_id"), "target_location": c["target_location"],
        "priority": 100 - t["order"], "status": "approved", "category": c["category"], "notes": topic_notes(t),
    } for t in PLAN["topics"] if t["keyword"].lower() not in existing]
    if rows:
        rest("POST", "seo_topics", rows)
    print(f"topics added: {len(rows)}, already present: {len(PLAN['topics']) - len(rows)}")
    print(json.dumps({"campaign_id": cid}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
