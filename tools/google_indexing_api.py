"""
Notify Google Indexing API about job URLs.

Setup:
1. Create a Google Cloud service account and enable the Indexing API.
2. Add the service-account email as an owner or delegated owner in Search Console.
3. Install google-auth if needed:
   python3 -m pip install google-auth
4. Run with credentials:
   GOOGLE_APPLICATION_CREDENTIALS=/path/service-account.json python3 tools/google_indexing_api.py update
   Or place a service account JSON in tools/private/ and run the script directly.

Commands:
  update   Submit active job URLs as URL_UPDATED.
  delete   Submit URL_DELETED for closed jobs whose page is really gone (404/410) or noindex.
           Closed pages that still load (the usual case here: an expired validThrough keeps
           them out of Google for Jobs) are skipped: send them with `update` so Google recrawls.

Quota: 200 publish requests per day per project (URL_UPDATED + URL_DELETED together).
The run stops at the first 429 so the rest of the day's quota is not wasted.

Optional:
  --slug plumber --slug welder   Limit to selected job slugs. With `update`, slugs named here are
                                 sent even when the job is closed (its page carries an expired
                                 validThrough, and Google must recrawl it to drop the listing).
  --urls reports/.../urls.txt    Send exactly these URLs (one per line, # comments allowed),
                                 e.g. closed pages that are not in the registry.
  --dry-run                      Print payloads without sending.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "tools" / "jobs_registry.json"
PRIVATE_CREDENTIALS_DIR = ROOT / "tools" / "private"
BASE_URL = "https://outreachrecruitment.net"
ENDPOINT = "https://indexing.googleapis.com/v3/urlNotifications:publish"
SCOPE = "https://www.googleapis.com/auth/indexing"


def default_credentials_path() -> Path | None:
    if not PRIVATE_CREDENTIALS_DIR.exists():
        return None

    # Only service-account keys count; other JSON (e.g. seo-automation-state.json) lives here too.
    candidates = []
    for path in sorted(PRIVATE_CREDENTIALS_DIR.glob("*.json")):
        try:
            if json.loads(path.read_text()).get("type") == "service_account":
                candidates.append(path)
        except (OSError, ValueError, AttributeError):
            continue
    if not candidates:
        return None
    if len(candidates) > 1:
        names = ", ".join(path.name for path in candidates)
        raise SystemExit(
            "Multiple credential JSON files found in tools/private. "
            f"Set GOOGLE_APPLICATION_CREDENTIALS to choose one: {names}"
        )
    return candidates[0]


def load_access_token() -> str:
    try:
        from google.oauth2 import service_account
        from google.auth.transport.requests import Request
    except ImportError as exc:
        raise SystemExit(
            "Missing dependency: google-auth. Install it with "
            "`python3 -m pip install google-auth`."
        ) from exc

    credentials_path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
    if not credentials_path:
        default_path = default_credentials_path()
        if default_path is None:
            raise SystemExit(
                "Set GOOGLE_APPLICATION_CREDENTIALS=/path/service-account.json "
                "or place one service account JSON file in tools/private/."
            )
        credentials_path = str(default_path)

    credentials = service_account.Credentials.from_service_account_file(
        credentials_path,
        scopes=[SCOPE],
    )
    credentials.refresh(Request())
    return credentials.token


def job_page_url(slug: str) -> str:
    """The address Google should index. GitHub Pages serves jobs/<slug>.html at /jobs/<slug> (200, the
    page's canonical); a job with only jobs/<slug>/index.html is redirected (301) to /jobs/<slug>/."""
    slash = "" if (ROOT / "jobs" / f"{slug}.html").exists() else "/"
    return f"{BASE_URL}/jobs/{slug}{slash}"


def job_page_path(slug: str) -> str:
    """job_page_url() as a site path, for links: /jobs/<slug> or /jobs/<slug>/."""
    return job_page_url(slug)[len(BASE_URL):]


def canonical_job_url(url: str) -> str:
    """Same job page, in the form Google should index. Any other URL comes back unchanged."""
    prefix = f"{BASE_URL}/jobs/"
    slug = url[len(prefix):].strip("/") if url.startswith(prefix) else ""
    return job_page_url(slug) if slug and not any(c in slug for c in "/?#.") else url


def active(job: dict, today: str) -> bool:
    return (
        job.get("status", "active").lower() not in ("expired", "closed")
        and job.get("valid_through", "9999-12-31") >= today
    )


def page_is_gone(url: str) -> bool:
    """True when Google would honour URL_DELETED: the page returns 404/410 or carries noindex."""
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (indexing-check)"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            head = response.read(200_000).decode("utf-8", "ignore").lower()
            return 'name="robots"' in head and "noindex" in head
    except urllib.error.HTTPError as exc:
        return exc.code in (404, 410)
    except (urllib.error.URLError, OSError):
        return False


def selected_jobs(slugs: set[str], mode: str) -> list[dict]:
    today = date.today().isoformat()
    jobs = json.loads(REGISTRY.read_text(encoding="utf-8"))
    if slugs:
        jobs = [job for job in jobs if job["slug"] in slugs]
    if mode == "update":
        # explicitly named slugs are sent even when closed: the recrawl is what expires them
        return jobs if slugs else [job for job in jobs if active(job, today)]
    return [job for job in jobs if not active(job, today)]


def publish(token: str, url: str, notification_type: str) -> tuple[int, str]:
    body = json.dumps({"url": url, "type": notification_type}).encode("utf-8")
    request = urllib.request.Request(
        ENDPOINT,
        data=body,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, response.read().decode("utf-8")
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read().decode("utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["update", "delete"])
    parser.add_argument("--slug", action="append", default=[])
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--sleep", type=float, default=0.2)
    parser.add_argument("--urls", help="file with one URL per line (overrides registry selection)")
    args = parser.parse_args()

    if args.urls:
        lines = Path(args.urls).read_text(encoding="utf-8").splitlines()
        urls = [ln.split("#")[0].strip() for ln in lines if ln.split("#")[0].strip()]
        bad = [u for u in urls if not u.startswith(f"{BASE_URL}/jobs/")]
        if bad:
            sys.exit(f"--urls may only contain job pages on {BASE_URL}: {bad[:3]}")
    else:
        urls = [job_page_url(job["slug"]) for job in selected_jobs(set(args.slug), args.mode)]
    notification_type = "URL_UPDATED" if args.mode == "update" else "URL_DELETED"

    print(f"Selected URLs: {len(urls)}")
    print(f"Notification type: {notification_type}")

    if args.dry_run:
        for url in urls:
            print(json.dumps({"url": url, "type": notification_type}))
        return

    token = load_access_token()
    failures = sent = skipped = 0
    for url in urls:
        if notification_type == "URL_DELETED" and not page_is_gone(url):
            skipped += 1
            print(f"skip {url} (page still loads: use `update` instead)")
            continue
        status, response = publish(token, url, notification_type)
        sent += 1
        ok = 200 <= status < 300
        failures += 0 if ok else 1
        print(f"{status} {url}")
        if not ok:
            print(response[:1000], file=sys.stderr)
        if status == 429:
            print("Daily Indexing API quota reached: stopping.", file=sys.stderr)
            break
        time.sleep(args.sleep)

    print(f"Done. Sent: {sent}, success: {sent - failures}, failures: {failures}, skipped: {skipped}")
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
