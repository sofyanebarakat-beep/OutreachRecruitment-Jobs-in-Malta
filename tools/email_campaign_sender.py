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
import csv
import hashlib
import io
import html as htmllib
import json
import random
import re
import smtplib
import sys
import time
import unicodedata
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


def api_all(path: str) -> list:
    """Every row of a GET. Supabase returns at most 1,000 rows per request whatever `limit` says."""
    rows: list = []
    while True:
        page = api("GET", f"{path}&order=id&limit=1000&offset={len(rows)}") or []
        rows += page
        if len(page) < 1000:
            return rows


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
    parts = unicodedata.normalize("NFKC", full or "").strip().split()  # 𝐍𝐚𝐦𝐞 → Name
    return htmllib.escape(parts[0].capitalize()) if parts and len(parts[0]) > 1 else "there"


def personalise(camp: dict, send: dict) -> tuple[str, str]:
    """Return (html, text) for one recipient."""
    unsub = f"{SITE}/email/unsubscribe/?t={send['token']}"
    meta = send.get("meta") or {}
    body = (camp["html"].replace("{{FIRST_NAME}}", first_name(send.get("full_name"))).replace("{{UNSUBSCRIBE_URL}}", unsub)
            .replace("{{FORM_NAME}}", htmllib.escape(re.sub(r"\s*[-–(]\s*copy\)?\s*$", "", meta.get("form_name") or "", flags=re.I) or "online"))
            .replace("{{PLATFORM}}", htmllib.escape(PLATFORMS.get((meta.get("platform") or "").lower(), "our website"))))
    body = drop_closed_jobs(body)

    def wrap(m: re.Match) -> str:
        url = htmllib.unescape(m.group(2))
        if url.startswith(f"{SITE}/email/") or not url.startswith("http"):
            return m.group(0)
        return f'{m.group(1)}{SITE}/email/click/?t={send["token"]}&amp;u={quote(url, safe="")}{m.group(3)}'

    body = re.sub(r'(href=")([^"]+)(")', wrap, body)
    if open_tracking_live():  # 1×1 image from the email-open Edge Function = "opened"
        pixel = (f'<img src="{E["SUPABASE_URL"].rstrip("/")}/functions/v1/email-open?t={send["token"]}" width="1" height="1" alt="" '
                 f'style="display:block;width:1px;height:1px;border:0;opacity:0">')
        body = body + pixel
    doc = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
           f'<title>{htmllib.escape(camp["subject"])}</title></head><body style="margin:0">{body}</body></html>')
    return doc, to_text(body)


PLATFORMS = {"fb": "Facebook", "facebook": "Facebook", "ig": "Instagram", "instagram": "Instagram",
             "msg": "Messenger", "wa": "WhatsApp"}


def closed_job_slugs() -> set[str]:
    """Jobs that are no longer open, from the local registry (kept current by the daily sync)."""
    try:
        reg = json.loads((ROOT / "tools" / "jobs_registry.json").read_text(encoding="utf-8"))
    except Exception:
        return set()
    jobs = reg if isinstance(reg, list) else reg.get("jobs", [])
    today = datetime.now(MALTA).date().isoformat()
    return {j["slug"] for j in jobs if str(j.get("status") or "active").lower() in ("closed", "expired")
            or (j.get("valid_through") or "9999-12-31") < today}


def drop_closed_jobs(body: str) -> str:
    """Remove job cards (<!--job:slug--> … <!--/job:slug-->) whose job has closed since the template was saved."""
    closed = closed_job_slugs()
    return re.sub(r"<!--job:([a-z0-9-]+)-->.*?<!--/job:\1-->\s*",
                  lambda m: "" if m.group(1) in closed else m.group(0), body, flags=re.S)


# ── Leads from a Google Sheet (Meta lead-form export) ─────────────────────────────────────────
LEADS_STATE = ROOT / "tools" / "private" / "email-sheet-leads.json"
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


def sheet_csv_url(url: str) -> str:
    m = re.search(r"/spreadsheets/d/([A-Za-z0-9_-]+)", url or "")
    if not m:
        raise ValueError("not a Google Sheets link")
    gid = re.search(r"[#?&]gid=(\d+)", url)
    return f"https://docs.google.com/spreadsheets/d/{m.group(1)}/export?format=csv&gid={gid.group(1) if gid else 0}"


