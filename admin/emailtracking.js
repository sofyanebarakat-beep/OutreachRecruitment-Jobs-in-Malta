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
  const shortUrl = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + x.pathname).replace(/\/$/, ""); } catch { return u; } };
  let timer = null;

  window.renderEmailTracking = async function (view, campaignId) {
    clearInterval(timer);
    const store = window.AdminStore;
    view.innerHTML = `<section class="card hero"><div class="kicker">Marketing · Email</div><h1>Email tracking</h1><p>Who received each campaign, who clicked, which links, and who unsubscribed. Updates every 30 seconds while sending.</p></section><section class="card" id="trk"><p class="muted" role="status">Loading…</p></section>${campaignId ? "" : `<section class="card" id="trk-unsub" style="margin-top:12px"></section>`}`;
    const host = () => view.querySelector("#trk");
    if (!store || store.mode !== "supabase" || !store.sb) { host().innerHTML = `<p class="msg error">Sign in to the online database to see email tracking.</p>`; return; }

    async function load() {
      const [c, s] = await Promise.all([
        store.sb.from("email_campaigns").select("id,template,subject,audience,test_email,status,gap_seconds,daily_cap,total,created_by,created_at,started_at,finished_at").order("created_at", { ascending: false }).limit(100),
        store.sb.from("email_sends").select("campaign_id,status,clicks,unsubscribed_at,sent_at").limit(50000),
      ]);
      if (c.error || s.error) throw new Error((c.error || s.error).message);
      return { camps: c.data || [], sends: s.data || [] };
    }
    function stats(sends) {
      const sent = sends.filter((x) => x.status === "sent");
      return { total: sends.length, sent: sent.length, pending: sends.filter((x) => x.status === "pending").length,
        failed: sends.filter((x) => x.status === "failed").length, skipped: sends.filter((x) => x.status === "skipped").length,
        clicked: sent.filter((x) => x.clicks > 0).length, clicks: sent.reduce((a, x) => a + x.clicks, 0),
        unsub: sends.filter((x) => x.unsubscribed_at).length,
        last: sent.map((x) => x.sent_at).sort().pop() };
    }
    const bar = (st) => `<div class="trk-bar" title="${st.sent} of ${st.total} sent"><span style="width:${st.total ? (st.sent / st.total) * 100 : 0}%"></span></div>`;

    async function list() {
      let data;
      try { data = await load(); } catch (e) { host().innerHTML = /email_campaigns/.test(e.message) ? `<h2>One-time setup</h2><p>Run <code>supabase/migrations/20261201120000_email_campaigns.sql</code> in Supabase → SQL Editor, then reload.</p>` : `<p class="msg error">${esc(e.message)}</p>`; return; }
      const { camps, sends } = data;
      const by = new Map(camps.map((c) => [c.id, []])); sends.forEach((x) => by.get(x.campaign_id)?.push(x));
      const real = camps.filter((c) => c.audience !== "test"), all = stats(sends.filter((x) => real.some((c) => c.id === x.campaign_id)));
      const active = camps.some((c) => c.status === "sending" || c.status === "queued");
      const lastAny = sends.filter((x) => x.sent_at).map((x) => x.sent_at).sort().pop();
      const stale = active && (!lastAny || Date.now() - new Date(lastAny) > 5 * 60 * 1000) && camps.some((c) => c.status === "sending" && by.get(c.id).some((x) => x.status === "pending"));
      host().outerHTML = `<section id="trk">
        <section class="subscriber-stats"><div class="card"><span>Campaigns</span><strong>${real.length}</strong></div><div class="card"><span>Emails sent</span><strong>${all.sent}</strong></div><div class="card"><span>Clicked</span><strong>${all.clicked}</strong><small class="muted">${pct(all.clicked, all.sent)} click rate</small></div><div class="card"><span>Unsubscribed</span><strong>${all.unsub}</strong><small class="muted">${pct(all.unsub, all.sent)}</small></div><div class="card"><span>Failed</span><strong>${all.failed}</strong></div></section>
        ${stale ? `<p class="msg error" style="margin:12px 0">Emails are waiting but nothing was sent in the last 5 minutes. Is the Outreach Mac on and awake? (launch agent <code>net.outreachrecruitment.email-sender</code>)</p>` : ""}
        <section class="card" style="margin-top:12px">${camps.length ? `<div class="table-wrap"><table><thead><tr><th>Campaign</th><th>Audience</th><th>Status</th><th>Progress</th><th>Clicked</th><th>Unsub.</th><th>Failed</th><th></th></tr></thead><tbody>${camps.map((c) => { const st = stats(by.get(c.id)); return `<tr>
          <td><a href="#/email-tracking/${c.id}"><strong>${esc(c.subject)}</strong></a><br><span class="muted small">${when(c.created_at)} · ${esc(c.created_by || "")}</span></td>
          <td class="small">${esc(c.audience === "test" ? `Test → ${c.test_email}` : AUD[c.audience])}</td>
          <td><span class="trk-status ${c.status}">${STATUS[c.status]}</span></td>
          <td style="min-width:140px">${bar(st)}<span class="small muted">${st.sent}/${st.total || c.total} sent${st.pending && c.status === "sending" && c.audience !== "leads" ? ` · ~${Math.ceil(st.pending / (c.daily_cap || 50))} day(s) left` : ""}</span></td>
          <td><strong>${st.clicked}</strong> <span class="muted small">${pct(st.clicked, st.sent)}</span></td>
          <td>${st.unsub}</td><td>${st.failed}</td>
          <td class="trk-actions">${actions(c)}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">No campaigns yet. Create one in <a href="#/email-templates">Email Templates</a>.</div>`}
          <p class="muted small" style="margin-top:10px">Opens are not tracked when sending from Google Workspace (no tracking server, and Apple Mail pre-opens every email). A click is the reliable sign that someone read the email.</p></section></section>`;
      if (active) timer = setInterval(() => { if (location.hash === "#/email-tracking") list(); else clearInterval(timer); }, 30000);
    }
    const actions = (c) => c.status === "sending" || c.status === "queued" ? `<button class="btn small" data-act="paused" data-id="${c.id}">Pause</button> <button class="btn small" data-act="cancelled" data-id="${c.id}">Cancel</button>`
      : c.status === "paused" ? `<button class="btn small" data-act="${c.started_at ? "sending" : "queued"}" data-id="${c.id}">Resume</button> <button class="btn small" data-act="cancelled" data-id="${c.id}">Cancel</button>` : "";

    async function detail(id) {
      const [c, s, k] = await Promise.all([
        store.sb.from("email_campaigns").select("*").eq("id", id).maybeSingle(),
        store.sb.from("email_sends").select("email,full_name,status,error,sent_at,clicks,first_click_at,last_click_at,unsubscribed_at").eq("campaign_id", id).order("sent_at", { ascending: false, nullsFirst: false }).limit(10000),
        store.sb.from("email_clicks").select("url,clicked_at").eq("campaign_id", id).limit(20000),
      ]);
      if (c.error || !c.data) { host().innerHTML = `<p class="msg error">${esc(c.error?.message || "Campaign not found.")}</p><a href="#/email-tracking">← All campaigns</a>`; return; }
      const camp = c.data, rows = s.data || [], st = stats(rows.map((r) => ({ ...r, campaign_id: id })));
      const links = Object.entries((k.data || []).reduce((a, x) => ((a[x.url] = (a[x.url] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);
      host().outerHTML = `<section id="trk">
        <p><a href="#/email-tracking">← All campaigns</a></p>
        <section class="card"><div class="section-title"><h2 style="margin:0">${esc(camp.subject)}</h2><span><span class="trk-status ${camp.status}">${STATUS[camp.status]}</span> ${actions(camp)}</span></div>
          <p class="muted small">${esc(camp.audience === "test" ? `Test → ${camp.test_email}` : AUD[camp.audience])} · created ${when(camp.created_at)} · started ${when(camp.started_at)} · finished ${when(camp.finished_at)} · ${camp.audience === "test" ? "sent right away" : `${camp.daily_cap} per day, random times 08:00–20:00 Malta`}</p>${bar(st)}</section>
        <section class="subscriber-stats" style="margin-top:12px"><div class="card"><span>Sent</span><strong>${st.sent}</strong><small class="muted">of ${st.total}</small></div><div class="card"><span>Waiting</span><strong>${st.pending}</strong></div><div class="card"><span>Clicked</span><strong>${st.clicked}</strong><small class="muted">${pct(st.clicked, st.sent)} · ${st.clicks} clicks</small></div><div class="card"><span>Unsubscribed</span><strong>${st.unsub}</strong></div><div class="card"><span>Failed / skipped</span><strong>${st.failed + st.skipped}</strong></div></section>
        <section class="card" style="margin-top:12px"><h3 style="margin-top:0">Most clicked links</h3>${links.length ? `<table><tbody>${links.map(([u, n]) => `<tr><td><a href="${esc(u)}" target="_blank" rel="noopener">${esc(shortUrl(u))}</a></td><td style="text-align:right"><strong>${n}</strong></td></tr>`).join("")}</tbody></table>` : `<div class="empty">No clicks yet.</div>`}</section>
        <section class="card" style="margin-top:12px"><div class="subscriber-toolbar"><label>Search<input id="trk-q" type="search" placeholder="Name or email"></label><label>Show<select id="trk-f"><option value="all">Everyone</option><option value="clicked">Clicked</option><option value="not_clicked">Sent, not clicked</option><option value="unsub">Unsubscribed</option><option value="pending">Waiting</option><option value="failed">Failed / skipped</option></select></label><button class="btn" id="trk-csv" type="button">Export CSV</button></div><p id="trk-n" class="muted small"></p><div id="trk-t"></div></section></section>`;
      const q = view.querySelector("#trk-q"), f = view.querySelector("#trk-f"), t = view.querySelector("#trk-t");
      const pick = () => rows.filter((r) => {
        const ok = { all: true, clicked: r.clicks > 0, not_clicked: r.status === "sent" && !r.clicks, unsub: !!r.unsubscribed_at, pending: r.status === "pending", failed: r.status === "failed" || r.status === "skipped" }[f.value];
        const s2 = q.value.trim().toLowerCase(); return ok && (!s2 || `${r.full_name} ${r.email}`.toLowerCase().includes(s2));
      });
      const draw = () => { const items = pick(); view.querySelector("#trk-n").textContent = `${items.length} people`;
        t.innerHTML = items.length ? `<div class="table-wrap"><table><thead><tr><th>Person</th><th>Status</th><th>Sent</th><th>Clicks</th><th>Last click</th><th>Unsubscribed</th></tr></thead><tbody>${items.map((r) => `<tr><td><strong>${esc(r.full_name)}</strong><br><span class="small muted">${esc(r.email)}</span></td><td><span class="trk-status ${r.status}">${esc(r.status)}</span>${r.error ? `<br><span class="small muted">${esc(r.error)}</span>` : ""}</td><td class="small">${when(r.sent_at)}</td><td>${r.clicks ? `<strong>${r.clicks}</strong>` : "—"}</td><td class="small">${when(r.last_click_at)}</td><td class="small">${r.unsubscribed_at ? when(r.unsubscribed_at) : "—"}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Nobody matches.</div>`; };
      q.addEventListener("input", draw); f.addEventListener("change", draw);
      view.querySelector("#trk-csv").addEventListener("click", () => {
        const cell = (v) => { const x = String(v ?? ""); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
        const csv = ["full_name,email,status,sent_at,clicks,last_click_at,unsubscribed_at", ...pick().map((r) => [r.full_name, r.email, r.status, r.sent_at, r.clicks, r.last_click_at, r.unsubscribed_at].map(cell).join(","))].join("\n");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `email-tracking-${id.slice(0, 8)}.csv`; a.click(); URL.revokeObjectURL(a.href);
      });
      draw();
      if (camp.status === "sending" || camp.status === "queued") timer = setInterval(() => { if (location.hash === `#/email-tracking/${id}`) detail(id); else clearInterval(timer); }, 30000);
    }

    view.onclick = async (e) => {
      const b = e.target.closest("#trk [data-act]"); if (!b) return;
      if (b.dataset.act === "cancelled" && !confirm("Cancel this campaign? Emails not sent yet will not be sent.")) return;
      b.disabled = true;
      const { error } = await store.sb.from("email_campaigns").update({ status: b.dataset.act }).eq("id", b.dataset.id);
      if (error) { alert(error.message); b.disabled = false; return; }
      window.renderEmailTracking(view, campaignId);
    };

    // Unsubscribe list: everyone here gets no campaign emails (checked again before every send).
    async function unsubList() {
      const box = view.querySelector("#trk-unsub"); if (!box) return;
      const { data, error } = await store.sb.from("job_alert_subscribers").select("full_name,email,updated_at").eq("status", "unsubscribed").order("updated_at", { ascending: false }).limit(5000);
      if (error) { box.innerHTML = `<p class="msg error">${esc(error.message)}</p>`; return; }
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

    if (!campaignId) unsubList();
    try { campaignId ? await detail(campaignId) : await list(); }
    catch (e) { const el = view.querySelector("#trk"); if (el) el.innerHTML = `<p class="msg error">${esc(e.message)}</p>`; }
  };
})();
