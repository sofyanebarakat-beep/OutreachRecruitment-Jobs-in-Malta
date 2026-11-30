#!/usr/bin/env python3
"""Daily Study in Malta draft: one market-specific article per day for the SEO admin.

Picks the next approved topic of the "Study in Malta" campaign (highest priority first),
asks the existing generate-seo-content Edge Function to write it with that market's brief,
and saves it as a "review" draft in seo_articles (Study in Malta tab of /admin/seo).
Nothing is published here: an administrator reviews and clicks Publish now.

Runs from .github/workflows/study-in-malta-daily.yml. Safe to re-run: it creates at most
one draft per campaign per day (UTC).
"""
from __future__ import annotations

import json
import os
import re
import sys
from datetime import datetime, timezone
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen

CAMPAIGN_ID = "6b6c7011-9e7f-4159-b59d-713839afd87f"  # seo_campaigns "Study in Malta"
APPLY_URL = "https://consultation.outreachstudy.eu/#apply"
SITE = "https://outreachrecruitment.net"
IMAGES = [  # rotated; the reviewer can replace it before publishing
    ("/assets/studyinmaltaa.png", "International students studying together in Malta"),
    ("/assets/applystudyinmalta.png", "Student completing a Study in Malta application online"),
    ("/assets/graduation-malta.jpg", "Graduates celebrating after completing their studies in Malta"),
    ("/assets/visastudy.jpg", "International student preparing study and visa documents for Malta"),
]
RULES = """Study in Malta content rules (follow strictly):
- Write for the target market named in the brief; reflect that audience's interests and priorities, not a generic message.
- Describe only real, typical admission requirements and immigration conditions; say clearly that requirements depend on nationality, programme and institution and must be confirmed with the institution and Identità.
- Never guarantee admission, visa approval, residence, work rights or any immigration outcome. No invented fees, statistics, scholarships or partnerships; give ranges only when they are widely published, and say they vary.
- Directly after the opening blockquote add one line: **Who this is for:** followed by the audience from the brief.
- Internal links: also use https://outreachrecruitment.net/study-in-malta-complete-guide and https://outreachrecruitment.net/news-updates?category=study-in-malta where relevant.
- The ## Conclusion must invite readers to apply for free guidance at https://consultation.outreachstudy.eu/#apply (anchor text such as "apply for free study guidance").
- Official sources to prefer: https://mfhea.mt/, https://www.um.edu.mt/, https://identita.gov.mt/, https://www.studyinmalta.com/ only if relevant."""


def env(name: str) -> str:
    v = os.environ.get(name, "").strip()
    if not v:
        print(f"::warning::{name} is not set; nothing to do.", file=sys.stderr)
        sys.exit(0)
    return v


URL, KEY = env("SUPABASE_URL").rstrip("/"), env("SUPABASE_SERVICE_ROLE_KEY")


def call(method: str, url: str, body=None, timeout=60):
    data = json.dumps(body).encode() if body is not None else None
    req = Request(url, data=data, method=method, headers={
        "apikey": KEY, "Authorization": f"Bearer {KEY}", "Content-Type": "application/json",
        "Prefer": "return=representation"})
    try:
        with urlopen(req, timeout=timeout) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except HTTPError as e:
        raise RuntimeError(f"{method} {url.split('?')[0]} -> {e.code}: {e.read().decode()[:400]}") from None


def rest(method: str, path: str, body=None):
    return call(method, f"{URL}/rest/v1/{path}", body)


def log(status: str, message: str, article_id=None):
    try:
        rest("POST", "seo_automation_logs", {"job_name": "Study in Malta daily draft", "status": status,
             "message": message[:900], "article_id": article_id,
             "ended_at": datetime.now(timezone.utc).isoformat()})
    except Exception as exc:  # logging must never break the run
        print(f"warning: could not write log: {exc}", file=sys.stderr)


