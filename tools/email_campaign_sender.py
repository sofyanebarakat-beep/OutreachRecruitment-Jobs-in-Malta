#!/usr/bin/env python3
"""Send queued email campaigns (Admin › Email Templates) through Google Workspace, slowly.

Runs every minute from the launch agent net.outreachrecruitment.email-sender (while the Mac is on).

* One email per recipient (never BCC), personalised greeting, plain-text part, unsubscribe link
  and List-Unsubscribe header: the things Gmail/Outlook look at before deciding "spam".
* Spacing: at most one email every `gap_seconds` (campaign setting, default 30 s, ±20 % jitter)
  across all campaigns, and at most `daily_cap` emails in any 24 hours.
* Every link is wrapped in https://outreachrecruitment.net/email/click/?t=<token>&u=<url> so
  Admin › Email Tracking can show who clicked what. Opens are not tracked (needs a server).
* Pause / cancel in Admin › Email Tracking takes effect before the next email.

Uses tools/sync_config.json (SMTP) and tools/private/seo_automation.env (Supabase service key),
the same files as tools/help_request_alerts.py. Exits quietly if the tables do not exist yet.
"""
from __future__ import annotations

import fcntl
import html as htmllib
import json
import random
import re
import smtplib
import sys
import time
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import formatdate, make_msgid
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://outreachrecruitment.net"
FROM = "Outreach Recruitment <noreply@outreachrecruitment.net>"
REPLY_TO = "hr@outreachrecruitment.net"
RUN_SECONDS = 55  # launchd starts us every 60 s
EU = set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH GB MC".split())


def env() -> dict:
    out = {}
    for line in (ROOT / "tools" / "private" / "seo_automation.env").read_text().splitlines():
        m = re.match(r"^([A-Z_]+)=(.*)$", line.strip())
        if m:
            out[m.group(1)] = m.group(2).strip().strip('"')
    return out


E = env()


def api(method: str, path: str, body=None, prefer: str = "return=minimal"):
    req = Request(E["SUPABASE_URL"].rstrip("/") + "/rest/v1/" + path, method=method,
                  data=json.dumps(body).encode() if body is not None else None,
                  headers={"apikey": E["SUPABASE_SERVICE_ROLE_KEY"], "Authorization": f"Bearer {E['SUPABASE_SERVICE_ROLE_KEY']}",
                           "Content-Type": "application/json", "Prefer": prefer})
    with urlopen(req, timeout=40) as r:
        raw = r.read()
        return json.loads(raw) if raw else None


def now() -> datetime:
    return datetime.now(timezone.utc)


def iso(d: datetime) -> str:
    return d.isoformat().replace("+00:00", "Z")


def eligibility(row: dict) -> str:
    return "eligible" if "eu_eligible" in (row.get("sources") or []) or str(row.get("country_code") or "").upper() in EU else "not_eligible"


def first_name(full: str | None) -> str:
    parts = (full or "").strip().split()
    return htmllib.escape(parts[0].capitalize()) if parts and len(parts[0]) > 1 else "there"


def personalise(camp: dict, send: dict) -> tuple[str, str]:
    """Return (html, text) for one recipient."""
    unsub = f"{SITE}/email/unsubscribe/?t={send['token']}"
    body = camp["html"].replace("{{FIRST_NAME}}", first_name(send.get("full_name"))).replace("{{UNSUBSCRIBE_URL}}", unsub)

    def wrap(m: re.Match) -> str:
        url = htmllib.unescape(m.group(2))
        if url.startswith(f"{SITE}/email/") or not url.startswith("http"):
            return m.group(0)
        return f'{m.group(1)}{SITE}/email/click/?t={send["token"]}&amp;u={quote(url, safe="")}{m.group(3)}'

    body = re.sub(r'(href=")([^"]+)(")', wrap, body)
    doc = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
           f'<title>{htmllib.escape(camp["subject"])}</title></head><body style="margin:0">{body}</body></html>')
    return doc, to_text(body)


def to_text(body: str) -> str:
    t = re.sub(r'<div style="display:none[^>]*>.*?</div>', "", body, flags=re.S)
    t = re.sub(r'<a [^>]*href="([^"]+)"[^>]*>(.*?)</a>',
               lambda m: f"{re.sub('<[^>]+>', '', m.group(2)).strip()} ({htmllib.unescape(m.group(1))})" if re.sub('<[^>]+>', '', m.group(2)).strip() else "", t, flags=re.S)
    t = re.sub(r"<br\s*/?>", "\n", t)
    t = re.sub(r"</(p|div|h1|h2)>", "\n\n", t)
    t = htmllib.unescape(re.sub(r"<[^>]+>", "", t))
    t = re.sub(r"[ \t]+", " ", t)
    return re.sub(r"\n\s*\n\s*(\n\s*)+", "\n\n", "\n".join(line.strip() for line in t.splitlines())).strip() + "\n"