def is_test_lead(email: str, name: str) -> bool:
    return bool(re.search(r"test lead|dummy data", name or "", re.I)) or email.endswith(("@meta.com", "@fb.com", "@example.com"))


def import_sheet_leads(camp: dict) -> None:
    """Add every new lead in the campaign's Google Sheet as a pending email (once per address)."""
    state = json.loads(LEADS_STATE.read_text()) if LEADS_STATE.exists() else {}
    if time.time() - state.get(camp["id"], 0) < 120:  # read the sheet every 2 minutes
        return
    state[camp["id"]] = time.time()
    LEADS_STATE.parent.mkdir(parents=True, exist_ok=True)
    LEADS_STATE.write_text(json.dumps(state))
    try:
        with urlopen(Request(sheet_csv_url(camp.get("source_url")), headers={"User-Agent": "Mozilla/5.0"}), timeout=30) as r:
            text = r.read().decode("utf-8-sig", "replace")
    except Exception as exc:
        if datetime.now().minute % 30 == 0:
            print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: could not read the leads sheet ({exc})")
        return
    if text.lstrip().startswith("<"):  # sign-in page: the sheet is not shared "anyone with the link"
        if datetime.now().minute % 30 == 0:
            print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: leads sheet is not readable (share it as 'Anyone with the link: Viewer')")
        return
    since = parse_ts(camp["leads_since"]) if camp.get("leads_since") else None
    blocked = unsubscribed_emails()
    rows, seen = [], set()
    for r in csv.DictReader(io.StringIO(text)):
        r = {(k or "").strip().lower(): (v or "").strip() for k, v in r.items()}
        email = r.get("email", "")
        if not EMAIL_RE.fullmatch(email):  # Meta exports sometimes shift columns: look in every cell
            email = next((m.group(0) for v in r.values() for m in [EMAIL_RE.search(v)] if m), "")
        email = email.lower()
        name = r.get("full_name") or " ".join(x for x in (r.get("first_name"), r.get("last_name")) if x)
        if not email or email in seen or email in blocked or is_test_lead(email, name):
            continue
        if since and r.get("created_time"):
            try:
                if datetime.fromisoformat(r["created_time"]) < since:
                    continue
            except ValueError:
                pass
        seen.add(email)
        rows.append({"campaign_id": camp["id"], "email": email, "full_name": name[:120] or None,
                     "meta": {"form_name": r.get("form_name", ""), "platform": r.get("platform", ""),
                              "lead_id": r.get("id", ""), "created_time": r.get("created_time", ""),
                              "campaign_name": r.get("campaign_name", "")}})
    if rows:
        api("POST", "email_sends?on_conflict=campaign_id,email", rows, prefer="resolution=ignore-duplicates,return=minimal")
    total = api_all(f"email_sends?select=id&campaign_id=eq.{camp['id']}")
    if len(total) != camp.get("total"):
        new = len(total) - (camp.get("total") or 0)
        api("PATCH", f"email_campaigns?id=eq.{camp['id']}", {"total": len(total)})
        camp["total"] = len(total)
        if new > 0:  # no addresses in the log (public repo)
            print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: {new} new lead(s) from the Google Sheet")


def lead_due(camp: dict) -> tuple[bool, str]:
    """Leads get their email soon after they arrive: 08:00–20:00 Malta, a short gap, a daily cap."""
    local = datetime.now(MALTA)
    start = local.replace(hour=WINDOW[0], minute=0, second=0, microsecond=0)
    if not start <= local < local.replace(hour=WINDOW[1], minute=0, second=0, microsecond=0):
        return False, "outside 08:00–20:00 Malta"
    today = api("GET", f"email_sends?select=sent_at&campaign_id=eq.{camp['id']}&status=eq.sent"
                       f"&sent_at=gte.{iso(start.astimezone(timezone.utc))}&order=sent_at.desc&limit={camp['daily_cap']}") or []
    if len(today) >= camp["daily_cap"]:
        return False, f"daily cap {camp['daily_cap']} reached"
    if today:
        # Spread out: the chosen gap ±30 %, different for every email, so leads never go out in a burst.
        jitter = 0.7 + (int(hashlib.sha1(f"{camp['id']}{len(today)}".encode()).hexdigest()[:6], 16) % 600) / 1000
        wait = camp["gap_seconds"] * jitter - (now() - parse_ts(today[0]["sent_at"])).total_seconds()
        if wait > 0:
            return False, f"next lead email in {int(wait // 60)} min"
    return True, ""


