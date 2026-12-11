/* Admin › Marketing › Email Templates — branded emails for job-alert subscribers.
 *
 * Every template shares the same header (logo) and footer (links, social icons,
 * subscription note) as the automatic Help Center emails, so all emails look alike.
 * Only the middle part changes per template.
 *
 * Template 1 — "New job openings": five open jobs from ../tools/jobs_registry.json,
 * a short "if you have experience, apply" message and a notice that applications
 * are only processed through the official Apply link.
 *
 * Audience = active job_alert_subscribers, split with the same rule as the
 * Subscribers section (window.AdminEligibility):
 *   ✓ Eligible for EU-only vacancies   /   ! Not eligible for EU-only vacancies
 * "Start sending" queues the campaign in Supabase (email_campaigns); the Mac launch agent
 * tools/email_campaign_sender.py sends it through Google Workspace one email at a time,
 * with a pause between emails. Results: Admin › Email Tracking (emailtracking.js).
 * Copy / Download remain for sending by hand.
 */
(() => {
  "use strict";
  const SITE = "https://outreachrecruitment.net";
  const CFG = window.ADMIN_CONFIG || {};
  const JOB_COUNT = 5;
  // Daily drip: the Mac sends at most N per day, at random times between 08:00 and 20:00 Malta time.
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => new Date().toISOString().slice(0, 10);
  const ls = { get: (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } },
               set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const isOpen = (job) => { const s = String(job.status || "active").toLowerCase(); return s !== "closed" && s !== "expired" && (job.valid_through || "9999-12-31") >= today(); };
  const fallbackEligibility = (row) => ((row.sources || []).includes("eu_eligible") || "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH GB MC".split(" ").includes(String(row.country_code || "").toUpperCase())) ? "eligible" : "not_eligible";
  const eligibilityOf = (row) => (window.AdminEligibility?.eligibility || fallbackEligibility)(row);
  const AUDIENCES = {
    eligible: { label: "✓ Eligible for EU-only vacancies", short: "Eligible" },
    not_eligible: { label: "! Not eligible for EU-only vacancies", short: "Not eligible" },
  };

  // ── Shared header + footer (same design as tools/help_request_alerts.py) ──
  // mode "send": placeholders filled per recipient by the sender; mode "copy": generic values.
  function shell(inner, preheader, mode, note) {
    const unsub = mode === "send" ? "{{UNSUBSCRIBE_URL}}" : "mailto:sbarakat@outreachrecruitment.net?subject=Unsubscribe";
    const icon = (href, name, file) => `<a href="${href}" style="display:inline-block;margin:0 5px"><img src="${SITE}/assets/email/icon-${file}.png" width="36" height="36" alt="${name}" style="display:block;border:0"></a>`;
    return `<div style="margin:0;background:#f4f3ee;padding:32px 16px;font-family:Arial,sans-serif;color:#1c2623">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(preheader)}</div>` : ""}
  <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e5e3dc;border-radius:18px;overflow:hidden">
    <div style="padding:22px 28px;border-bottom:1px solid #eceae4"><a href="${SITE}/"><img src="${SITE}/assets/email/outreach-logo.png" width="150" alt="Outreach Recruitment" style="display:block;width:150px;height:auto;border:0"></a></div>
${inner}
    <div style="background:#442DFA;color:#fff;padding:28px;text-align:center">
      <p style="margin:0 0 4px;font-size:16px;font-weight:bold">Outreach Recruitment</p>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#e4e0ff">We support your career move.</p>
      <div style="font-size:13px;margin-bottom:18px"><a href="${SITE}/" style="color:#fff;text-decoration:none;margin:0 8px">Website</a>&middot;<a href="${SITE}/jobs/" style="color:#fff;text-decoration:none;margin:0 8px">Jobs</a>&middot;<a href="${SITE}/news-updates" style="color:#fff;text-decoration:none;margin:0 8px">News &amp; Updates</a>&middot;<a href="${SITE}/help-center/" style="color:#fff;text-decoration:none;margin:0 8px">Help Center</a></div>
      <div style="margin-bottom:18px">${icon("https://www.linkedin.com/company/outreach-recruitment-agency/", "LinkedIn", "linkedin")}${icon("https://www.facebook.com/outreachrecruit/", "Facebook", "facebook")}${icon("https://www.instagram.com/outreachrecruitment_agency", "Instagram", "instagram")}${icon("https://www.tiktok.com/@outreachrecruitment", "TikTok", "tiktok")}</div>
      <div style="font-size:11px;line-height:1.5;color:#cfc9ff">Outreach Recruitment · 230, Seaspeed, Triq Ninu Cremona, Paola PLA 1576, Malta<br>${note || "You received this email because you subscribed to Outreach Recruitment job alerts."}<br><a href="${unsub}" style="color:#fff;text-decoration:underline">Unsubscribe</a></div>
    </div>
  </div>
</div>`;
  }

  // Plain text with blank lines → paragraphs; single newlines → <br>.
  const paragraphs = (text, style) => String(text || "").trim().split(/\n\s*\n/).filter(Boolean)
    .map((p) => `<p style="${style}">${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("\n");

  // ── Template 1: New job openings ──
  const NEW_JOBS_DEFAULTS = {
    subject: "New job openings in Malta – apply today",
    preheader: "5 new roles with our clients in Malta. Apply through the official link.",
    heading: "New job openings",
    message: "Hello {first_name},\n\nOur clients in Malta are hiring. If you have experience in one of the roles below, apply today – it only takes a few minutes.",
    notice: "We only process applications submitted through the official Apply link. CVs sent by email reply, WhatsApp or social media are not reviewed. Use the Apply now button under each job.",
    button: "Apply now",
  };
  const jobLink = (job) => `${SITE}/jobs/${job.slug}/?utm_source=job-alert-email&utm_medium=email&utm_campaign=new-job-openings`;

  function newJobsHtml(f, jobs, mode) {
    const p = "margin:0 0 14px;font-size:16px;line-height:1.6";
    const cards = jobs.map((job) => {
      const facts = [job.location, job.employment_type, job.salary].filter(Boolean).map(esc).join(" &middot; ");
      const openTo = job.target_location ? `<br><span style="font-size:13px;color:#626762">Open to: ${esc(job.target_location)}</span>` : "";
      return `      <div style="border:1px solid #e5e3dc;border-radius:14px;padding:16px 18px;margin:0 0 12px">
        <p style="margin:0 0 4px;font-size:17px;font-weight:bold;line-height:1.35"><a href="${jobLink(job)}" style="color:#1c2623;text-decoration:none">${esc(job.title)}</a></p>
        <p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:#626762">📍 ${facts}${openTo}</p>
        <a href="${jobLink(job)}" style="display:inline-block;background:#442DFA;color:#fff;font-size:14px;font-weight:bold;text-decoration:none;padding:10px 18px;border-radius:999px">${esc(f.button || "Apply now")} &rarr;</a>
      </div>`;
    }).join("\n");
    return shell(`    <div style="padding:28px 28px 8px">
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25">${esc(f.heading)}</h1>
${paragraphs(f.message, p)}
    </div>
    <div style="padding:0 28px 8px">
${cards}
    </div>
    <div style="margin:8px 28px 24px;background:#fff4e0;border:1px solid #ffd99a;border-radius:12px;padding:14px 16px">
      <p style="margin:0 0 6px;font-size:14px;font-weight:bold;color:#7a4a00">&#9888;&#65039; How we process applications</p>
${paragraphs(f.notice, "margin:0;font-size:14px;line-height:1.55;color:#5c3a00")}
    </div>
    <div style="padding:0 28px 28px;text-align:center">
      <a href="${SITE}/jobs/?utm_source=job-alert-email&utm_medium=email&utm_campaign=new-job-openings" style="display:inline-block;color:#442DFA;font-size:15px;font-weight:bold;text-decoration:none;border:2px solid #442DFA;padding:10px 20px;border-radius:999px">See all open jobs &rarr;</a>
      <p style="margin:18px 0 0;font-size:15px;line-height:1.6">Kind regards,<br><b>The Outreach Recruitment Team</b></p>
    </div>`, f.preheader, mode).replace(/\{first_name\}/g, mode === "send" ? "{{FIRST_NAME}}" : "there");
  }

  const TEMPLATES = [
    { id: "new-jobs", name: "New job openings", blurb: "5 open jobs, an “apply if you have experience” message and the apply-through-the-link notice.", defaults: NEW_JOBS_DEFAULTS, build: newJobsHtml },
    { id: "study-malta", name: "Study in Malta", blurb: "For “Not eligible for EU-only vacancies” subscribers: King’s story (image → Instagram video) and the Study in Malta link." },
    { id: "sheet-leads", name: "Leads from Google Sheet", blurb: "Automatic: every new lead in the Google Sheet (Facebook / Instagram form) gets the St. Julian’s jobs by email." },
    { id: "sheet-leads-2", name: "Leads from Google Sheet 2", blurb: "Automatic, second sheet: every new lead in the other Google Sheet (Facebook / Instagram form) gets its own email." },
  ];
  // Each "Leads from Google Sheet" template = its own always-on campaign (template id) and sheet.
  const LEAD_TEMPLATES = {
    "sheet-leads": { sheet: "https://docs.google.com/spreadsheets/d/15P3ONXkSgxODKFKDLOpYqRTtY3gn29e4hdC2jio41do/edit?gid=0#gid=0" },
    "sheet-leads-2": { sheet: "https://docs.google.com/spreadsheets/d/1r1uFYr9ZkKpu1BR4Vx5BJThZQbLgSfW-Pe-z7WzXFCA/edit?usp=sharing" },
  };
  const CURRENT_KEY = "admin:email-template:current";
  const picker = (current) => `<section class="et-templates">${TEMPLATES.map((t) => `<button type="button" class="card et-template${t.id === current ? " active" : ""}" data-template="${t.id}" aria-pressed="${t.id === current}"><strong>${t.id in LEAD_TEMPLATES ? "⚡" : t.id === "study-malta" ? "🎓" : "✉️"} ${esc(t.name)}</strong><small>${esc(t.blurb)}</small></button>`).join("")}</section>`;
  const HERO = `<section class="card hero"><div class="kicker">Marketing · Email</div><h1>Email templates</h1><p>Branded emails with the same header and footer. Pick a template, edit the text, then send it — by hand to subscribers, or automatically to new leads from the Google Sheet.</p></section>`;

  // ── Template 2: Leads from Google Sheet (Meta lead-form export) ──
  // Saved as one always-on email_campaigns row (template "sheet-leads", audience "leads").
  // tools/email_campaign_sender.py reads the sheet every 2 minutes and emails each new lead once.
  // {{FORM_NAME}} / {{PLATFORM}} / {{FIRST_NAME}} are filled per lead; job cards of jobs that have
  // closed since saving are removed by the sender (<!--job:slug--> markers).
  const LEADS_DEFAULTS = {
    subject: "{first_name}, hospitality jobs in St. Julian’s are open – apply today",
    preheader: "Thanks for your interest. Here are the roles we are hiring for in St. Julian’s, Malta.",
    heading: "Thank you for your interest, {first_name}!",
    message: "We received your details through our {form_name} form on {platform} – thank you for getting in touch.\n\nOur client in St. Julian’s, Malta is hiring right now. If you have experience in one of the roles below, apply today – it only takes a few minutes.",
    notice: NEW_JOBS_DEFAULTS.notice,
    button: "Apply now",
    allButton: "See all jobs in St. Julian’s",
  };
  const leadUtmFor = (id) => `utm_source=lead-email&utm_medium=email&utm_campaign=${id}`;
  // Meta names a duplicated form "… -copy": never show that to the lead.
  const cleanForm = (n) => String(n || "").replace(/\s*[-–(]\s*copy\)?\s*$/i, "");
  // "See all" link: the named list when the jobs match it exactly, otherwise the chosen jobs.
  const allJobsUrl = (jobs, list, lists) => {
    const preset = ((lists || {})[list] || {}).jobs || [];
    const same = preset.length === jobs.length && jobs.every((j) => preset.includes(j.slug));
    return `${SITE}/jobs/?${same ? `show=${encodeURIComponent(list)}` : `jobs=${jobs.map((j) => encodeURIComponent(j.slug)).join(",")}`}`;
  };
  function leadsHtml(f, jobs, list, mode, lists, tplId = "sheet-leads") {
    const send = mode === "send", leadUtm = leadUtmFor(tplId);
    const fill = (t) => esc(t).replace(/\{first_name\}/g, send ? "{{FIRST_NAME}}" : "Maria")
      .replace(/\{form_name\}/g, send ? "{{FORM_NAME}}" : "Outreach Recruitment – Hospitality Malta")
      .replace(/\{platform\}/g, send ? "{{PLATFORM}}" : "Facebook");
    const paras = (text, style) => String(text || "").trim().split(/\n\s*\n/).filter(Boolean).map((x) => `<p style="${style}">${fill(x.trim()).replace(/\n/g, "<br>")}</p>`).join("\n");
    const link = (job) => `${SITE}/jobs/${job.slug}/?${leadUtm}`;
    const cards = jobs.map((job) => {
      const facts = [job.location, job.employment_type].filter(Boolean).map(esc).join(" &middot; ");
      return `<!--job:${job.slug}-->      <div style="border:1px solid #e5e3dc;border-radius:14px;padding:16px 18px;margin:0 0 12px">
        <p style="margin:0 0 4px;font-size:17px;font-weight:bold;line-height:1.35"><a href="${link(job)}" style="color:#1c2623;text-decoration:none">${esc(job.title)}</a></p>
        <p style="margin:0 0 ${job.salary ? 6 : 12}px;font-size:14px;line-height:1.5;color:#626762">📍 ${facts}</p>
        ${job.salary ? `<p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:#1c2623">💶 <b>${esc(job.salary)}</b></p>` : ""}
        <a href="${link(job)}" style="display:inline-block;background:#442DFA;color:#fff;font-size:14px;font-weight:bold;text-decoration:none;padding:10px 18px;border-radius:999px">${esc(f.button || "Apply now")} &rarr;</a>
      </div><!--/job:${job.slug}-->`;
    }).join("\n");
    const source = send ? `{{FORM_NAME}}` : "Outreach Recruitment – Hospitality Malta";
    return shell(`    <div style="padding:28px 28px 8px">
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25">${fill(f.heading)}</h1>
${paras(f.message, "margin:0 0 14px;font-size:16px;line-height:1.6")}
      <div style="margin:4px 0 18px;background:#f4f3ee;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.5;color:#626762">📝 <b style="color:#1c2623">Your enquiry</b><br>Form: ${send ? "{{FORM_NAME}}" : esc(source)} &middot; Received via ${send ? "{{PLATFORM}}" : "Facebook"}</div>
    </div>
    <div style="padding:0 28px 8px">
${cards}
    </div>
    <div style="margin:8px 28px 24px;background:#fff4e0;border:1px solid #ffd99a;border-radius:12px;padding:14px 16px">
      <p style="margin:0 0 6px;font-size:14px;font-weight:bold;color:#7a4a00">&#9888;&#65039; How we process applications</p>
${paras(f.notice, "margin:0;font-size:14px;line-height:1.55;color:#5c3a00")}
    </div>
    <div style="padding:0 28px 28px;text-align:center">
      <a href="${allJobsUrl(jobs, list, lists)}&${leadUtm}" style="display:inline-block;color:#442DFA;font-size:15px;font-weight:bold;text-decoration:none;border:2px solid #442DFA;padding:10px 20px;border-radius:999px">${esc(f.allButton)} &rarr;</a>
      <p style="margin:18px 0 0;font-size:15px;line-height:1.6">Kind regards,<br><b>The Outreach Recruitment Team</b></p>
    </div>`, fill(f.preheader), mode, `You received this email because you asked about jobs in Malta through our ${send ? "{{FORM_NAME}}" : esc(source)} form.`);
  }
  const leadSubject = (f, mode) => f.subject.replace(/\{first_name\}/g, mode === "send" ? "{{FIRST_NAME}}" : "Maria");

  function parseCsv(text) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    return rows.filter((r) => r.some(Boolean)).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
  }
  const sheetCsv = (url) => { const id = (url.match(/\/spreadsheets\/d\/([\w-]+)/) || [])[1]; const gid = (url.match(/[#?&]gid=(\d+)/) || [])[1] || "0"; return id ? `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&gid=${gid}` : ""; };
  const isTestLead = (email, name) => /test lead|dummy data/i.test(name || "") || /@(meta|fb|example)\.com$/i.test(email || "");


  // ── Template 3: Study in Malta (only "Not eligible for EU-only vacancies") ──
  // Image (uploaded to the public "marketing" bucket, with a ▶ play button drawn on it) links to
  // the Instagram video; the button links to the Study in Malta consultation page.
  const STUDY_DEFAULTS = {
    subject: "{first_name}, have you thought about studying in Malta?",
    preheader: "Meet King, 50, from India – now doing an MBA in Entrepreneurship in Malta.",
    intro: "Hi {first_name},\n\nThank you for your interest in career opportunities in Malta through Outreach Recruitment.\n\nAlthough some of our current vacancies require candidates to already reside in a specific location, we would love to introduce you to another opportunity: Study in Malta.\n\nMeet King, a 50-year-old student from India who chose Malta to pursue an MBA in Entrepreneurship.",
    videoText: "▶ Watch King’s story on Instagram",
    videoUrl: "",
    image: "",
    after: "Are you interested in pursuing your studies in Malta?\n\nOur team can guide you through course selection, admission requirements and the application process.",
    button: "Explore Study in Malta Opportunities",
    buttonUrl: "https://consultation.outreachstudy.eu/study-in-malta",
    closing: "Your next chapter could start here.",
    signoff: "Best regards,\nOutreach Recruitment Team",
  };
  const studyUtm = (u) => { try { const x = new URL(u); if (!/instagram\.com/.test(x.hostname)) { x.searchParams.set("utm_source", "job-alert-email"); x.searchParams.set("utm_medium", "email"); x.searchParams.set("utm_campaign", "study-in-malta"); } return x.toString(); } catch { return u; } };
  function studyHtml(f, mode) {
    const send = mode === "send";
    const fill = (t) => esc(t).replace(/\{\{?first_name\}?\}/g, send ? "{{FIRST_NAME}}" : "Maria");
    const paras = (text, style) => String(text || "").trim().split(/\n\s*\n/).filter(Boolean).map((x) => `<p style="${style}">${fill(x.trim()).replace(/\n/g, "<br>")}</p>`).join("\n");
    const P = "margin:0 0 14px;font-size:16px;line-height:1.6";
    const video = f.videoUrl || "#";
    const img = f.image
      ? `<a href="${esc(video)}" style="display:block;text-decoration:none"><img src="${esc(f.image)}" width="504" alt="${esc((f.videoText || "").replace(/^▶\s*/, ""))}" style="display:block;width:100%;max-width:504px;height:auto;border:0;border-radius:14px"></a>`
      : `<div style="background:#ecebe6;border-radius:14px;padding:60px 16px;text-align:center;color:#8a8d89;font-size:14px">King’s photo — upload it on the left</div>`;
    return shell(`    <div style="padding:28px 28px 4px">
${paras(f.intro, P)}
    </div>
    <div style="padding:4px 28px 4px">
      ${img}
      <p style="margin:12px 0 18px;text-align:center"><a href="${esc(video)}" style="display:inline-block;color:#442DFA;font-size:15px;font-weight:bold;text-decoration:none">${esc(f.videoText)}</a></p>
    </div>
    <div style="padding:0 28px 4px">
${paras(f.after, P)}
    </div>
    <div style="padding:4px 28px 8px;text-align:center">
      <a href="${esc(studyUtm(f.buttonUrl))}" style="display:inline-block;background:#442DFA;color:#fff;font-size:15px;font-weight:bold;text-decoration:none;padding:13px 24px;border-radius:999px">${esc(f.button)} &rarr;</a>
    </div>
    <div style="padding:16px 28px 28px">
      ${paras(f.closing, "margin:0 0 14px;font-size:16px;line-height:1.6;font-weight:bold")}
      ${paras(f.signoff, "margin:0;font-size:15px;line-height:1.6")}
    </div>`, fill(f.preheader), mode);
  }
  const studySubject = (f, mode) => f.subject.replace(/\{\{?first_name\}?\}/g, mode === "send" ? "{{FIRST_NAME}}" : "Maria");

  // Resize to ≤1200 px and draw a ▶ play button in the middle, so the image reads as a video.
  async function playThumbnail(file, addPlay) {
    const url = URL.createObjectURL(file);
    try {
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const scale = Math.min(1, 1200 / im.naturalWidth), w = Math.round(im.naturalWidth * scale), h = Math.round(im.naturalHeight * scale);
      const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
      g.drawImage(im, 0, 0, w, h);
      if (addPlay) {
        const r = Math.max(34, Math.min(w, h) * 0.11), cx = w / 2, cy = h / 2;
        g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, 0, w, h);
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,0.92)"; g.fill();
        g.beginPath(); g.moveTo(cx - r * 0.32, cy - r * 0.5); g.lineTo(cx - r * 0.32, cy + r * 0.5); g.lineTo(cx + r * 0.52, cy); g.closePath(); g.fillStyle = "#442DFA"; g.fill();
      }
      return await new Promise((res) => c.toBlob(res, "image/jpeg", 0.86));
    } finally { URL.revokeObjectURL(url); }
  }

  function renderStudy(view, subscribers, subError) {
    const store = window.AdminStore, sb = store?.mode === "supabase" ? store.sb : null;
    const KEY = "admin:email-template:study-malta";
    const state = { ...STUDY_DEFAULTS, ...(ls.get(KEY) || {}) };
    const persist = () => ls.set(KEY, state);
    const recipients = () => subscribers.filter((x) => eligibilityOf(x) === "not_eligible");
    const field = (k, label, rows, hint) => `<label>${label}${rows ? `<textarea data-field="${k}" rows="${rows}">${esc(state[k])}</textarea>` : `<input data-field="${k}" value="${esc(state[k])}">`}${hint ? `<small class="muted">${hint}</small>` : ""}</label>`;
    view.innerHTML = `${HERO}${picker("study-malta")}
      <section class="card"><h2 style="margin-top:0">1 · Who will receive it</h2>
        <div class="subscriber-eligibility et-audience"><div class="card not-eligible active"><span>${AUDIENCES.not_eligible.label}</span><strong>${subError ? "—" : recipients().length}</strong><small>Active subscribers — this template is only sent to this group</small></div></div>
        ${subError ? `<p class="msg error">${esc(subError)}</p>` : ""}
      </section>
      <div class="et-layout">
        <section class="card et-form"><h2 style="margin-top:0">2 · Content</h2>
          <p class="muted small"><code>{first_name}</code> is replaced by each person’s first name.</p>
          ${field("subject", "Subject line")}
          ${field("preheader", "Preview text")}
          ${field("intro", "Message (before the video)", 8)}
          <div class="section-title" style="margin:14px 0 6px"><strong>Video image</strong></div>
          <label>Upload image (King’s photo)<input type="file" id="st-file" accept="image/png,image/jpeg,image/webp"><small class="muted">A ▶ play button is added on the image automatically. Clicking the image opens the Instagram video.</small></label>
          <label style="display:flex;flex-direction:row;align-items:center;gap:8px;font-weight:600"><input type="checkbox" id="st-play" checked style="width:auto;margin:0"> Add ▶ play button on the image</label>
          ${field("image", "…or image link")}
          ${field("videoUrl", "Instagram video link", 0, "e.g. https://www.instagram.com/reel/…")}
          ${field("videoText", "Text under the image")}
          ${field("after", "Message (after the video)", 4)}
          ${field("button", "Button text")}
          ${field("buttonUrl", "Button link")}
          ${field("closing", "Closing line")}
          ${field("signoff", "Sign-off", 2)}
          <button type="button" class="btn link" id="st-reset">Reset text to default</button>
        </section>
        <section class="card et-preview"><div class="section-title" style="margin-top:0"><h2 style="margin:0">3 · Preview &amp; send</h2><span><button type="button" class="btn small" data-width="600">Desktop</button> <button type="button" class="btn small" data-width="375">Mobile</button></span></div>
          <div class="et-send">
            <div><strong>Send from Google Workspace</strong><p class="muted small">One email per person, personal greeting and unsubscribe link, sent slowly by the Outreach Mac. Track opens, clicks and unsubscribes in <a href="#/email-tracking">Email Tracking</a>.</p></div>
            <label>Emails per day<select id="st-cap"><option value="25">25 per day</option><option value="50" selected>50 per day</option><option value="100">100 per day</option><option value="200">200 per day</option></select></label>
            <p id="st-eta" class="muted small"></p>
            <div class="et-actions"><button type="button" class="btn" id="st-test">Send test to me</button><button type="button" class="btn primary" id="st-send">Start sending</button></div>
            <div class="et-actions"><button type="button" class="btn small" id="st-copy">Copy email</button><button type="button" class="btn small" id="st-download">Download HTML</button></div>
          </div>
          <p id="st-status" class="msg" role="status"></p>
          <p class="muted small">Preview shows a sample name (Maria).</p>
          <iframe id="st-frame" title="Email preview" class="et-frame"></iframe>
        </section>
      </div>`;
    const $ = (q) => view.querySelector(q), $$ = (q) => [...view.querySelectorAll(q)];
    const frame = $("#st-frame"), status = $("#st-status");
    const say = (m, bad) => { status.textContent = m; status.className = `msg${bad ? " error" : ""}`; };
    let html = "";
    function draw() {
      html = studyHtml(state);
      frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><div style="font:13px Arial;padding:10px 16px;background:#fff;border-bottom:1px solid #eee"><b>Subject:</b> ${esc(studySubject(state))}</div>${html}</body></html>`;
      const n = recipients().length, perDay = +$("#st-cap").value;
      $("#st-send").textContent = `Start sending to ${n}`;
      $("#st-eta").textContent = n ? `${perDay} emails per day at random times between 08:00 and 20:00 (Malta), so about ${Math.ceil(n / perDay)} day(s) for ${n} people. It starts after any campaign that is still sending. The Mac must be on and awake.` : "";
    }
    const ready = () => {
      if (!state.image) return "Upload King’s photo (or paste an image link) first.";
      if (!/^https:\/\/(www\.)?instagram\.com\//i.test(state.videoUrl)) return "Paste the Instagram video link (https://www.instagram.com/…) first.";
      if (!/^https:\/\//i.test(state.buttonUrl)) return "The button link must start with https://";
      return "";
    };
    async function queue(audience, testEmail) {
      if (!sb) return say("Sign in to the online database to send.", true);
      const row = { template: "study-malta", subject: studySubject(state, "send"), preheader: state.preheader.replace(/\{\{?first_name\}?\}/g, ""), html: studyHtml(state, "send"),
        audience, test_email: testEmail || null, jobs: [], gap_seconds: 600, daily_cap: +$("#st-cap").value, created_by: testEmail || (await sb.auth.getUser()).data.user?.email || null };
      const { error } = await sb.from("email_campaigns").insert(row);
      if (error) return say(error.message, true);
      return true;
    }
    $$("[data-field]").forEach((el) => el.addEventListener("input", () => { state[el.dataset.field] = el.value.trim() === el.value ? el.value : el.value; persist(); draw(); }));
    $$("[data-width]").forEach((b) => b.addEventListener("click", () => (frame.style.maxWidth = `${b.dataset.width}px`)));
    $("#st-cap").addEventListener("change", draw);
    $("#st-reset").addEventListener("click", () => {
      if (!confirm("Reset the text to the default? (The image and Instagram link are kept.)")) return;
      const keep = { image: state.image, videoUrl: state.videoUrl };
      Object.assign(state, STUDY_DEFAULTS, keep); $$("[data-field]").forEach((el) => (el.value = state[el.dataset.field])); persist(); draw();
    });
    $("#st-file").addEventListener("change", async (e) => {
      const file = e.target.files[0]; if (!file) return;
      if (!sb) return say("Sign in to the online database to upload images.", true);
      say("Uploading image…");
      try {
        const blob = await playThumbnail(file, $("#st-play").checked);
        const path = `email/study-malta-${Date.now()}.jpg`;
        const { error } = await sb.storage.from("marketing").upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (error) throw error;
        state.image = sb.storage.from("marketing").getPublicUrl(path).data.publicUrl;
        $('[data-field="image"]').value = state.image; persist(); draw(); say("Image uploaded.");
      } catch (err) { say(`Upload failed: ${err.message || err}`, true); }
      e.target.value = "";
    });
    $("#st-copy").addEventListener("click", async () => {
      try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([frame.contentDocument?.body?.innerText || ""], { type: "text/plain" }) })]); say("Email copied."); }
      catch (err) { say(`Could not copy (${err.message}).`, true); }
    });
    $("#st-download").addEventListener("click", () => {
      const doc = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(studySubject(state))}</title></head><body style="margin:0">\n${html}\n</body></html>\n`;
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([doc], { type: "text/html" })); a.download = `study-malta-${today()}.html`; a.click(); URL.revokeObjectURL(a.href);
    });
    $("#st-test").addEventListener("click", async () => {
      const bad = ready(); if (bad) return say(bad, true);
      const me = (await sb?.auth.getUser())?.data?.user?.email;
      const to = prompt("Send a test email to:", me || ""); if (!to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return;
      if (await queue("test", to.trim())) say(`Test queued for ${to}. It arrives within about a minute (Mac must be on). Check the spam folder too.`);
    });
    $("#st-send").addEventListener("click", async () => {
      const bad = ready(); if (bad) return say(bad, true);
      const n = recipients().length; if (!n) return say("No active subscribers in this group.", true);
      if (!confirm(`Send “${studySubject(state)}” to ${n} subscribers (${AUDIENCES.not_eligible.label})?\n\n${$("#st-cap").value} emails per day at random times between 08:00 and 20:00 Malta time.`)) return;
      if (await queue("not_eligible")) { say(`Campaign queued for ${n} subscribers. Follow progress in Email Tracking.`); setTimeout(() => (location.hash = "#/email-tracking"), 1200); }
    });
    draw();
  }

  async function renderLeads(view, jobs, bySlug, tplId = "sheet-leads") {
    const store = window.AdminStore, sb = store?.mode === "supabase" ? store.sb : null;
    const KEY = `admin:email-template:${tplId}`;
    const saved = ls.get(KEY) || {};
    // A new sheet template starts from the first one's text (edited in this browser), else the defaults.
    const state = { ...LEADS_DEFAULTS, ...(tplId !== "sheet-leads" && !saved.fields ? (ls.get("admin:email-template:sheet-leads") || {}).fields : {}), ...saved.fields };
    let sheet = saved.sheet || LEAD_TEMPLATES[tplId].sheet, list = saved.list || "st-julians-hospitality";
    const lists = await new Promise((res) => {
      if (window.OR_JOB_LISTS) return res(window.OR_JOB_LISTS);
      const sc = document.createElement("script"); sc.src = `/assets/job-lists.js?t=${Date.now()}`;
      sc.onload = () => res(window.OR_JOB_LISTS || {}); sc.onerror = () => res({}); document.head.appendChild(sc);
    });
    let camp = null, campErr = "";
    if (sb) { const { data, error } = await sb.from("email_campaigns").select("*").eq("template", tplId).eq("audience", "leads").order("created_at", { ascending: false }).limit(1); if (error) campErr = error.message; else camp = (data || [])[0] || null; }
    if (camp) { if (camp.source_url) sheet = camp.source_url; }
    const presetOf = (k) => ((lists[k] || {}).jobs || []).filter((s) => bySlug.has(s));
    // Chosen jobs: the live campaign's, else the last edit in this browser, else the preset list.
    let picks = ((camp && camp.jobs && camp.jobs.length ? camp.jobs : saved.picks) || presetOf(list)).filter((s) => bySlug.has(s));
    const persist = () => ls.set(KEY, { fields: state, sheet, list, picks });
    const field = (k, label, rows, hint) => `<label>${label}${rows ? `<textarea data-field="${k}" rows="${rows}">${esc(state[k])}</textarea>` : `<input data-field="${k}" value="${esc(state[k])}">`}${hint ? `<small class="muted">${hint}</small>` : ""}</label>`;
    const listJobs = () => picks.map((s) => bySlug.get(s)).filter(Boolean);

    view.innerHTML = `${HERO}${picker(tplId)}
      <section class="card"><h2 style="margin-top:0">1 · Google Sheet with the leads</h2>
        <div class="subscriber-toolbar"><label style="flex:1">Google Sheet link<input id="lt-sheet" value="${esc(sheet)}"></label><button type="button" class="btn" id="lt-check">Check sheet</button><a class="btn" id="lt-open" href="${esc(sheet)}" target="_blank" rel="noopener">Open sheet ↗</a></div>
        <p id="lt-sheet-info" class="muted small">Checking the sheet…</p>
        <p class="muted small">The sheet must be shared as <b>Anyone with the link → Viewer</b> so the Outreach Mac can read it. Columns used: <code>email</code>, <code>full_name</code>, <code>form_name</code>, <code>platform</code> (fb / ig), <code>created_time</code>. Meta test leads are skipped. Each address is emailed once.</p>
      </section>
      <div class="et-layout">
        <section class="card et-form"><h2 style="margin-top:0">2 · Content</h2>
          <p class="muted small">Personalised per lead: <code>{first_name}</code>, <code>{form_name}</code>, <code>{platform}</code>.</p>
          ${field("subject", "Subject line")}
          ${field("preheader", "Preview text")}
          ${field("heading", "Heading")}
          ${field("message", "Message", 6)}
          <div class="section-title" style="margin:14px 0 6px"><strong>Jobs in the email <span class="muted small" id="lt-count"></span></strong></div>
          <label>Start from a job list<span style="display:flex;gap:8px"><select id="lt-list" style="flex:1">${Object.entries(lists).map(([k, v]) => `<option value="${esc(k)}"${k === list ? " selected" : ""}>${esc(v.title || k)} (${(v.jobs || []).length} open)</option>`).join("")}</select><button type="button" class="btn small" id="lt-use-list">Use this list</button></span></label>
          <label>Choose jobs<input id="lt-search" type="search" placeholder="Search by job title, location or category"></label>
          <div id="lt-picked" class="lt-picked"></div>
          <div id="lt-joblist" class="lt-joblist"></div>
          <small class="muted" id="lt-jobs"></small>
          ${field("button", "Button under each job")}
          ${field("allButton", "Button at the end (opens the job list on /jobs/)")}
          ${field("notice", "Notice: how we process applications", 4)}
          <button type="button" class="btn link" id="lt-reset">Reset text to default</button>
        </section>
        <section class="card et-preview"><div class="section-title" style="margin-top:0"><h2 style="margin:0">3 · Preview &amp; automatic sending</h2><span><button type="button" class="btn small" data-width="600">Desktop</button> <button type="button" class="btn small" data-width="375">Mobile</button></span></div>
          <div class="et-send">
            <div><strong id="lt-state"></strong><p class="muted small" id="lt-state-text"></p></div>
            <label>Time between lead emails<select id="lt-gap"><option value="300">About 5 minutes</option><option value="600">About 10 minutes</option><option value="1200">About 20 minutes</option><option value="1800">About 30 minutes</option></select><small class="muted">Leads are emailed one at a time; each gap varies ±30 % so emails never go out in a burst.</small></label>
            <label id="lt-existing-wrap" style="display:flex;flex-direction:row;align-items:center;gap:8px;font-weight:600"><input type="checkbox" id="lt-existing" checked style="width:auto;margin:0"> Also email the leads already in the sheet</label>
            <div class="et-actions"><button type="button" class="btn" id="lt-test">Send test to me</button><button type="button" class="btn primary" id="lt-on"></button><button type="button" class="btn" id="lt-off" hidden>Turn off</button></div>
          </div>
          <p id="lt-status" class="msg" role="status"></p>
          <p class="muted small">Preview shows sample lead details (Maria · Facebook).</p>
          <iframe id="lt-frame" title="Email preview" class="et-frame"></iframe>
        </section>
      </div>`;

    const $ = (q) => view.querySelector(q), $$ = (q) => [...view.querySelectorAll(q)];
    const frame = $("#lt-frame"), status = $("#lt-status");
    const say = (m, bad) => { status.textContent = m; status.className = `msg${bad ? " error" : ""}`; };
    function draw() {
      const js = listJobs();
      $("#lt-count").textContent = `(${js.length} selected)`;
      $("#lt-jobs").textContent = js.length ? "Jobs appear in the email in this order. Click × to remove; tick more jobs above." : "Tick at least one job.";
      $("#lt-picked").innerHTML = js.map((j, i) => `<span class="lt-chip">${i + 1}. ${esc(j.title)} <small>${esc(j.location || "")}</small>${i ? `<button type="button" data-up="${esc(j.slug)}" title="Move up">↑</button>` : ""}<button type="button" data-remove="${esc(j.slug)}" title="Remove">×</button></span>`).join("");
      drawJobList();
      frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><div style="font:13px Arial;padding:10px 16px;background:#fff;border-bottom:1px solid #eee"><b>Subject:</b> ${esc(leadSubject(state))}</div>${leadsHtml(state, js, list, undefined, lists, tplId)}</body></html>`;
      const on = camp && camp.status === "sending", paused = camp && camp.status === "paused";
      $("#lt-state").textContent = on ? "🟢 Automatic sending is ON" : paused ? "⏸ Automatic sending is OFF" : "Automatic sending is not set up yet";
      $("#lt-state-text").innerHTML = on ? `New leads get this email one at a time, about ${Math.round((camp.gap_seconds || 600) / 60)} minutes apart (08:00–20:00 Malta; leads arriving at night get it from 08:00). ${camp.total || 0} lead(s) so far — see <a href="#/email-tracking/${camp.id}">Email Tracking</a>. After editing the text, press “Save changes”.`
        : `When it is on, the Outreach Mac checks the sheet every 2 minutes and emails every new lead once, from noreply@outreachrecruitment.net (replies go to sbarakat@outreachrecruitment.net). The Mac must be on and awake.`;
      $("#lt-on").textContent = on ? "Save changes" : "Save & turn on";
      $("#lt-off").hidden = !on;
      $("#lt-existing-wrap").hidden = !!camp;
    }
    function drawJobList() {
      const q = ($("#lt-search").value || "").trim().toLowerCase();
      const rows = jobs.filter((j) => !q || [j.title, j.location, j.category, j.salary].join(" ").toLowerCase().includes(q)).slice(0, q ? 200 : 60);
      $("#lt-joblist").innerHTML = rows.map((j) => `<label class="lt-jobrow"><input type="checkbox" data-pick="${esc(j.slug)}"${picks.includes(j.slug) ? " checked" : ""}><span><b>${esc(j.title)}</b> <small class="muted">${esc([j.location, j.category, j.salary].filter(Boolean).join(" · "))}</small></span></label>`).join("")
        + (!q && jobs.length > 60 ? `<p class="muted small" style="margin:6px 0 0">Showing the 60 newest jobs — search to find others (${jobs.length} open).</p>` : "")
        + (!rows.length ? `<p class="muted small">No open job matches “${esc(q)}”.</p>` : "");
    }
    async function checkSheet() {
      const info = $("#lt-sheet-info"), url = sheetCsv(sheet);
      if (!url) { info.textContent = "This is not a Google Sheets link."; info.className = "msg error"; return; }
      try {
        const r = await fetch(url, { cache: "no-store" }); const text = await r.text();
        if (!r.ok || /^\s*</.test(text)) throw new Error("not shared — set Share → Anyone with the link → Viewer");
        const rows = parseCsv(text);
        const real = rows.filter((x) => /@/.test(x.email || "") && !isTestLead(x.email, x.full_name));
        const forms = [...new Set(real.map((x) => cleanForm(x.form_name)).filter(Boolean))];
        const last = real.map((x) => x.created_time).filter(Boolean).sort().pop();
        info.className = "muted small";
        info.textContent = `✓ Sheet readable · ${real.length} lead(s)${rows.length - real.length ? ` (+${rows.length - real.length} test/invalid skipped)` : ""}${forms.length ? ` · form: ${forms.join(", ")}` : ""}${last ? ` · newest: ${new Date(last).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}`;
      } catch (e) { info.className = "msg error"; info.textContent = `Cannot read the sheet: ${e.message}`; }
    }
    async function save(statusValue, testEmail) {
      if (!sb) return say("Sign in to the online database first.", true);
      const html = leadsHtml(state, listJobs(), list, "send", lists, tplId);
      const base = { gap_seconds: +$("#lt-gap").value, template: tplId, subject: leadSubject(state, "send"), preheader: state.preheader.replace(/\{[a-z_]+\}/g, ""), html, jobs: listJobs().map((j) => j.slug), source_url: sheet };
      if (testEmail) {
        const { error } = await sb.from("email_campaigns").insert({ ...base, audience: "test", test_email: testEmail, gap_seconds: 60, daily_cap: 50, created_by: testEmail });
        if (error) return say(/source_url|meta|audience/.test(error.message) ? "One-time setup: run supabase/migrations/20261204120000_email_sheet_leads.sql in Supabase → SQL Editor." : error.message, true);
        return true;
      }
      const me = (await sb.auth.getUser()).data.user?.email || null;
      const res = camp
        ? await sb.from("email_campaigns").update({ ...base, status: statusValue }).eq("id", camp.id).select("*").single()
        : await sb.from("email_campaigns").insert({ ...base, audience: "leads", status: statusValue, daily_cap: 200, created_by: me,
            started_at: new Date().toISOString(), leads_since: $("#lt-existing").checked ? null : new Date().toISOString() }).select("*").single();
      if (res.error) return say(/source_url|leads_since|audience_check|meta/.test(res.error.message) ? "One-time setup: run supabase/migrations/20261204120000_email_sheet_leads.sql in Supabase → SQL Editor, then try again." : res.error.message, true);
      camp = res.data; draw(); return true;
    }

    $$("[data-field]").forEach((el) => el.addEventListener("input", () => { state[el.dataset.field] = el.value; persist(); draw(); }));
    $("#lt-list").addEventListener("change", (e) => { list = e.target.value; persist(); });
    $("#lt-use-list").addEventListener("click", () => { list = $("#lt-list").value; picks = presetOf(list); persist(); draw(); });
    $("#lt-search").addEventListener("input", drawJobList);
    $("#lt-joblist").addEventListener("change", (e) => {
      const slug = e.target.dataset.pick; if (!slug) return;
      picks = e.target.checked ? [...picks.filter((s) => s !== slug), slug] : picks.filter((s) => s !== slug);
      persist(); draw();
    });
    $("#lt-picked").addEventListener("click", (e) => {
      const rm = e.target.dataset.remove, up = e.target.dataset.up;
      if (rm) picks = picks.filter((s) => s !== rm);
      if (up) { const i = picks.indexOf(up); if (i > 0) [picks[i - 1], picks[i]] = [picks[i], picks[i - 1]]; }
      if (rm || up) { persist(); draw(); }
    });
    $("#lt-sheet").addEventListener("change", (e) => { sheet = e.target.value.trim(); $("#lt-open").href = sheet; persist(); checkSheet(); });
    $("#lt-check").addEventListener("click", checkSheet);
    $("#lt-reset").addEventListener("click", () => { if (!confirm("Reset the text to the default?")) return; Object.assign(state, LEADS_DEFAULTS); $$("[data-field]").forEach((el) => (el.value = state[el.dataset.field])); persist(); draw(); });
    $$("[data-width]").forEach((b) => b.addEventListener("click", () => (frame.style.maxWidth = `${b.dataset.width}px`)));
    $("#lt-test").addEventListener("click", async () => {
      const me = (await sb?.auth.getUser())?.data?.user?.email;
      const to = prompt("Send a test email to:", me || ""); if (!to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return;
      if (await save(null, to.trim())) say(`Test queued for ${to}. It arrives within about a minute (Mac must be on). Check the spam folder too.`);
    });
    $("#lt-on").addEventListener("click", async () => {
      if (!listJobs().length) return say("Choose at least one job.", true);
      const first = !camp || camp.status !== "sending";
      if (first && !confirm(`Turn on automatic emails?\n\nEvery ${camp || !$("#lt-existing").checked ? "new " : ""}lead in the Google Sheet gets this email once, within a few minutes (08:00–20:00 Malta).`)) return;
      if (await save("sending")) say(first ? "Automatic sending is ON. New leads are picked up within 2 minutes." : "Changes saved — new leads get the updated email.");
    });
    $("#lt-off").addEventListener("click", async () => { if (await save("paused")) say("Automatic sending is OFF. Leads stay in the sheet; nothing is emailed until you turn it on again."); });

    $("#lt-gap").value = String(camp && [300, 600, 1200, 1800].includes(camp.gap_seconds) ? camp.gap_seconds : 600);
    $("#lt-gap").addEventListener("change", () => { if (camp) say("Press “Save changes” to apply the new time between emails."); });
    draw(); checkSheet();
  }

  // ── Data ──
  const targetCache = new Map();
  async function targetLocation(slug) {
    if (targetCache.has(slug)) return targetCache.get(slug);
    const p = fetch(`/jobs/${slug}/`, { cache: "no-cache" }).then((r) => r.ok ? r.text() : "").then((html) => {
      const m = html.match(/Target Location<\/div>\s*<div[^>]*>([^<]*)</);
      if (!m) return "";
      const d = document.createElement("textarea"); d.innerHTML = m[1].trim(); return d.value;
    }).catch(() => "");
    targetCache.set(slug, p);
    return p;
  }
  const worldwide = (t) => /worldwide|international applicants welcome/i.test(t || "");

  window.renderEmailTemplates = async function (view) {
    view.innerHTML = `<section class="card hero"><div class="kicker">Marketing · Email</div><h1>Email templates</h1><p>Branded emails for job-alert subscribers. The header and footer stay the same; pick a template, edit the text, choose who receives it, then copy the email and the recipient list.</p></section><section class="card"><p class="muted" role="status">Loading jobs and subscribers…</p></section>`;
    const box = view.lastElementChild;
    let jobs = [], subscribers = [], subError = "";
    try {
      const r = await fetch(CFG.JOBS_REGISTRY || "../tools/jobs_registry.json", { cache: "no-cache" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      jobs = (await r.json()).filter(isOpen).sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.title.localeCompare(b.title));
    } catch (e) { box.innerHTML = `<p class="msg error">Could not load the job list (${esc(e.message)}).</p>`; return; }
    const store = window.AdminStore;
    if (store?.mode === "supabase" && store.sb) {
      const { data, error } = await store.sb.from("job_alert_subscribers").select("full_name,email,country_name,country_code,sources,status").eq("status", "active");
      if (error) subError = error.message; else subscribers = data || [];
    } else subError = "Sign in to the online database to load the recipient lists.";
    const bySlug = new Map(jobs.map((j) => [j.slug, j]));
    view.onclick = (e) => {
      const b = e.target.closest("[data-template]"); if (!b) return;
      ls.set(CURRENT_KEY, b.dataset.template); window.renderEmailTemplates(view);
    };
    if (ls.get(CURRENT_KEY) in LEAD_TEMPLATES) return renderLeads(view, jobs, bySlug, ls.get(CURRENT_KEY));
    if (ls.get(CURRENT_KEY) === "study-malta") return renderStudy(view, subscribers, subError);

    const tpl = TEMPLATES[0];
    const KEY = `admin:email-template:${tpl.id}`;
    const saved = ls.get(KEY) || {};
    const state = { ...tpl.defaults, ...saved.fields, audience: saved.audience || "eligible" };
    let picks = (saved.jobs || []).filter((s) => bySlug.has(s));
    const newest = () => jobs.slice(0, JOB_COUNT).map((j) => j.slug);
    if (picks.length !== JOB_COUNT) picks = [...picks, ...newest().filter((s) => !picks.includes(s))].slice(0, JOB_COUNT);
    const persist = () => ls.set(KEY, { fields: Object.fromEntries(Object.keys(tpl.defaults).map((k) => [k, state[k]])), jobs: picks, audience: state.audience });

    const count = (a) => subscribers.filter((s) => eligibilityOf(s) === a).length;
    const options = jobs.map((j) => `<option value="${esc(j.slug)}">${esc(j.title)} — ${esc(j.location)} (${esc(j.date)})</option>`).join("");
    const field = (k, label, rows) => rows
      ? `<label>${label}<textarea data-field="${k}" rows="${rows}">${esc(state[k])}</textarea></label>`
      : `<label>${label}<input data-field="${k}" value="${esc(state[k])}"></label>`;

    view.innerHTML = `<section class="card hero"><div class="kicker">Marketing · Email</div><h1>Email templates</h1><p>Branded emails for job-alert subscribers. The header and footer stay the same; pick a template, edit the text, choose who receives it, then copy the email and the recipient list.</p></section>
      ${picker("new-jobs")}
      <section class="card"><h2 style="margin-top:0">1 · Who will receive it</h2>
        <div class="subscriber-eligibility et-audience">${Object.entries(AUDIENCES).map(([k, a]) => `<button class="card ${k === "eligible" ? "eligible" : "not-eligible"}${state.audience === k ? " active" : ""}" type="button" data-audience="${k}" aria-pressed="${state.audience === k}"><span>${a.label}</span><strong>${subError ? "—" : count(k)}</strong><small>Active subscribers</small></button>`).join("")}</div>
        ${subError ? `<p class="msg error">${esc(subError)}</p>` : ""}
        <p id="et-audience-warning" class="msg" hidden></p>
      </section>
      <div class="et-layout">
        <section class="card et-form"><h2 style="margin-top:0">2 · Content</h2>
          ${field("subject", "Subject line")}
          ${field("preheader", "Preview text (shown after the subject in the inbox)")}
          ${field("heading", "Heading")}
          ${field("message", "Message", 5)}
          <div class="section-title" style="margin:14px 0 6px"><strong>Jobs (${JOB_COUNT})</strong><button type="button" class="btn small" id="et-newest">Use ${JOB_COUNT} newest</button></div>
          <div id="et-jobs" class="et-jobs">${picks.map((_, i) => `<div class="et-job"><select data-job="${i}">${options}</select><small data-target="${i}" class="muted"></small></div>`).join("")}</div>
          ${field("button", "Button text")}
          ${field("notice", "Notice: how we process applications", 4)}
          <button type="button" class="btn link" id="et-reset">Reset text to default</button>
        </section>
        <section class="card et-preview"><div class="section-title" style="margin-top:0"><h2 style="margin:0">3 · Preview &amp; send</h2><span><button type="button" class="btn small" data-width="600">Desktop</button> <button type="button" class="btn small" data-width="375">Mobile</button></span></div>
          <div class="et-actions">
            <button type="button" class="btn primary" id="et-copy-email">Copy email</button>
            <button type="button" class="btn" id="et-copy-subject">Copy subject</button>
            <button type="button" class="btn" id="et-download">Download HTML</button>
            <button type="button" class="btn" id="et-copy-recipients">Copy recipients</button>
            <button type="button" class="btn" id="et-export">Export recipients CSV</button>
          </div>
          <div class="et-send">
            <div><strong>Send from Google Workspace</strong><p class="muted small">One email per person (no BCC), personal greeting and unsubscribe link, sent slowly by the Outreach Mac. Track results in <a href="#/email-tracking">Email Tracking</a>.</p></div>
            <label>Emails per day<select id="et-cap"><option value="25">25 per day</option><option value="50" selected>50 per day</option><option value="100">100 per day</option></select></label>
            <p id="et-eta" class="muted small"></p>
            <div class="et-actions"><button type="button" class="btn" id="et-test">Send test to me</button><button type="button" class="btn primary" id="et-send">Start sending</button></div>
          </div>
          <p id="et-status" class="msg" role="status">Or copy the email → paste into a new Gmail/Outlook message, put the recipients in <b>BCC</b>.</p>
          <iframe id="et-frame" title="Email preview" class="et-frame"></iframe>
        </section>
      </div>`;

    const $ = (s) => view.querySelector(s), $$ = (s) => [...view.querySelectorAll(s)];
    const frame = $("#et-frame"), status = $("#et-status"), warning = $("#et-audience-warning");
    const say = (msg, bad) => { status.textContent = msg; status.className = `msg${bad ? " error" : ""}`; };
    const chosen = () => picks.map((s) => bySlug.get(s)).filter(Boolean);
    const recipients = () => subscribers.filter((s) => eligibilityOf(s) === state.audience);
    let html = "";

    async function refreshTargets() {
      const list = chosen();
      const targets = await Promise.all(list.map((j) => targetLocation(j.slug)));
      list.forEach((j, i) => { j.target_location = targets[i]; const el = view.querySelector(`[data-target="${i}"]`); if (el) el.textContent = targets[i] ? `Open to: ${targets[i]}` : ""; });
      const blocked = list.filter((j) => !worldwide(j.target_location));
      warning.hidden = state.audience !== "not_eligible" || !blocked.length;
      warning.className = "msg error";
      warning.textContent = `${blocked.length} of ${list.length} selected jobs only accept residents of Malta/Europe, so these recipients cannot apply for them: ${blocked.map((j) => j.title).join(", ")}. Choose roles marked “International Applicants Welcome” or “Worldwide” for this audience.`;
      draw();
    }
    function draw() {
      html = tpl.build(state, chosen());
      frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0">${html}</body></html>`;
      $("#et-copy-recipients").textContent = `Copy ${recipients().length} recipients`;
      const n = recipients().length, perDay = +$("#et-cap").value, days = Math.ceil(n / perDay);
      $("#et-send").textContent = `Start sending to ${n}`;
      $("#et-eta").textContent = n ? `${perDay} emails per day at random times between 08:00 and 20:00 (Malta), so ${days === 1 ? "1 day" : `about ${days} days`} for ${n} people. Replies go to sbarakat@outreachrecruitment.net. The Mac must be on and awake.` : "";
    }
    async function queue(audience, testEmail) {
      if (!store?.sb || store.mode !== "supabase") return say("Sign in to the online database to send.", true);
      const row = { template: tpl.id, subject: state.subject, preheader: state.preheader, html: tpl.build(state, chosen(), "send"),
        audience, test_email: testEmail || null, jobs: picks, gap_seconds: 600, daily_cap: +$("#et-cap").value, created_by: testEmail || (await store.sb.auth.getUser()).data.user?.email || null };
      const { error } = await store.sb.from("email_campaigns").insert(row);
      if (error) return say(/email_campaigns/.test(error.message) ? "Run supabase/migrations/20261201120000_email_campaigns.sql in Supabase → SQL Editor first." : error.message, true);
      return true;
    }

    $$("[data-job]").forEach((sel) => {
      sel.value = picks[+sel.dataset.job];
      sel.addEventListener("change", () => { picks[+sel.dataset.job] = sel.value; persist(); refreshTargets(); });
    });
    $$("[data-field]").forEach((el) => el.addEventListener("input", () => { state[el.dataset.field] = el.value; persist(); draw(); }));
    $$("[data-audience]").forEach((b) => b.addEventListener("click", () => {
      state.audience = b.dataset.audience; persist();
      $$("[data-audience]").forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
      refreshTargets();
    }));
    $("#et-newest").addEventListener("click", () => { picks = newest(); $$("[data-job]").forEach((s) => (s.value = picks[+s.dataset.job])); persist(); refreshTargets(); });
    $("#et-reset").addEventListener("click", () => {
      if (!confirm("Reset the subject, message, button and notice to the default text?")) return;
      Object.assign(state, tpl.defaults); $$("[data-field]").forEach((el) => (el.value = state[el.dataset.field])); persist(); draw();
    });
    $$("[data-width]").forEach((b) => b.addEventListener("click", () => (frame.style.maxWidth = `${b.dataset.width}px`)));

    $("#et-copy-email").addEventListener("click", async () => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([frame.contentDocument?.body?.innerText || ""], { type: "text/plain" }) })]);
        say("Email copied. Paste it into a new Gmail/Outlook message, add the subject, and put the recipients in BCC.");
      } catch (e) { say(`Could not copy (${e.message}). Use Download HTML instead.`, true); }
    });
    $("#et-copy-subject").addEventListener("click", async () => { await navigator.clipboard.writeText(state.subject); say("Subject copied."); });
    $("#et-download").addEventListener("click", () => {
      const doc = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(state.subject)}</title></head><body style="margin:0">\n${html}\n</body></html>\n`;
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([doc], { type: "text/html" }));
      a.download = `${tpl.id}-${today()}.html`; a.click(); URL.revokeObjectURL(a.href);
      say("HTML downloaded — import it into your email tool (Brevo, Mailchimp…) as a custom HTML email.");
    });
    $("#et-copy-recipients").addEventListener("click", async () => {
      const list = recipients(); if (!list.length) return say("No active subscribers in this group.", true);
      await navigator.clipboard.writeText(list.map((r) => r.email).join(", "));
      say(`${list.length} email addresses copied (${AUDIENCES[state.audience].short}). Paste them into BCC so recipients cannot see each other.`);
    });
    $("#et-export").addEventListener("click", () => {
      const list = recipients(); if (!list.length) return say("No active subscribers in this group.", true);
      const cell = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
      const csv = ["full_name,email,country_name,eu_vacancy_eligibility", ...list.map((r) => [r.full_name, r.email, r.country_name, AUDIENCES[state.audience].label.slice(2)].map(cell).join(","))].join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      a.download = `recipients-${state.audience}-${today()}.csv`; a.click(); URL.revokeObjectURL(a.href);
    });

    $("#et-cap").addEventListener("change", draw);
    $("#et-test").addEventListener("click", async () => {
      const me = (await store?.sb?.auth.getUser())?.data?.user?.email;
      const to = prompt("Send a test email to:", me || "");
      if (!to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return;
      if (await queue("test", to.trim())) say(`Test queued for ${to}. It arrives within about a minute (Mac must be on). Check the inbox AND the spam folder.`);
    });
    $("#et-send").addEventListener("click", async () => {
      const n = recipients().length;
      if (!n) return say("No active subscribers in this group.", true);
      const blocked = !warning.hidden ? `\n\nWarning: some selected jobs are not open to this group.` : "";
      if (!confirm(`Send “${state.subject}” to ${n} subscribers (${AUDIENCES[state.audience].label})?\n\n${$("#et-cap").value} emails per day at random times between 08:00 and 20:00 Malta time, from noreply@outreachrecruitment.net. Replies go to sbarakat@outreachrecruitment.net.${blocked}`)) return;
      if (await queue(state.audience)) { say(`Campaign queued for ${n} subscribers. Follow progress in Email Tracking.`); setTimeout(() => (location.hash = "#/email-tracking"), 1200); }
    });

    draw();
    refreshTargets();
  };
})();