def materialise(camp: dict) -> None:
    """Create one email_sends row per recipient when a queued campaign starts."""
    if camp["audience"] == "test":
        rows = [{"campaign_id": camp["id"], "email": camp["test_email"].lower(), "full_name": "Test"}]
    else:
        subs = api("GET", "job_alert_subscribers?select=id,email,full_name,country_code,sources&status=eq.active") or []
        rows = [{"campaign_id": camp["id"], "subscriber_id": s["id"], "email": s["email"].lower(), "full_name": s["full_name"]}
                for s in subs if eligibility(s) == camp["audience"]]
    for i in range(0, len(rows), 500):
        api("POST", "email_sends?on_conflict=campaign_id,email", rows[i:i + 500], prefer="resolution=ignore-duplicates,return=minimal")
    api("PATCH", f"email_campaigns?id=eq.{camp['id']}", {"status": "sending", "total": len(rows), "started_at": iso(now())})
    camp["status"] = "sending"
    print(f"email sender: campaign {camp['id']} started, {len(rows)} recipients")


def finish_if_done(camp: dict) -> bool:
    left = api("GET", f"email_sends?select=id&campaign_id=eq.{camp['id']}&status=eq.pending&limit=1")
    if not left:
        api("PATCH", f"email_campaigns?id=eq.{camp['id']}", {"status": "sent", "finished_at": iso(now())})
        print(f"email sender: campaign {camp['id']} finished")
        return True
    return False


def main() -> int:
    lock = open(ROOT / "reports" / "logs" / ".email-sender.lock", "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        return 0  # previous run still sending
    started = time.monotonic()
    try:
        camps = api("GET", "email_campaigns?select=*&status=in.(queued,sending)&order=created_at.asc") or []
    except HTTPError as exc:
        if datetime.now().minute == 0:  # once an hour, not every minute
            print(f"email sender: skipped ({exc.code}; run supabase/migrations/20261201120000_email_campaigns.sql)")
        return 0
    except Exception as exc:  # offline
        print(f"email sender: skipped ({exc})")
        return 0
    if not camps:
        return 0
    # Test emails jump the queue.
    camps.sort(key=lambda c: (c["audience"] != "test", c["created_at"]))
    for c in camps:
        if c["status"] == "queued":
            materialise(c)

    cfg = json.loads((ROOT / "tools" / "sync_config.json").read_text())
    smtp = None
    sent_now = 0
    try:
        while time.monotonic() - started < RUN_SECONDS:
            camp = None
            for c in camps:
                fresh = (api("GET", f"email_campaigns?select=status&id=eq.{c['id']}") or [{}])[0]
                if fresh.get("status") == "sending" and not finish_if_done(c):
                    camp = c
                    break
            if not camp:
                break
            is_test = camp["audience"] == "test"
            if not is_test:
                last = api("GET", "email_sends?select=sent_at&status=eq.sent&order=sent_at.desc&limit=1") or []
                if last:
                    wait = camp["gap_seconds"] - (now() - datetime.fromisoformat(last[0]["sent_at"].replace("Z", "+00:00"))).total_seconds()
                    if wait > 0:
                        if time.monotonic() - started + wait > RUN_SECONDS:
                            break
                        time.sleep(wait + random.uniform(0, camp["gap_seconds"] * 0.2))
                day = api("GET", f"email_sends?select=id&status=eq.sent&sent_at=gte.{iso(now() - timedelta(hours=24))}&limit={camp['daily_cap']}") or []
                if len(day) >= camp["daily_cap"]:
                    print(f"email sender: daily cap {camp['daily_cap']} reached, continuing later")
                    break
            send = (api("GET", f"email_sends?select=*&campaign_id=eq.{camp['id']}&status=eq.pending&order=created_at.asc&limit=1") or [None])[0]
            if not send:
                continue
            if send.get("subscriber_id"):
                sub = (api("GET", f"job_alert_subscribers?select=status&id=eq.{send['subscriber_id']}") or [{}])[0]
                if sub.get("status") != "active":
                    api("PATCH", f"email_sends?id=eq.{send['id']}", {"status": "skipped", "error": "unsubscribed before sending"})
                    continue
            html_doc, text = personalise(camp, send)
            msg = EmailMessage()
            msg["Subject"] = ("[TEST] " if is_test else "") + camp["subject"]
            msg["From"], msg["To"], msg["Reply-To"] = FROM, send["email"], REPLY_TO
            msg["Date"], msg["Message-ID"] = formatdate(localtime=True), make_msgid(domain="outreachrecruitment.net")
            msg["List-Unsubscribe"] = f"<{SITE}/email/unsubscribe/?t={send['token']}>, <mailto:{REPLY_TO}?subject=Unsubscribe>"
            msg.set_content(text)
            msg.add_alternative(html_doc, subtype="html")
            try:
                if smtp is None:
                    smtp = smtplib.SMTP(cfg["smtp_host"], int(cfg["smtp_port"]), timeout=60)
                    smtp.starttls()
                    smtp.login(cfg["smtp_user"], cfg["smtp_pass"])
                smtp.sendmail(cfg["smtp_user"], [send["email"]], msg.as_string())
                api("PATCH", f"email_sends?id=eq.{send['id']}", {"status": "sent", "sent_at": iso(now()), "error": None})
                sent_now += 1
            except smtplib.SMTPRecipientsRefused as exc:
                api("PATCH", f"email_sends?id=eq.{send['id']}", {"status": "failed", "error": str(exc)[:500]})
            except (smtplib.SMTPException, OSError) as exc:
                # Gmail limit / network problem: keep the email pending, stop for this run.
                print(f"email sender: SMTP problem, will retry next run: {exc}")
                smtp = None
                break
    finally:
        if smtp:
            try:
                smtp.quit()
            except Exception:
                pass
    if sent_now:
        print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: sent {sent_now}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
