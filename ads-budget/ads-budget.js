(() => {
  "use strict";
  const sb = window.supabase.createClient("https://atcitaqyraeqngcsaeun.supabase.co", "sb_publishable_cpLonCcSvdifHfBvdtlDWQ_cblbcgKY");
  const app = document.querySelector("#app");
  const token = new URLSearchParams(location.search).get("share") || location.hash.replace(/^#/, "");
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const date = (iso) => { const d = new Date(`${iso}T12:00:00`); return isNaN(d) ? esc(iso) : new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(d); };
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const safeUrl = (u) => (/^https:\/\/atcitaqyraeqngcsaeun\.supabase\.co\/storage\/v1\/object\/public\/ads-invoices\//.test(u || "") ? u : "");
  const state = (t, m) => { app.innerHTML = `<section class="state-card"><h1>${esc(t)}</h1><p>${esc(m)}</p></section>`; };

  async function load() {
    if (!token) return state("Link required", "Ask the sender for the complete sharing link.");
    const { data, error } = await sb.rpc("ads_budget_public_get", { p_token: token });
    if (error) return state("Budget unavailable", "The sharing service is not available yet. Please contact the sender.");
    if (data?.status === "revoked") return state("This link is no longer active", "The sender has disabled access to this page.");
    if (data?.status !== "ok") return state("Budget not found", "Check that the complete sharing link was copied correctly.");
    render(data);
  }

  function render(data) {
    const b = data.budget || {}, cur = b.currency || "EUR";
    const money = (n) => { try { return new Intl.NumberFormat("en-GB", { style: "currency", currency: cur }).format(n || 0); } catch { return `${cur} ${r2(n).toFixed(2)}`; } };
    const funds = Array.isArray(b.funds) ? b.funds : [], invoices = Array.isArray(b.invoices) ? b.invoices : [];
    const received = r2(funds.reduce((a, x) => a + (Number(x.amount) || 0), 0));
    const spent = r2(invoices.reduce((a, x) => a + (Number(x.amount) || 0), 0));
    const o = b.outstanding && Number(b.outstanding.amount) > 0 ? b.outstanding : null;
    const outstanding = r2(o?.amount || 0);
    const left = r2(received - spent - outstanding);
    const rows = [...funds.map((x) => ({ ...x, kind: "fund" })), ...invoices.map((x) => ({ ...x, kind: "invoice" }))]
      .sort((a, c) => (a.date === c.date ? (a.kind === "fund" ? -1 : 1) : a.date < c.date ? -1 : 1));
    let bal = 0;
    const body = rows.map((r) => {
      bal = r2(bal + (r.kind === "fund" ? Number(r.amount) || 0 : -(Number(r.amount) || 0)));
      const url = safeUrl(r.file_url);
      const detail = r.kind === "fund"
        ? `<strong>Received from ${esc(r.from || "—")}</strong>${r.method ? ` via ${esc(r.method)}` : ""}${r.note ? `<br><small>${esc(r.note)}</small>` : ""}`
        : `<strong>Meta Ads${r.description ? ` — ${esc(r.description)}` : ""}</strong>${r.invoice_no ? `<br><small>Ref. ${esc(r.invoice_no)}</small>` : ""}`;
      return `<tr><td class="date"><strong>${date(r.date)}</strong></td><td>${detail}</td><td class="num in">${r.kind === "fund" ? money(r.amount) : ""}</td><td class="num out">${r.kind === "invoice" ? money(r.amount) : ""}</td><td class="num"><strong>${money(bal)}</strong></td><td>${r.kind === "invoice" ? (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">View invoice</a>` : "—") : ""}</td></tr>`;
    }).join("") + (o ? `<tr class="out-row"><td class="date"><strong>${date(o.as_of)}</strong></td><td><strong>Outstanding — Meta Ads not charged yet</strong> <span class="pill">${o.running !== false ? "Ads still running" : "Ads paused"}</span><br><small>Cost used up to ${date(o.as_of)}. Meta has not taken this payment yet${o.note ? ` · ${esc(o.note)}` : ""}</small></td><td class="num"></td><td class="num warn">${money(outstanding)}</td><td class="num"><strong>${money(left)}</strong></td><td><small>Pending</small></td></tr>` : "");
    document.title = `${data.title || "Ads budget"} | Outreach Recruitment`;
    app.innerHTML = `<article class="sheet"><header class="sheet-head"><div class="brand"><img src="/assets/outreach-recruitment-logo.svg" alt="Outreach Recruitment"><span>Shared ads budget</span></div><div class="title-row"><div><h1>${esc(data.title || "Ads budget")}</h1><p>${funds.length} transfer${funds.length === 1 ? "" : "s"} · ${invoices.length} Meta invoice${invoices.length === 1 ? "" : "s"} · live figures</p></div><div class="hours"><strong>${money(left)}</strong><span>Available budget</span></div></div></header>
      ${o ? `<div class="notice"><strong>${o.running !== false ? "● Ads are still running." : "Ads are paused."}</strong> Meta has used ${money(outstanding)} up to ${date(o.as_of)} that it has not charged yet. This amount is already deducted from the available budget and will appear as an invoice once Meta takes the payment.</div>` : ""}
      <section class="ab-cards"><div class="ab-card"><small>Total received</small><strong>${money(received)}</strong></div><div class="ab-card"><small>Paid to Meta (invoiced)</small><strong>${money(spent)}</strong></div><div class="ab-card ${o ? "pending" : ""}"><small>Outstanding — not charged yet</small><strong>${money(outstanding)}</strong>${o ? `<span>${o.running !== false ? "Ads still running · " : ""}as of ${date(o.as_of)}</span>` : "<span>Nothing pending</span>"}</div><div class="ab-card ${left < 0 ? "over" : "left"}"><small>Available budget</small><strong>${money(left)}</strong></div></section>
      <div class="table-wrap"><table><thead><tr><th>Date</th><th>Details</th><th class="num">Received</th><th class="num">Ads cost</th><th class="num">Balance</th><th>Invoice</th></tr></thead><tbody>${body || '<tr><td colspan="6">Nothing recorded yet.</td></tr>'}</tbody></table></div>
      <footer class="sheet-foot"><div></div><div class="actions"><button class="button" id="copy-link">Copy link</button><button class="button" onclick="window.print()">Print / Save PDF</button></div></footer></article>`;
    app.querySelector("#copy-link").addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(location.href); e.target.textContent = "Copied ✓"; } catch { e.target.textContent = "Copy unavailable"; }
    });
  }
  load();
})();