def personal_subject(subject: str, send: dict) -> str:
    """{{FIRST_NAME}} in a subject line; without a usable name the greeting part is dropped."""
    name = htmllib.unescape(first_name(send.get("full_name")))
    if name != "there":
        return subject.replace("{{FIRST_NAME}}", name)
    out = re.sub(r"^\s*\{\{FIRST_NAME\}\}\s*[,:–-]\s*", "", subject).replace("{{FIRST_NAME}}", "").strip()
    return out[:1].upper() + out[1:]


OPEN_STATE = ROOT / "tools" / "private" / "email-open-check.json"


def open_tracking_live() -> bool:
    """Is the email-open Edge Function deployed (and public)? Re-checked every hour (10 min while not yet live)."""
    state = json.loads(OPEN_STATE.read_text()) if OPEN_STATE.exists() else {}
    if time.time() - state.get("at", 0) < (3600 if state.get("live") else 600):
        return bool(state.get("live"))
    live = False
    try:
        url = E["SUPABASE_URL"].rstrip("/") + "/functions/v1/email-open?t=check"
        with urlopen(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=15) as r:
            live = r.status == 200 and r.headers.get("Content-Type", "").startswith("image/")
    except Exception:
        live = False
    OPEN_STATE.parent.mkdir(parents=True, exist_ok=True)
    OPEN_STATE.write_text(json.dumps({"at": time.time(), "live": live}))
    return live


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
    """Every address we must not email: unsubscribed (subscriber row or any campaign's unsubscribe
    link) or failed / bounced before (Admin › Email Tracking › Failed & bounced emails)."""
    rows = api_all("job_alert_subscribers?select=email&status=neq.active")
    rows += api_all("email_sends?select=email&unsubscribed_at=not.is.null")
    rows += api_all("email_sends?select=email&status=eq.failed")
    return {r["email"].strip().lower() for r in rows if r.get("email")}


def is_unsubscribed(email: str) -> bool:
    e = quote(email.strip().lower().replace("_", "\\_"))
    return bool(api("GET", f"job_alert_subscribers?select=id&email=ilike.{e}&status=neq.active&limit=1")
                or api("GET", f"email_sends?select=id&email=ilike.{e}&unsubscribed_at=not.is.null&limit=1")
                or api("GET", f"email_sends?select=id&email=ilike.{e}&status=eq.failed&limit=1"))


def materialise(camp: dict) -> None:
    """Create one email_sends row per recipient when a queued campaign starts."""
    if camp["audience"] == "leads":
        api("PATCH", f"email_campaigns?id=eq.{camp['id']}", {"status": "sending", "started_at": iso(now())})
        camp["status"] = "sending"
        return
    if camp["audience"] == "test":
        rows = [{"campaign_id": camp["id"], "email": camp["test_email"].lower(), "full_name": "Test"}]
        if str(camp.get("template") or "").startswith("sheet-leads"):  # sample lead details for the test email
            rows[0]["meta"] = {"form_name": "Outreach Recruitment – Hospitality Malta", "platform": "fb"}
    else:
        subs = api_all("job_alert_subscribers?select=id,email,full_name,country_code,sources&status=eq.active")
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
        bounced = process_bounces(box, state)
        if bounced:  # no addresses in the log (public repo)
            print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: {bounced} email(s) bounced — those addresses are blocked")
        box.logout()
    except Exception as exc:  # offline / IMAP hiccup: try again in 5 minutes
        print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: inbox check failed ({type(exc).__name__})")
    state["seen"] = sorted(seen)[-2000:]
    UNSUB_STATE.parent.mkdir(parents=True, exist_ok=True)
    UNSUB_STATE.write_text(json.dumps(state))
    if done:  # no addresses in the log: reports/logs is committed to a public repo
        print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: unsubscribed {done} person(s) who asked by email")


