#!/usr/bin/env python3
"""Send queued email campaigns (Admin › Email Templates) through Google Workspace, slowly.

Runs every minute from the launch agent net.outreachrecruitment.email-sender (while the Mac is on).

* One email per recipient (never BCC), personalised greeting, plain-text part, unsubscribe link
  and List-Unsubscribe header: the things Gmail/Outlook look at before deciding "spam".
* Daily drip: at most `daily_cap` emails (default 50) per Malta calendar day across all campaigns,
  sent only between 08:00 and 20:00 Malta time at irregular moments: each gap is the time left
  in today's window divided by the emails left for today, times a random factor 0.3–1.7 (fixed
  per email, so it doesn't change between runs). Test emails skip all of this.
* Every link is wrapped in https://outreachrecruitment.net/email/click/?t=<token>&u=<url> so
  Admin › Email Tracking can show who clicked what. Opens are not tracked (needs a server).
* Pause / cancel in Admin › Email Tracking takes effect before the next email.

Uses tools/sync_config.json (SMTP) and tools/private/seo_automation.env (Supabase service key),
the same files as tools/help_request_alerts.py. Exits quietly if the tables do not exist yet.
"""
from __future__ import annotations

import email as emaillib
import fcntl
import imaplib
import hashlib
import html as htmllib
import json
import random
import re
import smtplib
import sys
import time
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.header import decode_header, make_header
from email.utils import formatdate, make_msgid, parseaddr
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://outreachrecruitment.net"
FROM = "Outreach Recruitment <noreply@outreachrecruitment.net>"
REPLY_TO = "sbarakat@outreachrecruitment.net"
MALTA = ZoneInfo("Europe/Malta")
WINDOW = (8, 20)  # send only between 08:00 and 20:00 Malta time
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


def parse_ts(v: str) -> datetime:
    """Parse a Supabase timestamptz. Python < 3.11 fromisoformat needs exactly 0/3/6 fraction digits."""
    v = v.replace("Z", "+00:00")
    m = re.match(r"^(.*?T\d\d:\d\d:\d\d)(?:\.(\d+))?(.*)$", v)
    if m:
        v = m.group(1) + (("." + (m.group(2) + "000000")[:6]) if m.group(2) else "") + m.group(3)
    return datetime.fromisoformat(v)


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


def unsubscribed_emails() -> set[str]:
    """Every address that unsubscribed — by any subscriber row or any campaign's unsubscribe link."""
    rows = api("GET", "job_alert_subscribers?select=email&status=neq.active&limit=100000") or []
    rows += api("GET", "email_sends?select=email&unsubscribed_at=not.is.null&limit=100000") or []
    return {r["email"].strip().lower() for r in rows if r.get("email")}


def is_unsubscribed(email: str) -> bool:
    e = quote(email.strip().lower().replace("_", "\\_"))
    return bool(api("GET", f"job_alert_subscribers?select=id&email=ilike.{e}&status=neq.active&limit=1")
                or api("GET", f"email_sends?select=id&email=ilike.{e}&unsubscribed_at=not.is.null&limit=1"))


def materialise(camp: dict) -> None:
    """Create one email_sends row per recipient when a queued campaign starts."""
    if camp["audience"] == "test":
        rows = [{"campaign_id": camp["id"], "email": camp["test_email"].lower(), "full_name": "Test"}]
    else:
        subs = api("GET", "job_alert_subscribers?select=id,email,full_name,country_code,sources&status=eq.active") or []
        blocked = unsubscribed_emails()
        rows = [{"campaign_id": camp["id"], "subscriber_id": s["id"], "email": s["email"].lower(), "full_name": s["full_name"]}
                for s in subs if eligibility(s) == camp["audience"] and s["email"].lower() not in blocked]
    for i in range(0, len(rows), 500):
        api("POST", "email_sends?on_conflict=campaign_id,email", rows[i:i + 500], prefer="resolution=ignore-duplicates,return=minimal")
    api("PATCH", f"email_campaigns?id=eq.{camp['id']}", {"status": "sending", "total": len(rows), "started_at": iso(now())})
    camp["status"] = "sending"
    print(f"email sender: campaign {camp['id']} started, {len(rows)} recipients")


