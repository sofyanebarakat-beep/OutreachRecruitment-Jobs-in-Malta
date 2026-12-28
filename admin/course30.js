/* Outreach Admin — Course + KPI sections for the 30-day SEO & KPI course.
 *
 * Storage: Supabase (project in config.js), locked by RLS to emails in public.admin_users.
 *   seo_settings  key "course30"  → course progress, day notes, baseline, priority keywords, KPI check-ins
 *   seo_kpi_daily (read-only here) → daily Search Console totals written by tools/seo_course_automation.py
 *   seo_keywords  (read-only here) → live keyword positions, source_key "gsc:<keyword>"
 * If the database cannot be reached the admin can run in browser-only mode (localStorage) and
 * copy that data to the database later.
 */
(() => {
  "use strict";
  const CFG = window.ADMIN_CONFIG || {};
  const C = window.COURSE30;
  const LOCAL_KEY = "course30:settings";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => new Date().toISOString().slice(0, 10);
  const num = (v) => (v === "" || v === null || v === undefined || isNaN(+v) ? null : +v);
  const fmt = (v, d = 0) => (v === null || v === undefined || isNaN(v) ? "—" : (+v).toLocaleString("en-GB", { maximumFractionDigits: d, minimumFractionDigits: d }));
  const pct = (a, b) => (a === null || b === null || !b ? null : ((a - b) / b) * 100);
  const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

  function defaults() {
    return {
      start_date: today(),
      completed: [1],
      day_notes: {},
      lesson_steps: {},
      lesson_notes: {},
      baseline: {
        date: CFG.BASELINE?.date || "", clicks28: CFG.BASELINE?.clicks28 ?? null,
        impressions28: CFG.BASELINE?.impressions28 ?? null, ctr: null, position: null,
        verified: false, note: C.baselineWarning,
      },
      keywords: [
        ...C.day1Keywords.map((k) => ({ ...k })),
        ...C.focusKeywords
          .map((k) => k.toLowerCase())
          .filter((k) => !C.day1Keywords.some((d) => d.keyword === k))
          .map((k) => ({ keyword: k, priority: "High", baseline_position: null })),
      ],
      checkins: [],
    };
  }

  // ── Storage ───────────────────────────────────────────────────────────────
  const Store = {
    mode: "local", sb: null, settings: null, auto: [], live: {},
    async load() {
      let s = null;
      if (this.mode === "supabase") {
        const { data, error } = await this.sb.from("seo_settings").select("value").eq("key", "course30").maybeSingle();
        if (error) throw error;
        s = data?.value || null;
      } else {
        try { s = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null"); } catch { s = null; }
      }
      this.settings = { ...defaults(), ...(s || {}) };
      if (!s) await this.save();
      await this.loadAuto();
    },
    async save() {
      if (this.mode === "supabase") {
        const { error } = await this.sb.from("seo_settings").upsert({ key: "course30", value: this.settings, updated_at: new Date().toISOString() });
        if (error) throw error;
      } else {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(this.settings));
      }
    },
    async loadAuto() {
      this.auto = []; this.live = {};
      if (this.mode !== "supabase") return;
      const daily = await this.sb.from("seo_kpi_daily").select("date,clicks,impressions,avg_position,organic_users,applications,employer_leads")
        .gte("date", daysAgo(150)).order("date");
      if (!daily.error) this.auto = daily.data || [];
      const keys = this.settings.keywords.map((k) => "gsc:" + k.keyword.toLowerCase());
      if (keys.length) {
        const kw = await this.sb.from("seo_keywords").select("source_key,current_position,volume,notes").in("source_key", keys);
        if (!kw.error) for (const r of kw.data || []) this.live[r.source_key.slice(4)] = r;
      }
    },
  };
  window.AdminStore = Store; // shared with marketing.js / images.js (same signed-in Supabase client)
  const save = async (msg) => {
    try { await Store.save(); if (msg) toast(msg); }
    catch (e) { toast("Could not save: " + (e.message || e), true); }
  };

  // ── Derived numbers ───────────────────────────────────────────────────────
  // Rolling 28-day totals from the automation's daily rows. When the automation has stored Search
  // Console's own 28-day property totals (settings.gsc_totals), those replace the summed daily
  // clicks/impressions/CTR/position, which never match the Search Console report exactly.
  function autoSeries() {
    const rows = Store.auto.filter((r) => r.clicks !== null || r.impressions !== null);
    const byDate = new Map(rows.map((r) => [r.date, r]));
    const verified = Store.settings.gsc_totals || [];
    const out = [];
    for (const r of rows) {
      let c = 0, i = 0, pw = 0, n = 0, users = 0, apps = 0, leads = 0, ga = 0;
      for (let k = 0; k < 28; k++) {
        const d = new Date(new Date(r.date).getTime() - k * 864e5).toISOString().slice(0, 10);
        const x = byDate.get(d);
        if (!x) continue;
        n++; c += x.clicks || 0; i += x.impressions || 0; pw += (x.avg_position || 0) * (x.impressions || 0);
        if (x.organic_users !== null && x.organic_users !== undefined) { ga++; users += x.organic_users; apps += x.applications || 0; leads += x.employer_leads || 0; }
      }
      if (n < 25) continue;
      const p = { date: r.date, source: "Search Console (auto)" };
      if (!verified.length) Object.assign(p, { clicks28: c, impressions28: i, ctr: i ? (c / i) * 100 : null, position: i ? pw / i : null });
      if (ga >= 25) Object.assign(p, { organic_users: users, applications: apps, employer_leads: leads, source: "GA4 (auto)" });
      if (Object.keys(p).length > 2) out.push(p);
    }
    return [...out, ...verified.map((v) => ({ ...v, source: "Search Console (verified)" }))];
  }
  function series() {
    const manual = Store.settings.checkins.map((c) => ({ ...c, source: "Check-in" }));
    const auto = autoSeries();
    const map = new Map();
    for (const p of [...auto, ...manual]) map.set(p.date, { ...(map.get(p.date) || {}), ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== null && v !== "")) });
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }
  function latest() {
    const s = series();
    const last = (field) => { for (let i = s.length - 1; i >= 0; i--) if (s[i][field] !== undefined && s[i][field] !== null) return { value: s[i][field], date: s[i].date, source: s[i].source }; return null; };
    return { clicks: last("clicks28"), impressions: last("impressions28"), ctr: last("ctr"), position: last("position"),
      applications: last("applications"), leads: last("employer_leads"), users: last("organic_users") };
  }
  function keywordRows() {
    return Store.settings.keywords.map((k) => {
      const live = Store.live[k.keyword.toLowerCase()];
      const current = num(k.manual_position) ?? (live ? num(live.current_position) : null);
      const impressions = num(k.manual_impressions) ?? (live ? num(live.volume) : null) ?? num(k.baseline_impressions);
      return { ...k, current, impressions, liveNote: live?.notes || "", top10: current !== null && current <= 10 };
    });
  }
  const completedSet = () => new Set(Store.settings.completed || []);
  const currentDay = () => { const done = completedSet(); for (let d = 1; d <= 30; d++) if (!done.has(d)) return d; return 30; };
  const phaseOf = (day) => C.phases.find((p) => day >= p.days[0] && day <= p.days[1]);
  const lessonOf = (day) => C.lessons.find((lesson) => lesson.day === day);

  const ProofStore = {
    db: null,
    async open() {
      if (this.db) return this.db;
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open("outreach-course-proof", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("proofs");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      return this.db;
    },
    async get(day) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const req = db.transaction("proofs").objectStore("proofs").get(day);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    },
    async set(day, value) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const req = db.transaction("proofs", "readwrite").objectStore("proofs").put(value, day);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    },
    async remove(day) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const req = db.transaction("proofs", "readwrite").objectStore("proofs").delete(day);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
  };

  function visualType(day) {
    if (day <= 7) return "search";
    if (day <= 14) return "page";
    if (day <= 21) return "links";
    if (day <= 28) return "audit";
    return "plan";
  }
  function lessonVisual(lesson) {
    const type = visualType(lesson.day);
    const common = `<div class="visual-browser"><div class="visual-bar"><i></i><i></i><i></i><span>outreachrecruitment.net · practice</span></div>`;
    if (type === "search") return `${common}<div class="visual-screen visual-search"><div class="visual-side">Performance<br><b>Search results</b><br>Queries<br>Pages</div><div class="visual-content"><div class="visual-filter">① Last 28 complete days</div><div class="visual-metrics"><b>② Clicks<br><strong>1,284</strong></b><b>Impressions<br><strong>48.6K</strong></b><b>CTR<br><strong>2.6%</strong></b></div><div class="visual-chart"><span></span></div><div class="visual-arrow">③ Record the result ↓</div></div></div></div>`;
    if (type === "page") return `${common}<div class="visual-screen visual-page"><div class="visual-serp"><small>outreachrecruitment.net › jobs</small><b>② Clear page title with Malta context</b><p>③ A useful description that answers the searcher's need.</p></div><div class="visual-document"><em>① One clear H1</em><span></span><span></span><mark>④ Helpful next action</mark></div></div></div>`;
    if (type === "links") return `${common}<div class="visual-screen visual-links"><div class="visual-node main">③ Outreach<br>resource</div><div class="visual-node n1">① Relevant<br>website</div><div class="visual-node n2">② Useful<br>audience</div><div class="visual-node n3">④ Measured<br>result</div><svg viewBox="0 0 500 180" aria-hidden="true"><path d="M110 45 L245 90 M390 45 L270 90 M250 105 L375 145"/></svg></div></div>`;
    if (type === "audit") return `${common}<div class="visual-screen visual-audit"><div class="visual-checks"><b>SEO experiment</b><span>✓ ① Save the baseline</span><span>✓ ② Make one change</span><span>◷ ③ Wait for review date</span><span>○ ④ Record the decision</span></div><div class="visual-score"><strong>1</strong><small>change at a time</small></div></div></div>`;
    return `${common}<div class="visual-screen visual-plan"><div class="visual-road"><span>① Audit</span><i></i><span>② Prioritise</span><i></i><span>③ Assign</span><i></i><span>④ Measure</span></div><div class="visual-finish">60-day growth plan</div></div></div>`;
  }
  function comparisonFor(lesson) {
    const bad = lesson.day <= 7 ? "SEO keyword — improve ranking" : lesson.day <= 14 ? "Best page | Home" : lesson.day <= 21 ? "Hello, please link to our website." : lesson.day <= 28 ? "Changed many things — check later" : "Improve SEO soon";
    const good = lesson.day <= 7 ? "recruitment agencies malta · commercial intent · position 9.6 · /about" : lesson.day <= 14 ? "Recruitment Agency in Malta | Outreach Recruitment" : lesson.day <= 21 ? "Your Malta careers guide answers visa questions; our verified job checklist could help its readers." : lesson.day <= 28 ? "Title changed 30 Oct · CTR baseline 1.8% · review after 28 days" : "Improve five priority pages · owner: Sofia · target: +20% clicks · review: 29 Dec";
    return { bad, good };
  }
  function noteTemplate(lesson, quickNote = "") {
    return `<h2>Day ${lesson.day} · ${esc(lesson.title)}</h2><p><strong>Date:</strong> ${today()}</p><h3>What I learned</h3><p>Write the main idea in your own words.</p><h3>What I practised</h3><ul><li>Action completed:</li><li>Page, keyword or tool used:</li></ul><h3>Result and evidence</h3><p>Record the number, observation, link or screenshot that proves the work.</p>${quickNote ? `<p><strong>Earlier quick note:</strong> ${esc(quickNote)}</p>` : ""}<h3>Problem or question</h3><p>What was unclear or blocked?</p><h3>My next action</h3><p>Write one specific action and a review date.</p>`;
  }
  function sanitiseNoteHtml(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    const allowed = new Set(["H1", "H2", "H3", "H4", "P", "DIV", "BR", "HR", "STRONG", "B", "EM", "I", "U", "S", "UL", "OL", "LI", "SPAN", "MARK", "BLOCKQUOTE", "PRE", "CODE", "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TH", "TD", "A"]);
    [...template.content.querySelectorAll("*")].forEach((node) => {
      if (node.tagName === "FONT") {
        const span = document.createElement("span"), colour = node.getAttribute("color") || "";
        if (/^(#[0-9a-f]{3,8}|rgb\([\d\s,.%]+\)|[a-z]+)$/i.test(colour)) span.style.color = colour;
        span.append(...node.childNodes); node.replaceWith(span); return;
      }
      if (!allowed.has(node.tagName)) { node.replaceWith(...node.childNodes); return; }
      const colour = node.style.color, href = node.getAttribute("href") || "", colspan = node.getAttribute("colspan"), rowspan = node.getAttribute("rowspan");
      [...node.attributes].forEach((a) => node.removeAttribute(a.name));
      if (colour && /^(#[0-9a-f]{3,8}|rgb\([\d\s,.%]+\)|[a-z]+)$/i.test(colour)) node.style.color = colour;
      if (node.tagName === "A" && /^(https?:|mailto:)/i.test(href)) { node.href = href; node.target = "_blank"; node.rel = "noopener"; }
      if (["TH", "TD"].includes(node.tagName)) {
        if (/^\d{1,2}$/.test(colspan || "")) node.setAttribute("colspan", colspan);
        if (/^\d{1,2}$/.test(rowspan || "")) node.setAttribute("rowspan", rowspan);
      }
    });
    return template.innerHTML;
  }
  function markdownInline(text) {
    return esc(text)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
  }
  function plainTextToNoteHtml(text) {
    const lines = String(text || "").replace(/\r/g, "").split("\n"), out = [];
    for (let i = 0; i < lines.length;) {
      const line = lines[i], next = lines[i + 1] || "";
      if (/^\s*\|?.+\|.+\|?\s*$/.test(line) && /^\s*\|?\s*:?-{3,}/.test(next)) {
        const rows = [line]; let cursor = i + 2;
        while (cursor < lines.length && /^\s*\|?.+\|.+\|?\s*$/.test(lines[cursor])) rows.push(lines[cursor++]);
        const rowHtml = rows.map((r, ri) => { const cells = r.trim().replace(/^\||\|$/g, "").split("|"); const tag = ri ? "td" : "th"; return `<tr>${cells.map((c) => `<${tag}>${markdownInline(c.trim())}</${tag}>`).join("")}</tr>`; }).join("");
        out.push(`<table><thead>${rowHtml.split("</tr>")[0]}</tr></thead><tbody>${rowHtml.split("</tr>").slice(1).join("</tr>")}</tbody></table>`); i = cursor; continue;
      }
      if (/^#{1,4}\s+/.test(line)) { const n = Math.min(4, line.match(/^#+/)[0].length); out.push(`<h${n}>${markdownInline(line.replace(/^#{1,4}\s+/, ""))}</h${n}>`); i++; continue; }
      if (/^>\s?/.test(line)) { out.push(`<blockquote>${markdownInline(line.replace(/^>\s?/, ""))}</blockquote>`); i++; continue; }
      if (/^[-*]\s+/.test(line)) { const items = []; while (i < lines.length && /^[-*]\s+/.test(lines[i])) items.push(`<li>${markdownInline(lines[i++].replace(/^[-*]\s+/, ""))}</li>`); out.push(`<ul>${items.join("")}</ul>`); continue; }
      if (/^\d+[.)]\s+/.test(line)) { const items = []; while (i < lines.length && /^\d+[.)]\s+/.test(lines[i])) items.push(`<li>${markdownInline(lines[i++].replace(/^\d+[.)]\s+/, ""))}</li>`); out.push(`<ol>${items.join("")}</ol>`); continue; }
      if (!line.trim()) out.push("<p><br></p>"); else out.push(`<p>${markdownInline(line)}</p>`);
      i++;
    }
    return sanitiseNoteHtml(out.join(""));
  }
  const noteText = (html) => { const el = document.createElement("div"); el.innerHTML = html || ""; return (el.textContent || "").replace(/\s+/g, " ").trim(); };

  // ── Course section ────────────────────────────────────────────────────────
  let selectedDay = null;
  function renderCourse() {
    const s = Store.settings, done = completedSet(), cur = currentDay(), ph = phaseOf(cur);
    selectedDay = selectedDay || cur;
    const kw = keywordRows().filter((k) => C.day1Keywords.some((d) => d.keyword === k.keyword));
    const pctDone = Math.round((done.size / 30) * 100);
    $("#view").innerHTML = `
      <section class="card hero">
        <div class="kicker">${esc(C.subtitle)}</div>
        <h1>${esc(C.title)}</h1>
        <p>Day ${cur} of 30 · ${esc(ph?.label || "")} — ${esc(ph?.title || "")}</p>
      </section>

      <section class="card next">
        <div class="section-title"><h2>Today · Day ${cur}</h2><span class="muted small">${done.size}/30 lessons done</span></div>
        ${cur === C.nextStep.day ? `<p><strong>${esc(C.nextStep.title)}.</strong> ${esc(C.nextStep.text)}</p>` : `<p><strong>${esc(ph.title)}.</strong> ${esc(ph.summary)}</p>`}
        <div class="progress" aria-label="Course progress ${pctDone}%"><span style="width:${pctDone}%"></span></div>
        <div class="form-actions"><button class="btn primary" id="finish-today">Continue Day ${cur} step by step</button>
          <a class="btn" href="#/kpi">Record today's KPIs</a></div>
      </section>

      <section class="card">
        <div class="section-title"><h2>30-day plan</h2><span class="muted small">Click a day to open it</span></div>
        <div class="day-grid" role="list">
          ${Array.from({ length: 30 }, (_, i) => i + 1).map((d) => `<button class="day ${done.has(d) ? "done" : ""} ${d === cur ? "today" : ""}" data-day="${d}" role="listitem"
            aria-label="Day ${d}${done.has(d) ? ", done" : ""}${d === cur ? ", today" : ""}">${done.has(d) ? "✓" : d}</button>`).join("")}
        </div>
        <div id="day-panel" style="margin-top:14px"></div>
      </section>

      <section class="card">
        <h2>1. Main objective</h2>
        <p>${esc(C.objective)}</p>
        <p class="muted">We will focus on ranking these keywords in Google's Top 10:</p>
        <ul class="chips">${C.focusKeywords.map((k) => `<li class="chip">${esc(k)}</li>`).join("")}</ul>
      </section>

      <section class="card">
        <h2>2. Daily course structure</h2>
        <div class="table-wrap"><table>
          <thead><tr><th>Activity</th><th class="num">Duration</th><th>Objective</th></tr></thead>
          <tbody>${C.dailyStructure.map((r) => `<tr><td>${esc(r.activity)}</td><td class="num">${r.minutes} min</td><td>${esc(r.objective)}</td></tr>`).join("")}
          <tr><td><strong>Total</strong></td><td class="num"><strong>60 min</strong></td><td>One lesson daily</td></tr></tbody>
        </table></div>
      </section>

      <section>
        <h2 style="margin:4px 0 10px">3. Your 30-day learning plan</h2>
        <div class="grid-2">
          ${C.phases.map((p) => `<article class="card phase ${p === ph ? "current" : ""}">
            <span class="days">${esc(p.label)}${p.label.startsWith("Days") ? "" : ` · Days ${p.days[0]}–${p.days[1]}`}${p === ph ? " · current" : ""}</span>
            <h3>${esc(p.title)}</h3>
            <p class="small" style="margin:0">${esc(p.summary)}</p>
            <div class="small muted">KPIs</div>
            <ul>${p.kpis.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>
          </article>`).join("")}
        </div>
      </section>

      <section class="card">
        <h2>4. Your current progress</h2>
        <p class="muted">Keywords recorded from Google Search Console on Day 1${Object.keys(Store.live).length ? " · current positions update automatically" : ""}.</p>
        <div class="table-wrap"><table>
          <thead><tr><th>Keyword</th><th class="num">Day 1 position</th><th class="num">Current position</th><th>Priority</th></tr></thead>
          <tbody>${kw.map((k) => `<tr><td>${esc(k.keyword)}</td><td class="num">${fmt(k.baseline_position, 1)}</td>
            <td class="num">${fmt(k.current, 1)}</td><td>${esc(k.priority)}</td></tr>`).join("")}</tbody>
        </table></div>
        <p style="margin-top:10px">${esc(C.firstOpportunity)}</p>
        ${s.baseline.verified ? "" : `<p class="status warn">⚠ ${esc(C.baselineWarning)}</p>`}
      </section>

      <section class="card">
        <h2>5. Course success KPIs</h2>
        <p class="muted">${esc(C.targetsNote)}</p>
        <div class="grid-4">${C.targets.map((t) => `<div class="card kpi-card" style="background:var(--surface-2)">
          <div class="value">${esc(t.value)}</div><div class="label">${esc(t.label)}</div></div>`).join("")}</div>
        <div class="form-actions"><a class="btn" href="#/kpi">Track these in KPI →</a></div>
      </section>

      <section class="card">
        <h2>6. Tools we will use</h2>
        <ul>${C.tools.map((t) => `<li><strong>${esc(t.name)}</strong> — ${esc(t.use)}</li>`).join("")}</ul>
        <p><strong>Your next step: Day ${C.nextStep.day} — ${esc(C.nextStep.title)}.</strong> ${esc(C.nextStep.text)}</p>
      </section>`;

    const panel = () => {
      const d = selectedDay, p = phaseOf(d), lesson = lessonOf(d), isDone = completedSet().has(d);
      const stepState = Store.settings.lesson_steps?.[d] || [];
      const stepsDone = lesson.steps.filter((_, i) => stepState[i]).length;
      const comparison = comparisonFor(lesson);
      const template = C.practiceTemplates[p.id];
      $("#day-panel").innerHTML = `<div class="card" style="background:var(--surface-2)">
        <div class="section-title"><div><div class="kicker muted">Day ${d} · ${esc(p.label)}</div><h3>${esc(lesson.title)}</h3></div>
          <span class="status ${isDone ? "good" : "none"}">${isDone ? "✓ Done" : "Not done yet"}</span></div>
        <p class="lesson-goal"><strong>Goal:</strong> ${esc(lesson.goal)}</p>
        <div class="practice-flow" aria-label="Lesson workflow"><span class="active">1 Learn</span><b>→</b><span>2 Look</span><b>→</b><span>3 Practise</span><b>→</b><span>4 Prove</span><b>→</b><span>5 Complete</span></div>
        <details class="visual-example" open>
          <summary>See the picture example</summary>
          <p class="small muted">Follow the numbered markers from 1 to 4. This is a simplified picture of the workflow, so the live tool may look slightly different.</p>
          ${lessonVisual(lesson)}
        </details>
        <div class="example-compare">
          <div class="example-bad"><span>✕ Avoid this</span><p>${esc(comparison.bad)}</p><small>Too vague, unmeasured or not useful to the reader.</small></div>
          <div class="example-good"><span>✓ Better example</span><p>${esc(comparison.good)}</p><small>Specific, relevant and possible to check later.</small></div>
        </div>
        <div class="lesson-progress"><span>${stepsDone} of ${lesson.steps.length} steps complete</span><div class="progress" aria-label="Day ${d} progress ${Math.round((stepsDone / lesson.steps.length) * 100)}%"><span style="width:${(stepsDone / lesson.steps.length) * 100}%"></span></div></div>
        <h4 class="practice-heading">Now do it yourself</h4>
        <ol class="lesson-steps">
          ${lesson.steps.map((step, i) => `<li class="lesson-step ${stepState[i] ? "complete" : ""}">
            <label><input type="checkbox" data-step="${i}" ${stepState[i] ? "checked" : ""}><span><strong>Step ${i + 1}</strong>${esc(step)}</span></label>
          </li>`).join("")}
        </ol>
        <div class="lesson-outcome"><strong>Finish with:</strong> ${esc(lesson.outcome)}</div>
        <div class="practice-tools">
          <details class="help-box">
            <summary>Help me understand</summary>
            <div class="help-grid"><div><strong>Simple explanation</strong><p>${esc(lesson.goal)} Work through only one numbered action, save it, and then continue.</p></div><div><strong>Real Outreach example</strong><p>Use outreachrecruitment.net, its live job pages and its Search Console data—not imaginary figures.</p></div><div><strong>Common mistake</strong><p>Doing several unrelated changes together makes it difficult to understand what produced the result.</p></div><div><strong>2-minute version</strong><p>Read the goal, copy the template, complete Step 1 and write what you found in your notes.</p></div></div>
          </details>
          <details class="template-box">
            <summary>Practice template · ${esc(template.title)}</summary>
            <textarea id="practice-template" rows="10" readonly>${esc(template.text)}</textarea>
            <button class="btn small" id="copy-template" type="button">Copy template</button>
          </details>
        </div>
        <section class="proof-box">
          <div><h4>Upload your proof</h4><p class="small muted">Add a screenshot showing the work you completed. It is saved privately in this browser with Day ${d}.</p></div>
          <label class="proof-upload btn"><input id="proof-file" type="file" accept="image/png,image/jpeg,image/webp" hidden>Choose screenshot</label>
          <div id="proof-preview" class="proof-preview"><span class="muted small">No screenshot saved yet.</span></div>
        </section>
        <label>My notes for Day ${d}<textarea id="day-note" rows="3" placeholder="What did you learn, change and measure?">${esc(Store.settings.day_notes[d] || "")}</textarea></label>
        <div class="form-actions">
          <button class="btn primary" id="toggle-day" ${!isDone && stepsDone < lesson.steps.length ? "disabled" : ""}>${isDone ? "Mark as not done" : "Complete this lesson"}</button>
          <button class="btn" id="save-note">Save notes</button>
          <a class="btn" href="#/notes/${d}">Open full lesson note →</a>
        </div></div>`;
      $("#copy-template").onclick = async () => {
        await navigator.clipboard.writeText(template.text);
        toast("Practice template copied");
      };
      const showProof = async () => {
        const host = $("#proof-preview");
        try {
          const proof = await ProofStore.get(d);
          if (selectedDay !== d) return;
          if (!proof) { host.innerHTML = `<span class="muted small">No screenshot saved yet.</span>`; return; }
          const url = URL.createObjectURL(proof.blob);
          host.innerHTML = `<img src="${url}" alt="Uploaded practice proof for Day ${d}"><div><strong>${esc(proof.name)}</strong><small>${new Date(proof.savedAt).toLocaleString("en-GB")}</small><button class="btn small" id="delete-proof" type="button">Remove</button></div>`;
          $("#delete-proof").onclick = async () => { URL.revokeObjectURL(url); await ProofStore.remove(d); toast("Screenshot removed"); showProof(); };
        } catch { host.innerHTML = `<span class="muted small">Screenshot storage is unavailable in this browser.</span>`; }
      };
      $("#proof-file").onchange = async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) return toast("Choose a PNG, JPG or WebP image smaller than 10 MB", true);
        try { await ProofStore.set(d, { blob: file, name: file.name, savedAt: new Date().toISOString() }); toast("Screenshot saved with this lesson"); showProof(); }
        catch { toast("Could not save the screenshot in this browser", true); }
      };
      showProof();
      $$("[data-step]", $("#day-panel")).forEach((box) => (box.onchange = async () => {
        Store.settings.lesson_steps ||= {};
        const state = [...(Store.settings.lesson_steps[d] || [])];
        state[+box.dataset.step] = box.checked;
        Store.settings.lesson_steps[d] = state;
        Store.settings.day_notes[d] = $("#day-note").value;
        await save(box.checked ? `Step ${+box.dataset.step + 1} completed` : `Step ${+box.dataset.step + 1} reopened`);
        panel();
      }));
      $("#toggle-day").onclick = async () => {
        const set = completedSet();
        set.has(d) ? set.delete(d) : set.add(d);
        Store.settings.completed = [...set].sort((a, b) => a - b);
        Store.settings.day_notes[d] = $("#day-note").value;
        await save(set.has(d) ? `Day ${d} marked as done` : `Day ${d} marked as not done`);
        renderCourse();
      };
      $("#save-note").onclick = async () => { Store.settings.day_notes[d] = $("#day-note").value; await save("Notes saved"); };
    };
    $$(".day").forEach((b) => (b.onclick = () => { selectedDay = +b.dataset.day; panel(); }));
    $("#finish-today").onclick = async () => {
      selectedDay = cur;
      panel();
      $("#day-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    panel();
  }

  // ── KPI section ───────────────────────────────────────────────────────────
  function status(cur, target, base, isCount = false) {
    if (cur === null || target === null) return `<span class="status none">No data yet</span>`;
    if (cur >= target) return `<span class="status good">✓ Target reached</span>`;
    if (isCount) return cur > 0 ? `<span class="status warn">↗ In progress</span>` : `<span class="status none">Not yet</span>`;
    if (base !== null && cur > base) return `<span class="status warn">↗ Improving</span>`;
    return `<span class="status bad">↘ Below baseline</span>`;
  }
  function kpiCard(label, value, sub, progress, statusHtml) {
    const w = Math.max(0, Math.min(100, progress ?? 0));
    return `<div class="card kpi-card"><div class="label">${label}</div><div class="value">${value}</div>
      <div class="sub">${sub}</div><div class="progress"><span style="width:${w}%"></span></div>${statusHtml}</div>`;
  }

  function renderKPI() {
    const s = Store.settings, b = s.baseline, L = latest(), kws = keywordRows();
    const tClicks = b.clicks28 ? Math.round(b.clicks28 * 1.2) : null;
    const tImpr = b.impressions28 ? Math.round(b.impressions28 * 1.3) : null;
    const priority = kws.filter((k) => k.priority !== "Maintain");
    const top10 = priority.filter((k) => k.top10).length;
    const lessons = completedSet().size;
    const prog = (cur, base, target) => (cur === null || base === null || target === null || target === base ? 0 : ((cur - base) / (target - base)) * 100);
    const cVal = L.clicks?.value ?? null, iVal = L.impressions?.value ?? null;
    const ser = series();

    $("#view").innerHTML = `
      <section class="card hero">
        <div class="kicker">Course KPIs · 90-day targets</div>
        <h1>KPI tracking</h1>
        <p>Baseline ${b.date ? `from ${esc(b.date)}` : "not set"} ${b.verified ? "· verified ✓" : "· needs verification"} · latest data ${esc(L.clicks?.date || L.impressions?.date || "—")}</p>
      </section>

      <section class="grid-4">
        ${kpiCard("Organic clicks (28 days)", fmt(cVal), `Baseline ${fmt(b.clicks28)} · target ${fmt(tClicks)} (+20%)` + (cVal !== null && b.clicks28 ? ` · ${pct(cVal, b.clicks28) >= 0 ? "+" : ""}${fmt(pct(cVal, b.clicks28), 1)}%` : ""), prog(cVal, b.clicks28, tClicks), status(cVal, tClicks, b.clicks28))}
        ${kpiCard("Google impressions (28 days)", fmt(iVal), `Baseline ${fmt(b.impressions28)} · target ${fmt(tImpr)} (+30%)` + (iVal !== null && b.impressions28 ? ` · ${pct(iVal, b.impressions28) >= 0 ? "+" : ""}${fmt(pct(iVal, b.impressions28), 1)}%` : ""), prog(iVal, b.impressions28, tImpr), status(iVal, tImpr, b.impressions28))}
        ${kpiCard("Priority keywords in Top 10", `${top10} / 5`, `${priority.length} priority keywords tracked`, (top10 / 5) * 100, status(top10, 5, 0, true))}
        ${kpiCard("Daily lessons completed", `${lessons} / 30`, `Next: Day ${currentDay()}`, (lessons / 30) * 100, status(lessons, 30, 0, true))}
      </section>

      <section class="grid-4">
        ${[["CTR", L.ctr ? fmt(L.ctr.value, 2) + "%" : "—", b.ctr !== null && b.ctr !== undefined ? `Baseline ${fmt(b.ctr, 2)}%` : ""],
           ["Average position", L.position ? fmt(L.position.value, 1) : "—", b.position ? `Baseline ${fmt(b.position, 1)}` : ""],
           ["Applications (28 days)", fmt(L.applications?.value), L.applications?.source || "Latest check-in"],
           ["Employer leads (28 days)", fmt(L.leads?.value), L.leads?.source || "Latest check-in"]]
          .map(([l, v, sub]) => `<div class="card kpi-card"><div class="label">${l}</div><div class="value" style="font-size:1.4rem">${v}</div><div class="sub">${sub}</div></div>`).join("")}
      </section>

      <section class="grid-2">
        <div class="card"><h2>Organic clicks · last 28 days</h2><div class="chart" id="chart-clicks"></div></div>
        <div class="card"><h2>Google impressions · last 28 days</h2><div class="chart" id="chart-impr"></div></div>
      </section>

      <section class="card">
        <div class="section-title"><h2>Record a check-in</h2><span class="muted small">Copy the "last 28 days" totals from Search Console${Store.auto.length ? " — clicks and impressions also arrive automatically" : ""}</span></div>
        <form id="checkin" class="form-grid">
          <label>Date<input type="date" name="date" value="${today()}" required></label>
          <label>Clicks (28 days)<input type="number" name="clicks28" min="0"></label>
          <label>Impressions (28 days)<input type="number" name="impressions28" min="0"></label>
          <label>CTR %<input type="number" step="0.01" name="ctr" min="0"></label>
          <label>Avg position<input type="number" step="0.1" name="position" min="0"></label>
          <label>Organic users (GA4)<input type="number" name="organic_users" min="0"></label>
          <label>Applications<input type="number" name="applications" min="0"></label>
          <label>Employer leads<input type="number" name="employer_leads" min="0"></label>
          <label style="grid-column:1/-1">Notes<input type="text" name="notes" placeholder="What changed? Which lesson/day?"></label>
          <div class="form-actions" style="grid-column:1/-1"><button class="btn primary" type="submit">Save check-in</button></div>
        </form>
      </section>

      <section class="card">
        <div class="section-title"><h2>Priority keywords</h2><span class="muted small">Target: 5 priority keywords in Google's Top 10${Object.keys(Store.live).length ? " · positions update daily from Search Console" : ""}</span></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Keyword</th><th>Priority</th><th class="num">Day 1</th><th class="num">Current</th><th class="num">Change</th><th class="num">Impressions</th><th>Top 10</th><th></th></tr></thead>
          <tbody>${kws.map((k, i) => {
            const ch = k.baseline_position !== null && k.current !== null ? k.baseline_position - k.current : null;
            return `<tr><td>${esc(k.keyword)}${k.liveNote ? `<div class="muted small">${esc(k.liveNote)}</div>` : ""}</td>
              <td><select data-i="${i}" data-f="priority" class="inline-input">${["High", "Medium", "Low", "Maintain"].map((p) => `<option ${p === k.priority ? "selected" : ""}>${p}</option>`).join("")}</select></td>
              <td class="num">${fmt(k.baseline_position, 1)}</td>
              <td class="num"><input class="inline-input" type="number" step="0.1" data-i="${i}" data-f="manual_position" value="${k.manual_position ?? ""}" placeholder="${fmt(k.current, 1)}" aria-label="Current position for ${esc(k.keyword)}"></td>
              <td class="num">${ch === null ? "—" : (ch > 0 ? "▲ " : ch < 0 ? "▼ " : "") + fmt(Math.abs(ch), 1)}</td>
              <td class="num">${fmt(k.impressions)}</td>
              <td>${k.current === null ? `<span class="status none">—</span>` : k.top10 ? `<span class="status good">✓ Top 10</span>` : `<span class="status warn">Not yet</span>`}</td>
              <td><button class="btn ghost small" data-del="${i}" aria-label="Remove ${esc(k.keyword)}">✕</button></td></tr>`;
          }).join("")}</tbody>
        </table></div>
        <form id="add-kw" class="form-actions" style="margin-top:10px">
          <input name="keyword" placeholder="Add a keyword" required style="max-width:280px">
          <input name="baseline_position" type="number" step="0.1" placeholder="Position now" style="max-width:140px">
          <select name="priority" style="max-width:130px"><option>High</option><option>Medium</option><option>Low</option><option>Maintain</option></select>
          <button class="btn" type="submit">Add</button>
        </form>
      </section>

      <section class="card">
        <h2>Baseline</h2>
        ${b.verified ? (b.note && b.auto ? `<p class="status good">✓ ${esc(b.note)}</p>` : "") : `<p class="status warn">⚠ ${esc(b.note || C.baselineWarning)}</p>`}
        <form id="baseline" class="form-grid" style="margin-top:10px">
          <label>Baseline date<input type="date" name="date" value="${esc(b.date)}"></label>
          <label>Clicks (28 days)<input type="number" name="clicks28" value="${b.clicks28 ?? ""}"></label>
          <label>Impressions (28 days)<input type="number" name="impressions28" value="${b.impressions28 ?? ""}"></label>
          <label>CTR %<input type="number" step="0.01" name="ctr" value="${b.ctr ?? ""}"></label>
          <label>Avg position<input type="number" step="0.1" name="position" value="${b.position ?? ""}"></label>
          <label style="align-self:end;display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" name="verified" ${b.verified ? "checked" : ""} style="width:auto"> Verified in Search Console</label>
          <div class="form-actions" style="grid-column:1/-1"><button class="btn primary" type="submit">Save baseline</button>
            <span class="muted small">Targets are calculated from this: clicks +20%, impressions +30%.</span></div>
        </form>
      </section>

      <section class="card">
        <div class="section-title"><h2>History</h2>
          <div class="form-actions"><button class="btn small" id="export">Download CSV</button>
          ${Store.mode === "supabase" && localStorage.getItem(LOCAL_KEY) ? `<button class="btn small primary" id="migrate">Copy browser data to the database</button>` : ""}</div></div>
        ${ser.length ? `<div class="table-wrap"><table>
          <thead><tr><th>Date</th><th class="num">Clicks 28d</th><th class="num">Impr. 28d</th><th class="num">CTR</th><th class="num">Position</th><th class="num">Apps</th><th class="num">Leads</th><th>Source</th><th></th></tr></thead>
          <tbody>${ser.slice().reverse().slice(0, 60).map((r) => `<tr><td>${esc(r.date)}</td><td class="num">${fmt(r.clicks28)}</td><td class="num">${fmt(r.impressions28)}</td>
            <td class="num">${r.ctr ? fmt(r.ctr, 2) + "%" : "—"}</td><td class="num">${fmt(r.position, 1)}</td><td class="num">${fmt(r.applications)}</td>
            <td class="num">${fmt(r.employer_leads)}</td><td class="small muted">${esc(r.source || "")}${r.notes ? " · " + esc(r.notes) : ""}</td>
            <td>${s.checkins.some((c) => c.date === r.date) ? `<button class="btn ghost small" data-del-checkin="${esc(r.date)}" aria-label="Delete check-in ${esc(r.date)}">✕</button>` : ""}</td></tr>`).join("")}</tbody>
        </table></div>` : `<div class="empty">No KPI data yet. Record your first check-in above${Store.mode === "supabase" ? ", or wait for the daily Search Console import" : ""}.</div>`}
      </section>`;

    lineChart($("#chart-clicks"), ser.filter((r) => r.clicks28 !== undefined && r.clicks28 !== null).map((r) => ({ date: r.date, v: r.clicks28 })), tClicks, "Target +20%");
    lineChart($("#chart-impr"), ser.filter((r) => r.impressions28 !== undefined && r.impressions28 !== null).map((r) => ({ date: r.date, v: r.impressions28 })), tImpr, "Target +30%");

    $("#checkin").onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const row = { date: f.date, notes: f.notes.trim() };
      for (const k of ["clicks28", "impressions28", "ctr", "position", "organic_users", "applications", "employer_leads"]) row[k] = num(f[k]);
      if (row.ctr === null && row.clicks28 && row.impressions28) row.ctr = +((row.clicks28 / row.impressions28) * 100).toFixed(2);
      s.checkins = [...s.checkins.filter((c) => c.date !== row.date), row].sort((a, b) => a.date.localeCompare(b.date));
      await save("Check-in saved"); renderKPI();
    };
    $("#baseline").onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      Object.assign(s.baseline, { date: f.get("date"), clicks28: num(f.get("clicks28")), impressions28: num(f.get("impressions28")),
        ctr: num(f.get("ctr")), position: num(f.get("position")), verified: f.get("verified") === "on", auto: false });
      await save("Baseline saved"); renderKPI();
    };
    $("#add-kw").onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target), keyword = String(f.get("keyword")).trim().toLowerCase();
      if (!keyword || s.keywords.some((k) => k.keyword === keyword)) return toast("That keyword is already tracked", true);
      s.keywords.push({ keyword, priority: f.get("priority"), baseline_position: num(f.get("baseline_position")) });
      await save("Keyword added"); await Store.loadAuto(); renderKPI();
    };
    $$("[data-f]").forEach((el) => (el.onchange = async () => {
      const k = s.keywords[+el.dataset.i];
      k[el.dataset.f] = el.dataset.f === "priority" ? el.value : num(el.value);
      await save("Saved"); renderKPI();
    }));
    $$("[data-del]").forEach((el) => (el.onclick = async () => {
      const k = s.keywords[+el.dataset.del];
      if (!confirm(`Stop tracking “${k.keyword}”?`)) return;
      s.keywords.splice(+el.dataset.del, 1); await save("Keyword removed"); renderKPI();
    }));
    $$("[data-del-checkin]").forEach((el) => (el.onclick = async () => {
      if (!confirm(`Delete the check-in of ${el.dataset.delCheckin}?`)) return;
      s.checkins = s.checkins.filter((c) => c.date !== el.dataset.delCheckin); await save("Check-in deleted"); renderKPI();
    }));
    $("#export").onclick = () => {
      const cols = ["date", "clicks28", "impressions28", "ctr", "position", "organic_users", "applications", "employer_leads", "source", "notes"];
      const csv = [cols.join(","), ...ser.map((r) => cols.map((c) => `"${String(r[c] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: `course-kpi-${today()}.csv` });
      a.click(); URL.revokeObjectURL(a.href);
    };
    const mig = $("#migrate");
    if (mig) mig.onclick = async () => {
      let local; try { local = JSON.parse(localStorage.getItem(LOCAL_KEY)); } catch { local = null; }
      if (!local) return;
      s.completed = [...new Set([...(s.completed || []), ...(local.completed || [])])].sort((a, b) => a - b);
      s.day_notes = { ...(local.day_notes || {}), ...s.day_notes };
      s.lesson_steps = { ...(local.lesson_steps || {}), ...s.lesson_steps };
      s.lesson_notes = { ...(local.lesson_notes || {}), ...s.lesson_notes };
      const byDate = new Map([...(local.checkins || []), ...s.checkins].map((c) => [c.date, c]));
      s.checkins = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
      for (const k of local.keywords || []) if (!s.keywords.some((x) => x.keyword === k.keyword)) s.keywords.push(k);
      await save("Browser data copied to the database");
      localStorage.removeItem(LOCAL_KEY); renderKPI();
    };
  }

  // ── Course notes ─────────────────────────────────────────────────────────
  let selectedNoteDay = 1;
  function notesReportHtml() {
    const notes = Store.settings.lesson_notes || {};
    return C.lessons.map((lesson) => {
      const html = notes[lesson.day];
      return `<section>${html ? sanitiseNoteHtml(html) : `<h2>Day ${lesson.day} · ${esc(lesson.title)}</h2><p><em>No note written yet.</em></p>`}</section>`;
    }).join("");
  }
  function renderNotes(day) {
    const notes = Store.settings.lesson_notes || (Store.settings.lesson_notes = {});
    selectedNoteDay = Math.min(30, Math.max(1, +day || selectedNoteDay || currentDay()));
    const lesson = lessonOf(selectedNoteDay), p = phaseOf(selectedNoteDay);
    const written = C.lessons.filter((l) => noteText(notes[l.day]).length > 80).length;
    const currentHtml = notes[selectedNoteDay] || noteTemplate(lesson, Store.settings.day_notes[selectedNoteDay] || "");
    $("#view").innerHTML = `
      <section class="card hero notes-hero"><div class="kicker">Course knowledge journal</div><h1>Course Notes & Report</h1><p>Write a structured note for every lesson, then copy, download or print all 30 notes as one report.</p></section>
      <section class="card notes-summary"><div><span class="value">${written}/30</span><span class="muted">report-ready notes</span></div><div class="progress" aria-label="Notes completed ${Math.round(written / 30 * 100)}%"><span style="width:${written / 30 * 100}%"></span></div><div class="form-actions"><button class="btn" id="copy-report">Copy full report</button><button class="btn" id="download-report">Download report</button><button class="btn" id="print-report">Print report</button></div></section>
      <section class="notes-layout">
        <aside class="card notes-index"><label>Find a lesson<input id="notes-search" type="search" placeholder="Search day or topic"></label><div id="notes-list">
          ${C.lessons.map((l) => `<a href="#/notes/${l.day}" data-note-day="${l.day}" class="${l.day === selectedNoteDay ? "active" : ""} ${noteText(notes[l.day]).length > 80 ? "written" : ""}"><span>${noteText(notes[l.day]).length > 80 ? "✓" : l.day}</span><div><strong>Day ${l.day}</strong><small>${esc(l.title)}</small></div></a>`).join("")}
        </div></aside>
        <article class="card note-workspace">
          <div class="section-title"><div><span class="badge info">${esc(p.label)}</span><h2>Day ${lesson.day} · ${esc(lesson.title)}</h2></div><span id="note-save-state" class="status none">Ready to write</span></div>
          <p class="muted small">The template prepares your lesson for the final report. Paste directly from ChatGPT—headings, bold text, lists, tables, links, quotes and code will keep their structure.</p>
          <div class="note-toolbar" role="toolbar" aria-label="Note formatting">
            <button type="button" data-note-cmd="undo" title="Undo">↶ Undo</button><button type="button" data-note-cmd="redo" title="Redo">↷ Redo</button>
            <button type="button" data-note-cmd="bold" title="Bold"><strong>B</strong></button><button type="button" data-note-cmd="italic" title="Italic"><em>I</em></button><button type="button" data-note-cmd="underline" title="Underline"><u>U</u></button>
            <button type="button" data-note-block="h2">Heading</button><button type="button" data-note-block="h3">Subheading</button><button type="button" data-note-block="p">Normal</button>
            <button type="button" data-note-cmd="insertUnorderedList">• List</button><button type="button" data-note-cmd="insertOrderedList">1. List</button>
            <button type="button" id="insert-table">▦ Table</button><button type="button" id="insert-link">🔗 Link</button><button type="button" data-note-block="blockquote">❝ Quote</button><button type="button" data-note-block="pre">&lt;/&gt; Code</button>
            <label title="Text colour"><span>Colour</span><input id="note-colour" type="color" value="#442dfa"></label><button type="button" id="clear-format">Clear formatting</button><button type="button" id="copy-rich-note">Copy note</button>
          </div>
          <div id="note-editor" class="note-editor" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="true">${sanitiseNoteHtml(currentHtml)}</div>
          <div class="note-tip"><strong>Copy and paste from ChatGPT:</strong> use ChatGPT’s normal Copy button, click inside the note, then paste. Tables and formatting are cleaned automatically to match this template.</div>
          <div class="form-actions"><button class="btn primary" id="save-rich-note">Save note</button><button class="btn" id="reset-note">Reset template</button><a class="btn" href="#/course">Back to course</a></div>
        </article>
      </section>
      <section class="card report-preview"><details><summary>Preview all notes in the final report</summary><div class="notes-report">${notesReportHtml()}</div></details></section>`;

    const editor = $("#note-editor"), state = $("#note-save-state");
    const saveNote = async (message = "Note saved") => {
      notes[selectedNoteDay] = sanitiseNoteHtml(editor.innerHTML);
      await save(message);
      state.className = "status good"; state.textContent = "✓ Saved";
    };
    let autosaveTimer;
    editor.oninput = () => {
      state.className = "status warn"; state.textContent = "Saving…";
      clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(() => saveNote(""), 900);
    };
    editor.onpaste = (event) => {
      event.preventDefault();
      const clipboard = event.clipboardData, rich = clipboard.getData("text/html"), plain = clipboard.getData("text/plain");
      const clean = rich ? sanitiseNoteHtml(rich) : plainTextToNoteHtml(plain);
      document.execCommand("insertHTML", false, clean);
      state.className = "status warn"; state.textContent = "Pasted · saving…";
      clearTimeout(autosaveTimer); autosaveTimer = setTimeout(() => saveNote(""), 500);
    };
    $("#save-rich-note").onclick = () => saveNote();
    $$("[data-note-cmd]").forEach((button) => button.onclick = () => { editor.focus(); document.execCommand(button.dataset.noteCmd); });
    $$("[data-note-block]").forEach((button) => button.onclick = () => { editor.focus(); document.execCommand("formatBlock", false, button.dataset.noteBlock); });
    $("#note-colour").oninput = (e) => { editor.focus(); document.execCommand("foreColor", false, e.target.value); };
    $("#clear-format").onclick = () => { editor.focus(); document.execCommand("removeFormat"); };
    $("#insert-table").onclick = () => {
      const rows = Math.min(12, Math.max(1, +(prompt("Number of table rows", "3") || 0))), cols = Math.min(8, Math.max(1, +(prompt("Number of table columns", "3") || 0)));
      if (!rows || !cols) return;
      const head = `<tr>${Array.from({ length: cols }, (_, i) => `<th>Heading ${i + 1}</th>`).join("")}</tr>`;
      const body = Array.from({ length: rows }, () => `<tr>${Array.from({ length: cols }, () => "<td>Write here</td>").join("")}</tr>`).join("");
      editor.focus(); document.execCommand("insertHTML", false, `<table><thead>${head}</thead><tbody>${body}</tbody></table><p><br></p>`);
    };
    $("#insert-link").onclick = () => {
      const url = prompt("Paste the https:// link");
      if (!url || !/^https?:\/\//i.test(url)) return url ? toast("Use a complete http:// or https:// link", true) : undefined;
      editor.focus();
      const selection = getSelection();
      if (selection && !selection.isCollapsed) document.execCommand("createLink", false, url);
      else document.execCommand("insertHTML", false, `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a>`);
    };
    $("#copy-rich-note").onclick = async () => {
      const html = sanitiseNoteHtml(editor.innerHTML), plain = noteText(html);
      try {
        if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plain], { type: "text/plain" }) })]);
        else await navigator.clipboard.writeText(plain);
        toast("Note copied with formatting");
      } catch { toast("Could not copy this note", true); }
    };
    $("#reset-note").onclick = () => {
      if (!confirm("Replace this note with a fresh lesson template?")) return;
      editor.innerHTML = noteTemplate(lesson, Store.settings.day_notes[selectedNoteDay] || "");
      state.className = "status warn"; state.textContent = "Unsaved template";
    };
    $("#notes-search").oninput = (e) => {
      const q = e.target.value.trim().toLowerCase();
      $$('[data-note-day]').forEach((a) => { const l = lessonOf(+a.dataset.noteDay); a.hidden = q && !(`day ${l.day} ${l.title} ${noteText(notes[l.day])}`.toLowerCase().includes(q)); });
    };
    $$('[data-note-day]').forEach((a) => a.onclick = async (e) => {
      e.preventDefault();
      clearTimeout(autosaveTimer);
      await saveNote("");
      location.hash = a.getAttribute("href");
    });
    const reportDocument = () => `<!doctype html><html><head><meta charset="utf-8"><title>Outreach SEO Course Notes</title><style>body{max-width:850px;margin:40px auto;font:16px/1.6 Arial;color:#202124}h1{color:#442dfa}section{padding:18px 0;border-bottom:1px solid #ddd}h2{margin-bottom:8px}ul,ol{padding-left:24px}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{padding:8px;border:1px solid #ccc;text-align:left}th{background:#eeebff}blockquote{margin:12px 0;padding:8px 14px;border-left:4px solid #442dfa;background:#f6f5ff}pre{padding:12px;background:#f3f3f3;white-space:pre-wrap}@media print{body{margin:0}section{break-inside:avoid}}</style></head><body><h1>Outreach Recruitment — SEO & KPI Course Notes</h1><p>Prepared ${new Date().toLocaleDateString("en-GB")}</p>${notesReportHtml()}</body></html>`;
    $("#copy-report").onclick = async () => {
      clearTimeout(autosaveTimer); await saveNote("");
      const html = `<h1>Outreach Recruitment — SEO & KPI Course Notes</h1>${notesReportHtml()}`, plain = C.lessons.map((l) => `DAY ${l.day} — ${l.title}\n${noteText(notes[l.day]) || "No note written yet."}`).join("\n\n");
      try {
        if (window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plain], { type: "text/plain" }) })]);
        else await navigator.clipboard.writeText(plain);
        toast("Full report copied with formatting");
      } catch { toast("Could not copy the report", true); }
    };
    $("#download-report").onclick = async () => { clearTimeout(autosaveTimer); await saveNote(""); const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([reportDocument()], { type: "text/html" })), download: `outreach-course-notes-${today()}.html` }); a.click(); URL.revokeObjectURL(a.href); };
    $("#print-report").onclick = async () => { const w = window.open("", "_blank"); if (!w) return toast("Allow pop-ups to print the report", true); clearTimeout(autosaveTimer); await saveNote(""); w.document.write(reportDocument()); w.document.close(); w.focus(); w.print(); };
  }

  // ── Line chart (single series + dashed target, crosshair tooltip) ─────────
  function lineChart(el, pts, target, targetLabel) {
    if (pts.length < 2) {
      el.innerHTML = `<div class="empty">${pts.length ? "One data point so far — the trend appears after the next check-in." : "No data yet."}</div>`;
      return;
    }
    const W = 640, H = 220, m = { l: 52, r: 16, t: 14, b: 26 };
    const xs = pts.map((p) => new Date(p.date).getTime()), vs = pts.map((p) => p.v);
    let lo = Math.min(...vs, target ?? Infinity), hi = Math.max(...vs, target ?? -Infinity);
    const pad = (hi - lo) * 0.12 || hi * 0.1 || 1; lo = Math.max(0, lo - pad); hi += pad;
    const x = (t) => m.l + ((t - xs[0]) / (xs[xs.length - 1] - xs[0] || 1)) * (W - m.l - m.r);
    const y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);
    const ticks = Array.from({ length: 4 }, (_, i) => lo + ((hi - lo) * i) / 3);
    const short = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    const path = pts.map((p, i) => `${i ? "L" : "M"}${x(xs[i]).toFixed(1)},${y(p.v).toFixed(1)}`).join("");
    const last = pts[pts.length - 1];
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend from ${short(pts[0].date)} to ${short(last.date)}, latest ${fmt(last.v)}">
      <g class="grid">${ticks.map((t) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/>`).join("")}</g>
      <g class="axis">${ticks.map((t) => `<text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join("")}
        <text x="${m.l}" y="${H - 6}">${short(pts[0].date)}</text><text x="${W - m.r}" y="${H - 6}" text-anchor="end">${short(last.date)}</text></g>
      ${target ? `<line class="target" x1="${m.l}" x2="${W - m.r}" y1="${y(target)}" y2="${y(target)}"/><text class="target-label" x="${m.l + 6}" y="${y(target) - 6}" text-anchor="start">${targetLabel} · ${fmt(target)}</text>` : ""}
      <path class="series" d="${path}"/>
      <circle class="dot" cx="${x(xs[xs.length - 1])}" cy="${y(last.v)}" r="4.5"/>
      <line class="crosshair" y1="${m.t}" y2="${H - m.b}" visibility="hidden"/>
      <circle class="dot hover-dot" r="4.5" visibility="hidden"/>
      <rect x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent" class="hit"/>
    </svg><div class="tip" hidden></div>`;
    const svg = $("svg", el), tip = $(".tip", el), ch = $(".crosshair", el), hd = $(".hover-dot", el);
    const show = (evt) => {
      const r = svg.getBoundingClientRect(), px = ((evt.clientX - r.left) / r.width) * W;
      let best = 0; xs.forEach((t, i) => { if (Math.abs(x(t) - px) < Math.abs(x(xs[best]) - px)) best = i; });
      const p = pts[best], cx = x(xs[best]), cy = y(p.v);
      ch.setAttribute("x1", cx); ch.setAttribute("x2", cx); ch.setAttribute("visibility", "visible");
      hd.setAttribute("cx", cx); hd.setAttribute("cy", cy); hd.setAttribute("visibility", "visible");
      tip.hidden = false; tip.innerHTML = `<strong>${fmt(p.v)}</strong> · ${short(p.date)}`;
      const left = (cx / W) * r.width; tip.style.left = Math.min(Math.max(0, left - 50), r.width - 120) + "px"; tip.style.top = (cy / H) * r.height - 44 + "px";
    };
    const hide = () => { tip.hidden = true; ch.setAttribute("visibility", "hidden"); hd.setAttribute("visibility", "hidden"); };
    $(".hit", el).addEventListener("pointermove", show);
    $(".hit", el).addEventListener("pointerleave", hide);
  }

  // ── Shell: routing, toast, theme, auth ────────────────────────────────────
  function toast(msg, isError) {
    const b = $("#banner");
    b.textContent = msg; b.hidden = false;
    b.style.background = isError ? "var(--bad-bg)" : "var(--good-bg)"; b.style.color = isError ? "var(--bad)" : "var(--good)";
    clearTimeout(toast.t); toast.t = setTimeout(() => (b.hidden = true), 3500);
  }
  function route() {
    const h = location.hash;
    if (h && !h.startsWith("#/")) return; // auth tokens in the hash — leave them to Supabase
    const [r, param] = (h.slice(2) || "jobsync").split("?")[0].split("/");
    $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === r && (!a.dataset.topic || a.dataset.topic === param)));
    if (r === "jobsync") window.renderJobSync($("#view"), param);
    else if (r === "featured-jobs") window.renderFeaturedJobs($("#view"));
    else if (r === "jobs-kpis") window.renderJobsKpis($("#view"));
    else if (r === "footer-job-alerts") window.renderSubscribers($("#view"), "footer_signup");
    else if (r === "subscribers") window.renderSubscribers($("#view"));
    else if (r === "marketing") window.renderMarketing($("#view"));
    else if (r === "email-templates") window.renderEmailTemplates($("#view"));
    else if (r === "email-tracking") window.renderEmailTracking($("#view"), param);
    else if (r === "social") window.renderSocial($("#view"));
    else if (r === "timesheet") window.renderTimesheet($("#view"), param);
    else if (r === "ads-budget") window.renderAdsBudget($("#view"));
    else if (r === "helpdesk") window.renderHelpdesk($("#view"), param === "hire" ? "Hire" : "");
    else if (r === "kpi") renderKPI();
    else if (r === "notes") renderNotes(param);
    else renderCourse();
    $("#view").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function show(id) { $$(".screen, #app").forEach((el) => (el.hidden = el.id !== id)); }
  async function startApp() {
    show("app");
    const badge = $("#mode-badge");
    badge.textContent = Store.mode === "supabase" ? "Saved online" : "This browser only";
    badge.className = "badge " + (Store.mode === "supabase" ? "good" : "warn");
    $("#sign-out").hidden = Store.mode !== "supabase";
    try { await Store.load(); }
    catch (e) { $("#view").innerHTML = `<div class="card"><h2>Could not load your data</h2><p>${esc(e.message || e)}</p></div>`; return; }
    if (window.refreshHireInboxCount) window.refreshHireInboxCount();
    if (!location.hash.startsWith("#/")) history.replaceState(null, "", "#/jobsync");
    route();
  }
  function initTheme() {
    let t = null; try { t = localStorage.getItem("admin:theme"); } catch {}
    if (t) document.documentElement.dataset.theme = t;
    $("#theme-toggle").onclick = () => {
      const dark = document.documentElement.dataset.theme
        ? document.documentElement.dataset.theme === "dark"
        : matchMedia("(prefers-color-scheme: dark)").matches;
      const next = dark ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("admin:theme", next); } catch {}
      route();
    };
  }
  async function reachable() {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(CFG.SUPABASE_URL + "/auth/v1/health", { headers: { apikey: CFG.SUPABASE_ANON_KEY }, signal: ctl.signal });
      clearTimeout(t); return r.ok;
    } catch { return false; }
  }
  async function enterIfAdmin() {
    const { data, error } = await Store.sb.from("admin_users").select("email").limit(1);
    if (error || !data?.length) {
      await Store.sb.auth.signOut();
      show("screen-login");
      const m = $("#login-msg"); m.className = "msg error"; m.textContent = "This account does not have admin access.";
      return;
    }
    startApp();
  }

  async function init() {
    initTheme();
    window.addEventListener("hashchange", () => { if (!$("#app").hidden) route(); });
    $("#use-local").onclick = () => { Store.mode = "local"; startApp(); };
    if (!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY || !window.supabase) { Store.mode = "local"; return startApp(); }
    if (!(await reachable())) return show("screen-offline");

    Store.sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
    Store.mode = "supabase";
    Store.sb.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY") show("screen-reset"); });

    $("#login-form").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target, m = $("#login-msg");
      m.className = "msg"; m.textContent = "Signing in…";
      const { error } = await Store.sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
      if (error) { m.className = "msg error"; m.textContent = error.message; return; }
      m.textContent = ""; enterIfAdmin();
    };
    $("#forgot").onclick = async () => {
      const email = $("#login-form").email.value.trim(), m = $("#login-msg");
      if (!email) { m.className = "msg error"; m.textContent = "Type your email first."; return; }
      const { error } = await Store.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      m.className = error ? "msg error" : "msg ok";
      m.textContent = error ? error.message : "Check your inbox for the password link.";
    };
    $("#reset-form").onsubmit = async (e) => {
      e.preventDefault();
      const m = $("#reset-msg");
      const { error } = await Store.sb.auth.updateUser({ password: e.target.password.value });
      if (error) { m.className = "msg error"; m.textContent = error.message; return; }
      history.replaceState(null, "", location.pathname + "#/jobsync");
      enterIfAdmin();
    };
    $("#sign-out").onclick = async () => { await Store.sb.auth.signOut(); show("screen-login"); };

    const { data } = await Store.sb.auth.getSession();
    if (/type=recovery/.test(location.hash)) return show("screen-reset");
    if (data.session) enterIfAdmin(); else show("screen-login");
  }
  init();
})();