# ── Bounces: "Delivery incomplete", "Address not found", "Message blocked"… ──────────────────
# Gmail / other servers report a failed delivery with an email from mailer-daemon / postmaster to
# the sending mailbox. Every 5 minutes (with the unsubscribe check, read-only) each new notice is
# matched to the address we sent to; that send becomes "failed" with the reason, every waiting
# email to the address is skipped, and the subscriber is taken off the mailing list. Addresses
# with a failed send are never emailed again (unsubscribed_emails / is_unsubscribed).
# First match wins: (label, regex on subject + body). Anything else from a mail server = "Delivery failed".
BOUNCE_REASONS = [
    ("Recipient inbox full", r"inbox full|mailbox (is )?full|out of storage|over ?quota|quota exceeded|insufficient (system )?storage|\b[45][.-]2[.-]2\b"),
    ("Domain not found", r"dns error|domain not found|nxdomain|domain (name )?(does not|doesn't) exist|host or domain name not found|no mx"),
    ("Address not found", r"address not found|\b5[.-]1[.-][01]\b|does not exist|user unknown|no such user|unknown user|mailbox (not found|unavailable)|no mailbox|recipient address rejected|invalid recipient|account (is )?disabled|account .*(inactive|suspended)"),
    ("Message blocked", r"message blocked|\b5[.-]7[.-]\d+\b|rejected .*(spam|policy)|blocked"),
    ("Delivery incomplete", r"delivery incomplete|\(delay\)|temporar|will (retry|keep trying)|delayed"),
    ("Delivery failed", r"."),
]
NOT_A_BOUNCE = re.compile(r"\((success|relay(ed)?)\)|^delivered:|read:|out of office|automatic reply", re.I)


def body_text(msg) -> str:
    out = []
    for p in msg.walk():
        ct = p.get_content_type()
        if ct in ("text/plain", "text/html", "message/delivery-status"):
            raw = p.get_payload(decode=True)
            if raw is None and ct == "message/delivery-status":  # parsed as sub-messages
                raw = "\n".join(str(x) for x in (p.get_payload() or [])).encode()
            text = (raw or b"").decode(p.get_content_charset() or "utf-8", "replace")
            out.append(re.sub(r"(?s)<[^>]+>", " ", htmllib.unescape(text)) if ct == "text/html" else text)
    return "\n".join(out)[:200000]


def bounce_notices(box, days: int) -> list[tuple[str, str, set[str], datetime]]:
    """(message-id, reason, addresses mentioned, date) of every delivery-failure notice."""
    q = (f"newer_than:{days}d -from:outreachrecruitment.net (from:(mailer-daemon OR postmaster OR mail-daemon) OR subject:(undeliverable "
         'OR undelivered OR "delivery status notification" OR "returned mail" OR "mail delivery" OR "inbox full" OR "mailbox full" '
         'OR "delivery failure" OR "not delivered" OR "delivery has failed" OR "delivery incomplete"))')
    typ, data = box.search(None, "X-GM-RAW", '"' + q.replace('"', '\\"') + '"')
    found = []
    for num in (data[0].split() if typ == "OK" and data and data[0] else []):
        typ, msg = box.fetch(num, "(BODY.PEEK[])")
        full = emaillib.message_from_bytes(msg[0][1])
        subject = str(make_header(decode_header(full.get("Subject") or "")))
        text = body_text(full)
        if NOT_A_BOUNCE.search(subject):
            continue
        low = (subject + "\n" + text).lower()
        reason = next(label for label, rx in BOUNCE_REASONS if re.search(rx, low))
        diag = re.search(r"(?im)^diagnostic-code:\s*(?:smtp;\s*)?(.+)$", text)
        if diag:
            reason += " — " + re.sub(r"\s+", " ", diag.group(1)).strip()[:200]
        addrs = {a.lower() for a in re.findall(r"[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", (full.get("X-Failed-Recipients") or "") + "\n" + text)}
        try:
            when = emaillib.utils.parsedate_to_datetime(full.get("Date")).astimezone(timezone.utc)
        except Exception:
            when = now()
        found.append(((full.get("Message-ID") or f"num-{num.decode()}").strip(), reason, addrs, when))
    return sorted(found, key=lambda f: f[3])