def due(camp: dict, send: dict) -> tuple[bool, str]:
    """Is it time for this email under the daily drip (cap per Malta day, random times 08–20)?"""
    local = datetime.now(MALTA)
    start = local.replace(hour=WINDOW[0], minute=0, second=0, microsecond=0)
    end = local.replace(hour=WINDOW[1], minute=0, second=0, microsecond=0)
    if not start <= local < end:
        return False, "outside 08:00–20:00 Malta"
    cap = camp["daily_cap"]
    today = api("GET", f"email_sends?select=sent_at&status=eq.sent&sent_at=gte.{iso(start.astimezone(timezone.utc))}&order=sent_at.desc&limit={cap}") or []
    if len(today) >= cap:
        return False, f"daily cap {cap} reached"
    ref = parse_ts(today[0]["sent_at"]).astimezone(MALTA) if today else start
    base = (end - ref).total_seconds() / (cap - len(today))
    if not today:
        base = min(base, 3600)  # first email of the day: some time in the first ~1.5 h
    factor = 0.3 + (int(hashlib.sha1(send["id"].encode()).hexdigest()[:8], 16) % 1000) / 1000 * 1.4
    target = min(ref + timedelta(seconds=base * factor), end - timedelta(minutes=2))
    return local >= target, f"next at {target:%H:%M}"


def finish_if_done(camp: dict) -> bool:
    left = api("GET", f"email_sends?select=id&campaign_id=eq.{camp['id']}&status=eq.pending&limit=1")
    if not left:
        api("PATCH", f"email_campaigns?id=eq.{camp['id']}", {"status": "sent", "finished_at": iso(now())})
        print(f"email sender: campaign {camp['id']} finished")
        return True
    return False


# ── Unsubscribe requests that arrive by email ───────────────────────────────────────────────
# Gmail's own "Unsubscribe" button (next to the sender name) uses the mailto in List-Unsubscribe:
# it emails REPLY_TO with the subject "Unsubscribe". People also reply "unsubscribe" / "remove me".
# Every 5 minutes the inbox is searched (read-only: nothing is marked, moved or deleted) and the
# sender of each request is unsubscribed — only if that address is on the subscriber list.
UNSUB_STATE = ROOT / "tools" / "private" / "email-unsub-inbox.json"
STOP_WORDS = re.compile(r"\b(unsubscribe|remove me|stop sending|stop emailing|no more emails|take me off)\b", re.I)


def own_text(msg) -> str:
    """The reply's own words: plain-text body cut before the quoted original email."""
    part = next((p for p in msg.walk() if p.get_content_type() == "text/plain"), None)
    if part is None:
        part = next((p for p in msg.walk() if p.get_content_type() == "text/html"), None)
    if part is None:
        return ""
    raw = part.get_payload(decode=True) or b""
    text = raw.decode(part.get_content_charset() or "utf-8", "replace")
    if part.get_content_type() == "text/html":
        text = re.sub(r"(?is)<blockquote.*", "", text)
        text = re.sub(r"(?s)<[^>]+>", " ", htmllib.unescape(text))
    keep = []
    for line in text.splitlines():
        if line.lstrip().startswith(">") or re.match(r"\s*(On .*(wrote:|\b20\d\d\b)|Le .*a écrit|-{2,}\s*Original Message|_{5,}|From:\s)", line):
            break
        keep.append(line)
    return "\n".join(keep)[:2000]


