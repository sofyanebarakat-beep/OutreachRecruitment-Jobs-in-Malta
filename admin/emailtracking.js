/* Admin › Marketing › Email Tracking — results of campaigns sent from Email Templates.
 *
 * Reads email_campaigns / email_sends / email_clicks (supabase/migrations/20261201120000_email_campaigns.sql).
 * Sent by tools/email_campaign_sender.py (Mac launch agent). Clicks come from /email/click/,
 * unsubscribes from /email/unsubscribe/. Opens are not tracked: Google Workspace sending has no
 * open pixel server, and Apple Mail pre-loads images anyway, so clicks are the reliable signal.
 */
(() => {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const when = (v) => v ? new Date(v).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
  const pct = (a, b) => b ? `${Math.round((a / b) * 1000) / 10}%` : "—";
  const AUD = { eligible: "✓ Eligible for EU-only vacancies", not_eligible: "! Not eligible for EU-only vacancies", test: "Test", leads: "⚡ Leads from Google Sheet (automatic)" };
  const STATUS = { queued: "Queued", sending: "Sending", paused: "Paused", sent: "Sent", cancelled: "Cancelled" };
  const subj = (v) => String(v || "").replace(/\{\{FIRST_NAME\}\}/g, "{first name}");
  const shortUrl = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + x.pathname).replace(/\/$/, ""); } catch { return u; } };
  let timer = null;
  const PLAT = { fb: "Facebook", ig: "Instagram", msg: "Messenger", wa: "WhatsApp" };
  // New columns (opens / apply / applied / meta) exist only after the tracking migration:
  // ask for them, and fall back to the basic columns if the database does not have them yet.
  async function sel(q, extended, basic) {
    const r = await q(extended);
    if (r.error && /column|does not exist/i.test(r.error.message)) { const b = await q(basic); b.basic = true; return b; }
    return r;
  }

  // A dropped connection (Wi-Fi change, Mac waking up) gives "TypeError: Failed to fetch": try again
  // after 1, 2 and 4 seconds before giving up. Reads only.
  const OFFLINE = /failed to fetch|load failed|networkerror|network request failed/i;
  async function net(build) {
    for (let i = 0; ; i++) {
      let r;
      try { r = await build(); } catch (e) { r = { data: null, error: { message: String(e?.message || e) } }; }
      if (!r.error || !OFFLINE.test(r.error.message) || i === 3) return r;
      await new Promise((ok) => setTimeout(ok, 1000 * 2 ** i));
    }
  }
  const OFFLINE_TEXT = "No connection to the database right now. Trying again automatically…";

  // Supabase returns at most 1,000 rows per request whatever .limit() says: read page by page.
  // `build` makes the query again for each page; the id tie-break keeps the pages from overlapping.
  async function pages(build) {
    const data = [];
    for (;;) {
      const r = await net(() => build().order("id").range(data.length, data.length + 999));
      if (r.error) return r;
      data.push(...(r.data || []));
      if ((r.data || []).length < 1000) return { data, error: null };
    }
  }

  window.renderEmailTracking = async function (view, campaignId) {
    clearInterval(timer);
    const store = window.AdminStore;
    view.innerHTML = `<section class="card hero"><div class="kicker">Marketing · Email</div><h1>Email tracking</h1><p>Who received each email, who opened it, who clicked, who pressed Apply and who applied — and who unsubscribed. Updates every 30 seconds while sending.</p></section><section class="card" id="trk"><p class="muted" role="status">Loading…</p></section>${campaignId ? "" : `<section class="card" id="trk-bounce" style="margin-top:12px"></section><section class="card" id="trk-unsub" style="margin-top:12px"></section>`}`;
    const host = () => view.querySelector("#trk");
    if (!store || store.mode !== "supabase" || !store.sb) { host().innerHTML = `<p class="msg error">Sign in to the online database to see email tracking.</p>`; return; }

    // "Remove" only hides a finished campaign from this page (ids kept in seo_settings). Its rows stay in
    // the database: they are what stops bounced / unsubscribed people and earlier leads being emailed again.
    const HIDE_KEY = "email-tracking:removed";
    let showRemoved = false;
    async function removedIds() {
      const { data, error } = await net(() => store.sb.from("seo_settings").select("value").eq("key", HIDE_KEY).maybeSingle());
      if (error) throw new Error(error.message);
      return data?.value?.ids || [];
    }
    async function setRemoved(id, on) {
      const ids = new Set(await removedIds()); on ? ids.add(id) : ids.delete(id);
      const { error } = await store.sb.from("seo_settings").upsert({ key: HIDE_KEY, value: { ids: [...ids] }, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
    }
    const finished = (c) => c.status === "sent" || c.status === "cancelled";

    async function load() {
      const [c, s, gone] = await Promise.all([
        net(() => store.sb.from("email_campaigns").select("id,template,subject,audience,test_email,status,gap_seconds,daily_cap,total,created_by,created_at,started_at,finished_at").order("created_at", { ascending: false }).limit(100)),
        sel((c) => pages(() => store.sb.from("email_sends").select(c)), "campaign_id,status,clicks,unsubscribed_at,sent_at,opens,apply_clicks,applied_at", "campaign_id,status,clicks,unsubscribed_at,sent_at"),
        removedIds().catch((e) => { if (OFFLINE.test(e.message)) throw e; return []; }),
      ]);
      if (c.error || s.error) throw new Error((c.error || s.error).message);
      return { every: c.data || [], sends: s.data || [], gone: new Set(gone) };
    }
    function stats(sends) {
      const sent = sends.filter((x) => x.status === "sent");
      return { total: sends.length, sent: sent.length, pending: sends.filter((x) => x.status === "pending").length,
        failed: sends.filter((x) => x.status === "failed").length, skipped: sends.filter((x) => x.status === "skipped").length,
        clicked: sent.filter((x) => x.clicks > 0).length, clicks: sent.reduce((a, x) => a + x.clicks, 0),
        unsub: sends.filter((x) => x.unsubscribed_at).length,
        opened: sent.filter((x) => x.opens > 0).length, apply: sent.filter((x) => x.apply_clicks > 0).length, applied: sent.filter((x) => x.applied_at).length,
        last: sent.map((x) => x.sent_at).sort().pop() };
    }
    const bar = (st) => `<div class="trk-bar" title="${st.sent} of ${st.total} sent"><span style="width:${st.total ? (st.sent / st.total) * 100 : 0}%"></span></div>`;

    // Still offline after the retries: keep what is on screen, say so, and try again in 10 seconds.
    let drawn = false;
    function offline(hash, again) {
      clearInterval(timer);
      if (!drawn) host().innerHTML = `<p class="msg error" role="status">${OFFLINE_TEXT}</p>`;
      else if (!host().querySelector("#trk-offline")) host().insertAdjacentHTML("afterbegin", `<p class="msg error" id="trk-offline" role="status">${OFFLINE_TEXT} The numbers below are from the last update.</p>`);
      timer = setInterval(() => { clearInterval(timer); if (location.hash === hash) again(); }, 10000);
    }

    async function list() {
      let data;
      try { data = await load(); } catch (e) { if (!host()) return; if (OFFLINE.test(e.message)) return offline("#/email-tracking", () => { list(); bounceList().then(unsubList); }); host().innerHTML = /email_campaigns/.test(e.message) ? `<h2>One-time setup</h2><p>Run <code>supabase/migrations/20261201120000_email_campaigns.sql</code> in Supabase → SQL Editor, then reload.</p>` : `<p class="msg error">${esc(e.message)}</p>`; return; }
      if (!host()) return; // left the page while loading
      const { every, sends, gone } = data;
      const isGone = (c) => gone.has(c.id) && finished(c); // a campaign that is sending is always shown
      const camps = every.filter((c) => !isGone(c)), removed = every.filter(isGone);
      const shown = showRemoved ? [...camps, ...removed] : camps;
      const by = new Map(every.map((c) => [c.id, []])); sends.forEach((x) => by.get(x.campaign_id)?.push(x));
      const real = camps.filter((c) => c.audience !== "test"), all = stats(sends.filter((x) => real.some((c) => c.id === x.campaign_id)));
      const active = camps.some((c) => c.status === "sending" || c.status === "queued");
      const lastAny = sends.filter((x) => x.sent_at).map((x) => x.sent_at).sort().pop();
      const stale = active && (!lastAny || Date.now() - new Date(lastAny) > 5 * 60 * 1000) && camps.some((c) => c.status === "sending" && by.get(c.id).some((x) => x.status === "pending"));
      host().outerHTML = `<section id="trk">
        <section class="subscriber-stats"><div class="card"><span>Campaigns</span><strong>${real.length}</strong></div><div class="card"><span>Emails sent</span><strong>${all.sent}</strong></div><div class="card"><span>Opened</span><strong>${all.opened}</strong><small class="muted">${pct(all.opened, all.sent)} open rate</small></div><div class="card"><span>Clicked</span><strong>${all.clicked}</strong><small class="muted">${pct(all.clicked, all.sent)} click rate</small></div><div class="card"><span>Clicked Apply</span><strong>${all.apply}</strong></div><div class="card"><span>Applied</span><strong>${all.applied}</strong><small class="muted">${pct(all.applied, all.sent)}</small></div><div class="card"><span>Unsubscribed</span><strong>${all.unsub}</strong><small class="muted">${pct(all.unsub, all.sent)}</small></div><div class="card"><span>Failed</span><strong>${all.failed}</strong></div></section>
        ${stale ? `<p class="msg error" style="margin:12px 0">Emails are waiting but nothing was sent in the last 5 minutes. Is the Outreach Mac on and awake? (launch agent <code>net.outreachrecruitment.email-sender</code>)</p>` : ""}
        <section class="card" style="margin-top:12px">${shown.length ? `<div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Audience</th><th>Status</th><th>Progress</th><th>Opened</th><th>Clicked</th><th>Applied</th><th>Unsub.</th><th>Failed</th><th></th></tr></thead><tbody>${shown.map((c) => { const st = stats(by.get(c.id)); return `<tr${isGone(c) ? ' style="opacity:.55"' : ""}>
          <td><a href="#/email-tracking/${c.id}"><strong>${esc(subj(c.subject))}</strong></a><br><span class="muted small">${when(c.created_at)} · ${esc(c.created_by || "")}</span></td>
          <td class="small">${esc(c.audience === "test" ? `Test → ${c.test_email}` : AUD[c.audience])}</td>
          <td><span class="trk-status ${c.status}">${STATUS[c.status]}</span></td>
          <td style="min-width:140px">${bar(st)}<span class="small muted">${st.sent}/${st.total || c.total} sent${st.pending && c.status === "sending" && c.audience !== "leads" ? ` · ~${Math.ceil(st.pending / (c.daily_cap || 50))} day(s) left` : ""}</span></td>
          <td>${st.opened} <span class="muted small">${pct(st.opened, st.sent)}</span></td>
          <td><strong>${st.clicked}</strong> <span class="muted small">${pct(st.clicked, st.sent)}</span></td>
          <td><strong>${st.applied}</strong>${st.apply ? ` <span class="muted small">${st.apply} clicked Apply</span>` : ""}</td>
          <td>${st.unsub}</td><td>${st.failed}</td>
          <td class="trk-actions">${actions(c)}${!finished(c) ? "" : isGone(c) ? `<button class="btn small" data-act="restore" data-id="${c.id}">Restore</button>` : `<button class="btn small" data-act="remove" data-id="${c.id}">Remove</button>`}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">No campaigns yet. Create one in <a href="#/email-templates">Email Templates</a>.</div>`}
          ${removed.length ? `<p style="margin:10px 0 0"><button class="btn link" data-act="toggle-removed">${showRemoved ? "Hide" : "Show"} removed campaigns (${removed.length})</button></p>` : ""}
          <p class="muted small" style="margin-top:10px"><b>Remove</b> takes a sent or cancelled campaign off this page and out of the totals above; to remove one that is still sending, cancel it first. <b>Opened</b> is approximate: some apps block images (not counted) and Apple Mail pre-loads every email (counted as opened). <b>Clicked</b> = clicked a link. <b>Clicked Apply</b> = came from the email and pressed Apply on a job page. <b>Applied</b> = submitted the application form on our job page after coming from the email.</p></section></section>`;
      drawn = true; clearInterval(timer);
      if (active) timer = setInterval(() => { if (location.hash === "#/email-tracking") list(); else clearInterval(timer); }, 30000);
    }
    const actions = (c) => c.status === "sending" || c.status === "queued" ? `<button class="btn small" data-act="paused" data-id="${c.id}">Pause</button> <button class="btn small" data-act="cancelled" data-id="${c.id}">Cancel</button>`
      : c.status === "paused" ? `<button class="btn small" data-act="${c.started_at ? "sending" : "queued"}" data-id="${c.id}">Resume</button> <button class="btn small" data-act="cancelled" data-id="${c.id}">Cancel</button>` : "";

    async function detail(id) {
      const [c, s, k] = await Promise.all([
        net(() => store.sb.from("email_campaigns").select("*").eq("id", id).maybeSingle()),
        sel((c) => pages(() => store.sb.from("email_sends").select(c).eq("campaign_id", id).order("sent_at", { ascending: false, nullsFirst: false })),
          "email,full_name,status,error,sent_at,clicks,first_click_at,last_click_at,unsubscribed_at,opens,first_open_at,last_open_at,apply_clicks,first_apply_at,applied_at,applied_jobs,meta,created_at",
          "email,full_name,status,error,sent_at,clicks,first_click_at,last_click_at,unsubscribed_at"),
        sel((c) => pages(() => store.sb.from("email_clicks").select(c).eq("campaign_id", id)), "url,clicked_at,kind", "url,clicked_at"),
      ]);
      if (!host()) return;
      const lost = [c, s, k].find((r) => r.error && OFFLINE.test(r.error.message));
      if (lost) return offline(`#/email-tracking/${id}`, () => detail(id));
      if (c.error || !c.data) { host().innerHTML = `<p class="msg error">${esc(c.error?.message || "Campaign not found.")}</p><a href="#/email-tracking">← All campaigns</a>`; return; }
      const camp = c.data, rows = s.data || [], st = stats(rows.map((r) => ({ ...r, campaign_id: id })));
      const setupNote = s.basic ? `<p class="msg" style="margin:12px 0">Opened / Clicked Apply / Applied appear after running <code>supabase/migrations/20261204150000_email_tracking_opens_applies.sql</code> in Supabase → SQL Editor.</p>` : "";
      const links = Object.entries((k.data || []).filter((x) => !x.kind || x.kind === "click").reduce((a, x) => ((a[x.url] = (a[x.url] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);
      const isLeads = camp.audience === "leads" || /^sheet-leads/.test(camp.template);
      const source = (r) => { const m = r.meta || {}; return [m.form_name, PLAT[(m.platform || "").toLowerCase()] || m.platform].filter(Boolean).join(" · "); };
      host().outerHTML = `<section id="trk">
        <p><a href="#/email-tracking">← All campaigns</a></p>${setupNote}
        <section class="card"><div class="section-title"><h2 style="margin:0">${esc(subj(camp.subject))}</h2><span><span class="trk-status ${camp.status}">${STATUS[camp.status]}</span> ${actions(camp)}</span></div>
          <p class="muted small">${esc(camp.audience === "test" ? `Test → ${camp.test_email}` : AUD[camp.audience])} · created ${when(camp.created_at)} · started ${when(camp.started_at)} · finished ${when(camp.finished_at)} · ${camp.audience === "test" ? "sent right away" : camp.audience === "leads" ? `each new lead from the Google Sheet, one at a time about ${Math.round((camp.gap_seconds || 600) / 60)} min apart, 08:00–20:00 Malta` : `${camp.daily_cap} per day, random times 08:00–20:00 Malta`}</p>${bar(st)}</section>
        <section class="subscriber-stats" style="margin-top:12px"><div class="card"><span>Sent</span><strong>${st.sent}</strong><small class="muted">of ${st.total}</small></div><div class="card"><span>Waiting</span><strong>${st.pending}</strong></div><div class="card"><span>Opened</span><strong>${st.opened}</strong><small class="muted">${pct(st.opened, st.sent)}</small></div><div class="card"><span>Clicked</span><strong>${st.clicked}</strong><small class="muted">${pct(st.clicked, st.sent)} · ${st.clicks} clicks</small></div><div class="card"><span>Clicked Apply</span><strong>${st.apply}</strong></div><div class="card"><span>Applied</span><strong>${st.applied}</strong><small class="muted">${pct(st.applied, st.sent)}</small></div><div class="card"><span>Unsubscribed</span><strong>${st.unsub}</strong></div><div class="card"><span>Failed / skipped</span><strong>${st.failed + st.skipped}</strong></div></section>
        <section class="card" style="margin-top:12px"><h3 style="margin-top:0">Most clicked links</h3>${links.length ? `<table><tbody>${links.map(([u, n]) => `<tr><td><a href="${esc(u)}" target="_blank" rel="noopener">${esc(shortUrl(u))}</a></td><td style="text-align:right"><strong>${n}</strong></td></tr>`).join("")}</tbody></table>` : `<div class="empty">No clicks yet.</div>`}</section>
        <section class="card" style="margin-top:12px"><div class="subscriber-toolbar"><label>Search<input id="trk-q" type="search" placeholder="Name or email"></label><label>Show<select id="trk-f"><option value="all">Everyone</option><option value="opened">Opened</option><option value="not_opened">Sent, not opened</option><option value="clicked">Clicked</option><option value="apply">Clicked Apply</option><option value="applied">Applied</option><option value="not_clicked">Sent, not clicked</option><option value="unsub">Unsubscribed</option><option value="pending">Waiting</option><option value="failed">Failed / skipped</option></select></label><button class="btn" id="trk-csv" type="button">Export CSV</button></div><p id="trk-n" class="muted small"></p><div id="trk-t"></div></section></section>`;
      const q = view.querySelector("#trk-q"), f = view.querySelector("#trk-f"), t = view.querySelector("#trk-t");
      const pick = () => rows.filter((r) => {
        const ok = { all: true, opened: r.opens > 0, not_opened: r.status === "sent" && !r.opens, apply: r.apply_clicks > 0, applied: !!r.applied_at, clicked: r.clicks > 0, not_clicked: r.status === "sent" && !r.clicks, unsub: !!r.unsubscribed_at, pending: r.status === "pending", failed: r.status === "failed" || r.status === "skipped" }[f.value];
        const s2 = q.value.trim().toLowerCase(); return ok && (!s2 || `${r.full_name} ${r.email}`.toLowerCase().includes(s2));
      });
      const draw = () => { const items = pick(); view.querySelector("#trk-n").textContent = `${items.length} people`;
        t.innerHTML = items.length ? `<div class="table-wrap"><table><thead><tr><th>Person</th>${isLeads ? "<th>Lead from</th>" : ""}<th>Status</th><th>Sent</th><th>Opened</th><th>Clicks</th><th>Apply</th><th>Applied</th><th>Unsubscribed</th></tr></thead><tbody>${items.map((r) => `<tr><td><strong>${esc(r.full_name)}</strong><br><span class="small muted">${esc(r.email)}</span></td>${isLeads ? `<td class="small">${esc(source(r) || "—")}${r.meta?.created_time ? `<br><span class="muted">${when(r.meta.created_time)}</span>` : ""}</td>` : ""}<td><span class="trk-status ${r.status}">${esc(r.status)}</span>${r.error ? `<br><span class="small muted">${esc(r.error)}</span>` : ""}</td><td class="small">${when(r.sent_at)}</td><td class="small">${r.opens ? `✓ ${when(r.first_open_at)}${r.opens > 1 ? ` <span class="muted">(${r.opens}×)</span>` : ""}` : "—"}</td><td>${r.clicks ? `<strong>${r.clicks}</strong> <span class="small muted">${when(r.last_click_at)}</span>` : "—"}</td><td class="small">${r.apply_clicks ? `✓ ${when(r.first_apply_at)}` : "—"}</td><td class="small">${r.applied_at ? `<strong style="color:#0a7a3d">✓ Applied</strong> ${when(r.applied_at)}${(r.applied_jobs || []).length ? `<br>${esc(r.applied_jobs.join(", "))}` : ""}` : "—"}</td><td class="small">${r.unsubscribed_at ? when(r.unsubscribed_at) : "—"}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Nobody matches.</div>`; };
      q.addEventListener("input", draw); f.addEventListener("change", draw);
      view.querySelector("#trk-csv").addEventListener("click", () => {
        const cell = (v) => { const x = String(v ?? ""); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
        const csv = ["full_name,email,lead_from,status,sent_at,opens,first_open_at,clicks,last_click_at,clicked_apply_at,applied_at,applied_jobs,unsubscribed_at", ...pick().map((r) => [r.full_name, r.email, source(r), r.status, r.sent_at, r.opens, r.first_open_at, r.clicks, r.last_click_at, r.first_apply_at, r.applied_at, (r.applied_jobs || []).join("; "), r.unsubscribed_at].map(cell).join(","))].join("\n");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `email-tracking-${id.slice(0, 8)}.csv`; a.click(); URL.revokeObjectURL(a.href);
      });
      draw();
      drawn = true; clearInterval(timer);
      if (camp.status === "sending" || camp.status === "queued") timer = setInterval(() => { if (location.hash === `#/email-tracking/${id}`) detail(id); else clearInterval(timer); }, 30000);
    }

    view.onclick = async (e) => {
      const b = e.target.closest("#trk [data-act]"); if (!b) return;
      const act = b.dataset.act;
      if (act === "toggle-removed") { showRemoved = !showRemoved; return list(); }
      if (act === "remove" || act === "restore") {
        if (act === "remove" && !confirm("Remove this campaign from the list? You can bring it back with “Show removed campaigns”.")) return;
        b.disabled = true;
        try { await setRemoved(b.dataset.id, act === "remove"); } catch (err) { alert(err.message); b.disabled = false; return; }
        clearInterval(timer); return list();
      }
      if (b.dataset.act === "cancelled" && !confirm("Cancel this campaign? Emails not sent yet will not be sent.")) return;
      b.disabled = true;
      const { error } = await store.sb.from("email_campaigns").update({ status: b.dataset.act }).eq("id", b.dataset.id);
      if (error) { alert(error.message); b.disabled = false; return; }
      window.renderEmailTracking(view, campaignId);
    };

    // Failed & bounced emails: "Delivery incomplete", "Address not found", refused by the server…
    // tools/email_campaign_sender.py reads the bounce notices in the inbox every 5 minutes and marks
    // the send "failed". An address with a failed send is never emailed again and is taken off the
    // subscriber list; its waiting emails are skipped.
    const bounceKind = (err) => { const m = String(err || "").replace(/^Bounced:\s*/, ""); return m.split(" — ")[0] || "Failed"; };
    let bounced = new Set();
    async function bounceList() {
      const box = view.querySelector("#trk-bounce"); if (!box) return;
      const [s, c] = await Promise.all([
        pages(() => store.sb.from("email_sends").select("email,full_name,error,sent_at,created_at,campaign_id").eq("status", "failed").order("sent_at", { ascending: false, nullsFirst: false })),
        net(() => store.sb.from("email_campaigns").select("id,subject,audience").limit(1000)),
      ]);
      if (s.error) { box.innerHTML = `<p class="msg error">${esc(OFFLINE.test(s.error.message) ? OFFLINE_TEXT : s.error.message)}</p>`; return; }
      const camps = new Map((c.data || []).map((x) => [x.id, x]));
      const people = new Map();
      (s.data || []).forEach((r) => { const k = r.email.toLowerCase(); if (camps.get(r.campaign_id)?.audience === "test") return; const p = people.get(k) || { ...r, n: 0 }; p.n += 1; people.set(k, p); });
      bounced = new Set(people.keys());
      const rows = [...people.values()];
      const counts = rows.reduce((a, r) => ((a[bounceKind(r.error)] = (a[bounceKind(r.error)] || 0) + 1), a), {});
      box.innerHTML = `<h2 style="margin-top:0">Failed &amp; bounced emails <span class="muted small">(${rows.length})</span></h2>
        <p class="muted small">Emails that came back with an error — <b>Delivery incomplete</b> (inbox full), <b>Address not found</b>, a mistyped domain (gmail.con), or refused by the server. These addresses are <b>removed from the mailing list and never emailed again</b>; any email still waiting for them is skipped. The inbox is checked for new error notices every 5 minutes.</p>
        ${rows.length ? `<p class="small">${Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="trk-status failed">${esc(k)}: ${n}</span>`).join(" ")}</p>
        <div class="subscriber-toolbar"><label>Search<input id="trk-bq" type="search" placeholder="Name, email or error"></label><button class="btn" id="trk-bcsv" type="button">Export CSV</button></div>
        <div id="trk-bt"></div>` : `<div class="empty">No failed or bounced emails.</div>`}`;
      if (!rows.length) return;
      const q = box.querySelector("#trk-bq"), t = box.querySelector("#trk-bt");
      const pick = () => { const s2 = q.value.trim().toLowerCase(); return rows.filter((r) => !s2 || `${r.full_name} ${r.email} ${r.error}`.toLowerCase().includes(s2)); };
      const draw = () => { t.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Person</th><th>Error</th><th>Campaign</th><th>When</th></tr></thead><tbody>${pick().map((r) => `<tr><td><strong>${esc(r.full_name)}</strong><br><span class="small muted">${esc(r.email)}</span></td><td class="small"><strong>${esc(bounceKind(r.error))}</strong><br><span class="muted">${esc(String(r.error || "").replace(/^Bounced:\s*/, "").split(" — ").slice(1).join(" — ").slice(0, 160))}</span></td><td class="small"><a href="#/email-tracking/${r.campaign_id}">${esc(subj(camps.get(r.campaign_id)?.subject || "—"))}</a></td><td class="small">${when(r.sent_at || r.created_at)}</td></tr>`).join("")}</tbody></table></div>`; };
      q.addEventListener("input", draw);
      box.querySelector("#trk-bcsv").addEventListener("click", () => {
        const cell = (v) => { const x = String(v ?? ""); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
        const csv = ["full_name,email,error,campaign,when", ...pick().map((r) => [r.full_name, r.email, r.error, subj(camps.get(r.campaign_id)?.subject), r.sent_at || r.created_at].map(cell).join(","))].join("\n");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "email-bounces.csv"; a.click(); URL.revokeObjectURL(a.href);
      });
      draw();
    }

    // Unsubscribe list: everyone here gets no campaign emails (checked again before every send).
    async function unsubList() {
      const box = view.querySelector("#trk-unsub"); if (!box) return;
      const { data: all, error } = await pages(() => store.sb.from("job_alert_subscribers").select("full_name,email,updated_at").eq("status", "unsubscribed").order("updated_at", { ascending: false }));
      if (error) { box.innerHTML = `<p class="msg error">${esc(OFFLINE.test(error.message) ? OFFLINE_TEXT : error.message)}</p>`; return; }
      const data = all.filter((r) => !bounced.has(String(r.email).toLowerCase()));
      box.innerHTML = `<h2 style="margin-top:0">Unsubscribe list <span class="muted small">(${data.length})</span></h2>
        <p class="muted small">People on this list never receive Email Marketing campaigns. Someone who asks by email or phone to stop receiving emails: add their address here. People are added automatically when they click the unsubscribe link in the email, press Gmail's Unsubscribe button, or reply asking to stop (inbox checked every 5 minutes).</p>
        <form id="trk-unsub-form" class="subscriber-toolbar"><label>Email address<input id="trk-unsub-email" type="email" required placeholder="name@example.com" autocomplete="off"></label><button class="btn" type="submit">Unsubscribe</button></form>
        <p id="trk-unsub-msg" class="small" role="status"></p>
        ${data.length ? `<div class="table-wrap"><table><thead><tr><th>Person</th><th>Unsubscribed</th></tr></thead><tbody>${data.map((r) => `<tr><td><strong>${esc(r.full_name)}</strong><br><span class="small muted">${esc(r.email)}</span></td><td class="small">${when(r.updated_at)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Nobody has unsubscribed.</div>`}`;
      box.querySelector("#trk-unsub-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const input = box.querySelector("#trk-unsub-email"), msg = box.querySelector("#trk-unsub-msg"), btn = e.target.querySelector("button");
        const email = input.value.trim().toLowerCase(); if (!email) return;
        btn.disabled = true; msg.className = "small"; msg.textContent = "Saving…";
        const sub = await store.sb.from("job_alert_subscribers").update({ status: "unsubscribed" }).eq("email", email).select("email");
        const sends = await store.sb.from("email_sends").update({ unsubscribed_at: new Date().toISOString() }).eq("email", email).is("unsubscribed_at", null).select("id");
        await store.sb.from("email_sends").update({ status: "skipped", error: "unsubscribed" }).eq("email", email).eq("status", "pending");
        btn.disabled = false;
        const err = sub.error || sends.error;
        if (err) { msg.className = "small msg error"; msg.textContent = err.message; return; }
        if (!(sub.data || []).length && !(sends.data || []).length) { msg.className = "small msg error"; msg.textContent = `${email} is not on the subscriber list, so they will not receive campaign emails.`; return; }
        input.value = ""; await unsubList();
        const m2 = view.querySelector("#trk-unsub-msg"); if (m2) { m2.className = "small msg"; m2.textContent = `${email} unsubscribed — no more campaign emails will be sent to this address.`; }
      });
    }

    if (!campaignId) bounceList().then(unsubList, unsubList);
    try { campaignId ? await detail(campaignId) : await list(); }
    catch (e) { const el = view.querySelector("#trk"); if (el) el.innerHTML = `<p class="msg error">${esc(e.message)}</p>`; }
  };
})();