PROMPT = """Create an accurate, original English article of approximately {words} words for Outreach Recruitment.

Title idea: {title}
Focus keyword: {keyword}
{brief}

Return one valid JSON object with: title, slug, excerpt, seo_title, meta_description, body (Markdown), faqs (array of {{question, answer}}), internal_links, external_sources, entities, suggested_image_prompt, and social_posts containing linkedin, facebook, instagram, x and newsletter.

SEO and AI-search/GEO requirements:
- Start body with a 40-60 word Markdown blockquote beginning with ">" that directly answers the main query.
- Use one article title only; body headings must start at ## and use logical ##/### hierarchy.
- Use the focus keyword naturally in the title, SEO title, meta description, opening answer, one heading and conclusion. Never keyword-stuff.
- Include at least three contextual internal Markdown links. Use only: https://outreachrecruitment.net/study-in-malta.html, https://outreachrecruitment.net/study-in-malta-complete-guide, https://outreachrecruitment.net/news-updates?category=study-in-malta, https://outreachrecruitment.net/jobs/ and https://outreachrecruitment.net/contact-us.
- Include a ## Sources and further reading section with 2-4 authoritative external Markdown links (official Malta or EU sources). Do not fabricate URLs.
- Include exactly one ## FAQs section with at least three ### questions and direct answers.
- Include a ## Conclusion with the call to action.
- suggested_image_prompt: a professional 1200x630 editorial photo with no embedded text.
Do not use filler, fake quotations, unsupported superlatives, or promises of employment, visas, admission or rankings."""