def unsubscribe_requests(box, campaign_subjects: list[str]) -> list[tuple[str, str]]:
    """(message-id, sender) of every unsubscribe request in the last 3 days."""
    def search(raw: str) -> list[bytes]:
        typ, data = box.search(None, "X-GM-RAW", '"' + raw.replace('"', '\\"') + '"')
        return data[0].split() if typ == "OK" and data and data[0] else []
    base = "newer_than:3d -from:outreachrecruitment.net "
    found = []
    # 1) Gmail's Unsubscribe button / a mail titled "Unsubscribe": the subject is the request.
    for num in search(base + "subject:unsubscribe"):
        typ, msg = box.fetch(num, "(BODY.PEEK[HEADER.FIELDS (FROM SUBJECT MESSAGE-ID)])")
        head = emaillib.message_from_bytes(msg[0][1])
        if re.match(r"^\s*(re:\s*)?unsubscribe\b", str(make_header(decode_header(head.get("Subject") or ""))), re.I):
            found.append(((head.get("Message-ID") or "").strip(), head.get("From", "")))
    # 2) A reply to a campaign whose own words (not the quoted email, whose footer says
    #    "Unsubscribe") ask to stop.
    # IMAP search is ASCII-only: use the subject's longest plain-text run ("New job openings in Malta").
    plain = {max(re.split(r"[^A-Za-z0-9 ,.!?'&-]+", s), key=len).strip()[:80] for s in campaign_subjects if s}
    for subj in {p for p in plain if len(p) >= 12}:
        for num in search(base + f'subject:"{subj}"'):
            typ, msg = box.fetch(num, "(BODY.PEEK[])")
            full = emaillib.message_from_bytes(msg[0][1])
            if STOP_WORDS.search(own_text(full)):
                found.append(((full.get("Message-ID") or "").strip(), full.get("From", "")))
    return found


def unsubscribe_address(addr: str) -> bool:
    """Unsubscribe one address everywhere. True if it was on the list."""
    e = quote(addr)
    hit = api("PATCH", f"job_alert_subscribers?email=eq.{e}&status=eq.active", {"status": "unsubscribed"}, prefer="return=representation") or []
    sends = api("PATCH", f"email_sends?email=eq.{e}&unsubscribed_at=is.null", {"unsubscribed_at": iso(now())}, prefer="return=representation") or []
    api("PATCH", f"email_sends?email=eq.{e}&status=eq.pending", {"status": "skipped", "error": "unsubscribed (email request)"})
    return bool(hit or sends)


def process_unsubscribe_inbox(cfg: dict) -> None:
    state = json.loads(UNSUB_STATE.read_text()) if UNSUB_STATE.exists() else {"last": 0, "seen": []}
    if time.time() - state.get("last", 0) < 300:
        return
    state["last"] = time.time()
    seen = set(state.get("seen", []))
    done = 0
    try:
        box = imaplib.IMAP4_SSL("imap.gmail.com", 993, timeout=30)
        box.login(cfg["smtp_user"], cfg["smtp_pass"])
        box.select("INBOX", readonly=True)
        subjects = [c["subject"] for c in api("GET", "email_campaigns?select=subject&audience=neq.test&order=created_at.desc&limit=20") or []]
        for mid, sender in unsubscribe_requests(box, subjects):
            if not mid or mid in seen:
                continue
            seen.add(mid)
            addr = parseaddr(sender)[1].strip().lower()
            if addr and "@" in addr and unsubscribe_address(addr):
                done += 1
        box.logout()
    except Exception as exc:  # offline / IMAP hiccup: try again in 5 minutes
        print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: inbox check failed ({type(exc).__name__})")
    state["seen"] = sorted(seen)[-2000:]
    UNSUB_STATE.parent.mkdir(parents=True, exist_ok=True)
    UNSUB_STATE.write_text(json.dumps(state))
    if done:  # no addresses in the log: reports/logs is committed to a public repo
        print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: unsubscribed {done} person(s) who asked by email")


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
    cfg = json.loads((ROOT / "tools" / "sync_config.json").read_text())
    process_unsubscribe_inbox(cfg)
    if not camps:
        return 0
    # Test emails jump the queue.
    camps.sort(key=lambda c: (c["audience"] != "test", c["created_at"]))
    for c in camps:
        if c["status"] == "queued":
            materialise(c)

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
            send = (api("GET", f"email_sends?select=*&campaign_id=eq.{camp['id']}&status=eq.pending&order=created_at.asc&limit=1") or [None])[0]
            if not send:
                continue
            if not is_test:
                ok, why = due(camp, send)
                if not ok:
                    if datetime.now().minute == 0:
                        print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: waiting ({why})")
                    break
            # Checked right before every email, by address: an unsubscribe from any campaign,
            # the admin list or a duplicate sign-up blocks every future email.
            if not is_test and is_unsubscribed(send["email"]):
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