def block_bounced(addr: str, reason: str, when: datetime) -> bool:
    """Mark the latest email sent to addr as failed and stop every future email to it."""
    e = quote(addr)
    last = api("GET", f"email_sends?select=id,status,error&email=eq.{e}&status=in.(sent,failed)&sent_at=lte.{quote(iso(when + timedelta(minutes=5)))}"
                      "&order=sent_at.desc&limit=1") or []
    if not last:
        return False  # not an address we emailed (e.g. a forwarded or unrelated notice)
    if last[0]["status"] == "sent" or str(last[0].get("error") or "").startswith("Bounced:"):
        api("PATCH", f"email_sends?id=eq.{last[0]['id']}", {"status": "failed", "error": f"Bounced: {reason}"[:500]})
    api("PATCH", f"email_sends?email=eq.{e}&status=eq.pending", {"status": "skipped", "error": "address bounced before"})
    api("PATCH", f"job_alert_subscribers?email=eq.{e}&status=eq.active", {"status": "unsubscribed"})
    return last[0]["status"] == "sent"


def process_bounces(box, state: dict) -> int:
    if box.select('"[Gmail]/All Mail"', readonly=True)[0] != "OK":  # notices may have been archived
        box.select("INBOX", readonly=True)
    days = 3 if state.get("bounce_backfilled") == 2 else 60  # first run: look back over every campaign
    seen, done = (set(state.get("bounce_seen", [])) if state.get("bounce_backfilled") == 2 else set()), 0
    ours = None
    for mid, reason, addrs, when in bounce_notices(box, days):
        if mid in seen:
            continue
        if ours is None:
            ours = {r["email"].lower() for r in api_all("email_sends?select=email&status=in.(sent,failed)")}
        hits = {a for a in addrs & ours if not a.endswith("@outreachrecruitment.net")}
        if len(hits) > 3:  # a notice quoting many addresses is not about one recipient
            hits = set()
        for addr in hits:
            done += block_bounced(addr, reason, when)
        seen.add(mid)
    state["bounce_seen"] = sorted(seen)[-3000:]
    state["bounce_backfilled"] = 2
    return done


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
    camps.sort(key=lambda c: ({"test": 0, "leads": 1}.get(c["audience"], 2), c["created_at"]))
    # One automatic campaign per Google Sheet: a second one on the same sheet would email every lead twice.
    sheets, single = set(), []
    for c in camps:
        if c["audience"] == "leads":
            try:
                key = sheet_csv_url(c.get("source_url"))
            except ValueError:
                key = c["id"]
            if key in sheets:
                if datetime.now().minute == 0:
                    print(f"{datetime.now():%Y-%m-%d %H:%M} email sender: campaign {c['id']} ignored (same Google Sheet as another active campaign)")
                continue
            sheets.add(key)
        single.append(c)
    camps = single
    for c in camps:
        if c["status"] == "queued":
            materialise(c)
        if c["audience"] == "leads":
            import_sheet_leads(c)

    smtp = None
    sent_now = 0
    try:
        while time.monotonic() - started < RUN_SECONDS:
            camp = None
            for c in camps:
                fresh = (api("GET", f"email_campaigns?select=status&id=eq.{c['id']}") or [{}])[0]
                if fresh.get("status") != "sending":
                    continue
                if c["audience"] == "leads":  # always on: never "finished", skip when nobody is waiting
                    if api("GET", f"email_sends?select=id&campaign_id=eq.{c['id']}&status=eq.pending&limit=1") and lead_due(c)[0]:
                        camp = c
                        break
                    continue
                if not finish_if_done(c):
                    camp = c
                    break
            if not camp:
                break
            is_test = camp["audience"] == "test"
            send = (api("GET", f"email_sends?select=*&campaign_id=eq.{camp['id']}&status=eq.pending&order=created_at.asc&limit=1") or [None])[0]
            if not send:
                continue
            if not is_test and camp["audience"] != "leads":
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
            msg["Subject"] = ("[TEST] " if is_test else "") + personal_subject(camp["subject"], send)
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
                if not is_test:  # never try this address again
                    e = quote(send["email"])
                    api("PATCH", f"email_sends?email=eq.{e}&status=eq.pending", {"status": "skipped", "error": "address failed before"})
                    api("PATCH", f"job_alert_subscribers?email=eq.{e}&status=eq.active", {"status": "unsubscribed"})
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