def github_models(title: str, keyword: str, brief: str, words: int):
    """Write the article with GitHub Models (free in Actions via GITHUB_TOKEN)."""
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    if not token:
        return None
    req = Request("https://models.github.ai/inference/chat/completions", method="POST",
                  data=json.dumps({"model": os.environ.get("AI_MODEL", "openai/gpt-4.1-mini"), "temperature": 0.5,
                                   "response_format": {"type": "json_object"},
                                   "messages": [{"role": "user", "content": PROMPT.format(
                                       words=words, title=title, keyword=keyword, brief=brief)}]}).encode(),
                  headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    try:
        with urlopen(req, timeout=180) as r:
            raw = json.loads(r.read())
        content = json.loads(raw["choices"][0]["message"]["content"])
        if all(content.get(k) for k in ("title", "slug", "seo_title", "meta_description", "body")):
            return content
        print("GitHub Models response missing fields", file=sys.stderr)
    except Exception as exc:
        print(f"GitHub Models failed: {exc}", file=sys.stderr)
    return None


def unique_slug(slug: str) -> str:
    slug = re.sub(r"[^a-z0-9-]+", "-", slug.lower()).strip("-")[:90] or "study-in-malta"
    base, n = slug, 2
    while rest("GET", f"seo_articles?select=id&slug=eq.{quote(slug)}&limit=1"):
        slug, n = f"{base}-{n}", n + 1
    return slug


def tidy_body(body: str, audience: str) -> str:
    if "\\n" in body and body.count("\\n") >= body.count("\n"):
        body = body.replace("\\r\\n", "\n").replace("\\n", "\n").replace('\\"', '"')
    body = re.sub(r"https://consultation\.outreachstudy\.eu/?(?=[)\s\"]|$)", APPLY_URL, body)
    if not re.search(r"\*\*Who this is for:?\*\*", body, re.I):
        lines = body.split("\n")
        end = next((i for i, l in enumerate(lines) if i and lines[i - 1].startswith(">") and not l.startswith(">")), 0)
        lines.insert(end, f"\n**Who this is for:** {audience}\n")
        body = "\n".join(lines)
    if APPLY_URL not in body:
        cta = (f"\n\nReady to take the next step? [Apply for free study guidance]({APPLY_URL}) and our study team "
               "will help you compare programmes and understand the admission steps for your nationality.")
        m = re.search(r"^##\s+Conclusion.*?(?=^##\s|\Z)", body, re.S | re.M)
        body = body[:m.end()].rstrip() + cta + "\n\n" + body[m.end():].lstrip() if m else body.rstrip() + cta + "\n"
    return body.strip() + "\n"


def main() -> int:
    camp = (rest("GET", f"seo_campaigns?select=*&id=eq.{CAMPAIGN_ID}") or [None])[0]
    if not camp or camp.get("status") != "active":
        print("Study in Malta campaign is not active; skipping.")
        return 0
    today = datetime.now(timezone.utc).date().isoformat()
    if rest("GET", f"seo_articles?select=id&campaign_id=eq.{CAMPAIGN_ID}&created_at=gte.{today}T00:00:00Z&limit=1"):
        print("Today's Study in Malta draft already exists.")
        return 0
    topics = rest("GET", f"seo_topics?select=*&campaign_id=eq.{CAMPAIGN_ID}&status=eq.approved"
                         "&order=priority.desc,created_at.asc&limit=1") or []
    if not topics:
        log("skipped", "No approved Study in Malta topics left - add more in Keywords & Topics.")
        print("No approved topics left.")
        return 0
    t = topics[0]
    notes = t.get("notes") or ""
    audience = (re.search(r"Audience:\s*(.+)", notes) or [None, "international students considering Malta"])[1].strip()
    market_brief = (f"Target market: {t.get('target_location')}\nCampaign objective: "
                    f"{camp.get('objective') or ''}\nMarket brief: {notes}\n\n{RULES}")
    brief = f"{t['suggested_title']}\n\n{market_brief}"
    words = int(camp.get("target_words") or 1200)
    content = github_models(t["suggested_title"], t["keyword"], market_brief, words) or call("POST", f"{URL}/functions/v1/generate-seo-content", {
        "action": "article", "title": brief, "keyword": t["keyword"], "tone": "professional",
        "language": camp.get("language") or "English", "target_words": camp.get("target_words") or 1200}, timeout=180)
    if not content or content.get("error"):
        raise RuntimeError(f"Generator error: {content and content.get('error')}")
    body = content.get("body") or ""
    if "### Practical action" in body or "requires careful research, a relevant application" in body:
        # The Edge Function fell back to its offline template: not worth reviewing.
        log("failed", f"AI providers unavailable; no draft created for '{t['keyword']}'. Will retry tomorrow.")
        print("Generator returned the offline fallback; no draft saved.")
        return 1
    title = (content.get("title") or t["suggested_title"]).split("\n")[0].strip()
    img, alt = IMAGES[datetime.now(timezone.utc).toordinal() % len(IMAGES)]
    row = {k: content.get(k) for k in ("excerpt", "seo_title", "meta_description", "faqs", "internal_links",
                                       "suggested_image_prompt") if content.get(k) is not None}
    row.update({
        "title": title, "slug": unique_slug(content.get("slug") or title),
        "body": tidy_body(body, audience), "social_copy": content.get("social_posts") or {},
        "focus_keyword": t["keyword"], "topic_id": t["id"], "service_id": t.get("service_id") or camp.get("service_id"),
        "campaign_id": CAMPAIGN_ID, "category": "Study in Malta", "status": "review", "language": "English",
        "author_name": camp.get("author_name") or "Outreach Recruitment", "template_style": "editorial",
        "indexable": True, "featured_image_url": SITE + img, "featured_image_alt": f"{alt} - {t['keyword']}",
        "auto_selected": False,
        "quality_notes": f"Daily Study in Malta draft for {t.get('target_location')} ({today}). Check facts, "
                         "replace the image if you have a better one, complete the review and click Publish now.",
    })
    art = rest("POST", "seo_articles", row)[0]
    rest("PATCH", f"seo_topics?id=eq.{t['id']}", {"status": "drafted", "updated_at": datetime.now(timezone.utc).isoformat()})
    log("success", f"Draft ready for review: {title} (/{art['slug']}/) - {t.get('target_location')}", art["id"])
    print(json.dumps({"created": art["id"], "slug": art["slug"], "market": t.get("target_location")}))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        log("failed", str(exc))
        print(f"error: {exc}", file=sys.stderr)
        sys.exit(1)
