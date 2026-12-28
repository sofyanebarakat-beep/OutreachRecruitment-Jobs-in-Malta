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
    const o = b.outstanding && Number(b.outstanding.amount) > 0 ? b.outstanding : null;
    const received = r2(funds.reduce((a, x) => a + (Number(x.amount) || 0), 0));
    const spent = r2(invoices.reduce((a, x) => a + (Number(x.amount) || 0), 0));
    const outstanding = r2(o?.amount || 0);
    const left = r2(received - spent - outstanding);
    const monthName = (iso) => { const d = new Date(`${iso.slice(0, 7)}-01T12:00:00`); return isNaN(d) ? iso.slice(0, 7) : new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(d); };

    // Balance is worked out oldest → newest, then the list is shown newest first.
    const rows = [...funds.map((x) => ({ ...x, kind: "fund" })), ...invoices.map((x) => ({ ...x, kind: "invoice" }))]
      .sort((a, c) => (a.date === c.date ? (a.kind === "fund" ? -1 : 1) : a.date < c.date ? -1 : 1));
    let bal = 0;
    rows.forEach((r) => { bal = r2(bal + (r.kind === "fund" ? Number(r.amount) || 0 : -(Number(r.amount) || 0))); r.balance = bal; });
    if (o) rows.push({ kind: "outstanding", date: o.as_of || "", amount: outstanding, note: o.note, running: o.running, balance: left });
    rows.reverse();

    const rowHtml = (r) => {
      const url = safeUrl(r.file_url);
      const type = { fund: '<span class="type in">↓ Money in</span>', invoice: '<span class="type out">Meta invoice</span>', outstanding: '<span class="type pending">⏳ Not charged yet</span>' }[r.kind];
      const detail = r.kind === "fund"
        ? `<strong>From ${esc(r.from || "—")}</strong>${r.method ? ` <span class="muted">via ${esc(r.method)}</span>` : ""}${r.note ? `<small>${esc(r.note)}</small>` : ""}`
        : r.kind === "invoice"
        ? `<strong>${esc(r.description || "Meta Ads charge")}</strong>${r.invoice_no ? `<small>Ref. ${esc(r.invoice_no)}</small>` : ""}`
        : `<strong>Meta Ads cost used, not paid yet</strong>${r.running !== false ? ' <span class="pill">Ads still running</span>' : ""}<small>Up to ${date(r.date)}${r.note ? ` · ${esc(r.note)}` : ""}</small>`;
      const amount = r.kind === "fund" ? `<span class="amt in">+${money(r.amount)}</span>` : `<span class="amt ${r.kind === "invoice" ? "out" : "pending"}">−${money(r.amount)}</span>`;
      const file = r.kind === "invoice" ? (url ? `<a class="file" href="${esc(url)}" target="_blank" rel="noopener">View invoice ↗</a>` : '<span class="muted">—</span>') : r.kind === "outstanding" ? '<span class="muted">Pending</span>' : "";
      return `<tr class="row-${r.kind}"><td class="date">${date(r.date)}</td><td>${type}</td><td class="detail">${detail}</td><td class="num">${amount}</td><td class="num bal">${money(r.balance)}</td><td class="file-cell">${file}</td></tr>`;
    };
    let body = "", month = "";
    rows.forEach((r) => {
      const m = (r.date || "").slice(0, 7);
      if (m !== month) {
        month = m;
        const inM = rows.filter((x) => (x.date || "").slice(0, 7) === m);
        const mIn = r2(inM.filter((x) => x.kind === "fund").reduce((a, x) => a + x.amount, 0));
        const mOut = r2(inM.filter((x) => x.kind !== "fund").reduce((a, x) => a + x.amount, 0));
        body += `<tr class="month"><th colspan="6"><span>${esc(monthName(r.date || ""))}</span><em>${mIn ? `+${money(mIn)} in` : ""}${mIn && mOut ? " · " : ""}${mOut ? `−${money(mOut)} ads` : ""}</em></th></tr>`;
      }
      body += rowHtml(r);
    });

    document.title = `${data.title || "Ads budget"} | Outreach Recruitment`;
    const lastUpdate = [o?.updated_at?.slice(0, 10), ...rows.map((r) => r.date)].filter(Boolean).sort().pop();
    app.innerHTML = `<article class="sheet"><header class="sheet-head"><div class="brand"><img src="/assets/outreach-recruitment-logo.svg" alt="Outreach Recruitment"><span>Shared ads budget</span></div><div class="title-row"><div><h1>${esc(data.title || "Ads budget")}</h1><p>${funds.length} transfer${funds.length === 1 ? "" : "s"} · ${invoices.length} Meta invoice${invoices.length === 1 ? "" : "s"}${lastUpdate ? ` · Last update ${date(lastUpdate)}` : ""}</p></div><div class="hours ${left < 0 ? "neg" : ""}"><strong>${money(left)}</strong><span>${left < 0 ? "Over budget" : "Available budget"}</span></div></div></header>
      ${o ? `<div class="notice"><strong>${o.running !== false ? "● Ads are still running." : "Ads are paused."}</strong> Meta has used ${money(outstanding)} up to ${date(o.as_of)} that it has not charged yet. It is already deducted from the available budget and will appear as an invoice once Meta takes the payment.</div>` : ""}
      <section class="sum" aria-label="How the available budget is calculated">
        <div class="sum-item"><small>Received</small><strong class="in">${money(received)}</strong></div><span class="op">−</span>
        <div class="sum-item"><small>Paid to Meta</small><strong>${money(spent)}</strong></div><span class="op">−</span>
        <div class="sum-item ${o ? "pending" : ""}"><small>Not charged yet</small><strong>${money(outstanding)}</strong></div><span class="op">=</span>
        <div class="sum-item total ${left < 0 ? "neg" : ""}"><small>Available</small><strong>${money(left)}</strong></div>
      </section>
      <h2 class="list-title">History <span>newest first</span></h2>
      <div class="table-wrap"><table class="ledger"><thead><tr><th>Date</th><th>Type</th><th>Details</th><th class="num">Amount</th><th class="num">Balance after</th><th>Invoice</th></tr></thead><tbody>${body || '<tr><td colspan="6">Nothing recorded yet.</td></tr>'}</tbody></table></div>
      <footer class="sheet-foot"><small class="muted">Amounts in ${esc(cur)}. “Balance after” = money left after that line.</small><div class="actions"><button class="button" id="copy-link">Copy link</button><button class="button" onclick="window.print()">Print / Save PDF</button></div></footer></article>`;
    app.querySelector("#copy-link").addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(location.href); e.target.textContent = "Copied ✓"; } catch { e.target.textContent = "Copy unavailable"; }
    });
  }
  load();
})();
