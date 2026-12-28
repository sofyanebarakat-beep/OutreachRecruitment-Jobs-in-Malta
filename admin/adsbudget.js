/* Admin › Ads Budget — money received for ads (e.g. from Nikki via Wise) and Meta Ads invoices.
 *
 * Saved in seo_settings (admin-only, RLS) as key "ads-budget":
 *   { currency, funds: [{id,date,amount,from,method,note}],
 *     invoices: [{id,date,amount,description,invoice_no,file_path,file_url,file_name}] }
 * Invoice files go to the storage bucket "ads-invoices". Public links live in ads_budget_shares and
 * always show the current figures (read through the ads_budget_public_get RPC).
 * Setup: supabase/migrations/20261228120000_ads_budget.sql (run once in the SQL Editor).
 * In browser-only mode data is kept in localStorage; uploads and sharing need the online database.
 */
(() => {
  "use strict";
  const KEY = "ads-budget";
  const BUCKET = "ads-invoices";
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const pad = (n) => String(n).padStart(2, "0");
  const todayIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const fmtDate = (iso) => {
    const d = new Date(`${iso}T12:00:00`);
    return isNaN(d) ? esc(iso) : `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  // "1.234,56" / "1,234.56" / "50" → number
  const parseAmount = (s) => {
    let t = String(s || "").replace(/[^\d.,-]/g, "");
    if (!t) return NaN;
    const lastDot = t.lastIndexOf("."), lastComma = t.lastIndexOf(",");
    if (lastComma > lastDot) t = t.replace(/\./g, "").replace(",", ".");
    else t = t.replace(/,/g, "");
    return parseFloat(t);
  };

  async function load(store) {
    if (store?.mode === "supabase" && store.sb) {
      const { data, error } = await store.sb.from("seo_settings").select("value").eq("key", KEY).maybeSingle();
      if (error) throw error;
      return normalise(data?.value);
    }
    try { return normalise(JSON.parse(localStorage.getItem(`seoadmin:${KEY}`) || "null")); }
    catch { return normalise(null); }
  }
  async function save(store, value) {
    if (store?.mode === "supabase" && store.sb) {
      const { error } = await store.sb.from("seo_settings").upsert({ key: KEY, value, updated_at: new Date().toISOString() });
      if (error) throw error;
    } else localStorage.setItem(`seoadmin:${KEY}`, JSON.stringify(value));
  }
  const normalise = (v) => ({
    currency: v?.currency || "EUR",
    funds: Array.isArray(v?.funds) ? v.funds : [],
    invoices: Array.isArray(v?.invoices) ? v.invoices : [],
    // Meta Ads cost already used but not yet charged/invoiced (ads still running). Entered by hand.
    outstanding: v?.outstanding && Number(v.outstanding.amount) > 0 ? v.outstanding : null,
  });

  // Best-effort read of a Meta Ads receipt PDF: amount paid and reference number. Always shown for checking.
  async function readInvoicePdf(file) {
    if (file.type !== "application/pdf") return {};
    if (!window.pdfjsLib) {
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
        s.onload = resolve; s.onerror = reject;
        document.head.appendChild(s);
      });
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
    }
    const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    let text = "";
    for (let p = 1; p <= Math.min(pdf.numPages, 3); p++) {
      const page = await pdf.getPage(p);
      text += " " + (await page.getTextContent()).items.map((i) => i.str).join(" ");
    }
    text = text.replace(/\s+/g, " ");
    const money = "(?:€|EUR|\\$|USD|£|GBP)?\\s?(-?[\\d][\\d.,]*\\d|\\d)\\s?(?:€|EUR|USD|GBP)?";
    const out = {};
    for (const label of ["Amount paid", "Paid", "Total amount", "Total"]) {
      const m = new RegExp(`${label}[^\\d€$£]{0,30}${money}`, "i").exec(text);
      if (m && !isNaN(parseAmount(m[1]))) { out.amount = parseAmount(m[1]); break; }
    }
    const ref = /(?:Transaction ID|Reference number|Invoice (?:number|no\.?|#)|Receipt (?:number|#))[:\s#]*([A-Z0-9-]{5,})/i.exec(text);
    if (ref) out.invoice_no = ref[1];
    return out;
  }

  window.renderAdsBudget = async function (view) {
    const store = window.AdminStore;
    const online = store?.mode === "supabase" && store.sb;
    view.innerHTML = `<section class="card hero"><div class="kicker">My work</div><h1>Ads budget</h1><p>Record the money received for ads and upload each Meta Ads invoice. The page works out how much budget is left.</p></section>
      <section class="card" id="ab-summary"><p class="muted" role="status">Loading…</p></section>
      <div class="ab-grid"><section class="card" id="ab-fund-form"></section><section class="card" id="ab-inv-form"></section></div>
      <section class="card ab-outstanding-card" id="ab-out" style="margin-top:12px"></section>
      <section class="card" id="ab-history" style="margin-top:12px"></section>
      <section class="card" id="ab-share" style="margin-top:12px"></section>`;
    let data;
    try { data = await load(store); }
    catch (e) {
      view.querySelector("#ab-summary").innerHTML = `<p class="msg error">${esc(e.message)}</p>`;
      return;
    }
    const money = (n) => {
      try { return new Intl.NumberFormat("en-GB", { style: "currency", currency: data.currency }).format(n || 0); }
      catch { return `${data.currency} ${round2(n).toFixed(2)}`; }
    };
    const totals = () => {
      const received = round2(data.funds.reduce((a, x) => a + (Number(x.amount) || 0), 0));
      const spent = round2(data.invoices.reduce((a, x) => a + (Number(x.amount) || 0), 0));
      const outstanding = round2(data.outstanding?.amount || 0);
      // left = after paid invoices; available = after invoices AND the cost Meta has not charged yet.
      return { received, spent, outstanding, left: round2(received - spent), available: round2(received - spent - outstanding) };
    };
    const persist = async () => { await save(store, data); drawSummary(); drawHistory(); };

    function drawSummary() {
      const t = totals(), o = data.outstanding;
      const used = t.spent + t.outstanding;
      const pctPaid = t.received > 0 ? Math.min(100, (t.spent / t.received) * 100) : 0;
      const pctOut = t.received > 0 ? Math.min(100 - pctPaid, (t.outstanding / t.received) * 100) : 0;
      const pctLeft = t.received > 0 ? Math.max(0, 100 - (used / t.received) * 100) : 0;
      view.querySelector("#ab-summary").innerHTML = `<div class="ab-stats ab-stats-4">
          <div class="ab-stat"><small>Total received</small><strong>${money(t.received)}</strong><span>${data.funds.length} transfer${data.funds.length === 1 ? "" : "s"}</span></div>
          <div class="ab-stat"><small>Paid to Meta (invoiced)</small><strong>${money(t.spent)}</strong><span>${data.invoices.length} invoice${data.invoices.length === 1 ? "" : "s"}</span></div>
          <div class="ab-stat ${o ? "warn" : ""}"><small>Outstanding — not charged yet</small><strong>${money(t.outstanding)}</strong><span>${o ? `${o.running !== false ? "Ads still running · " : ""}as of ${fmtDate(o.as_of)}` : "Nothing pending"}</span></div>
          <div class="ab-stat ${t.available < 0 ? "bad" : "good"}"><small>Available budget</small><strong>${money(t.available)}</strong><span>${t.available < 0 ? "Over budget" : t.received ? `${Math.round(pctLeft)}% left${o ? " after outstanding" : ""}` : "No money recorded yet"}</span></div>
        </div>
        <div class="ab-bar" role="img" aria-label="${Math.round(pctPaid)}% paid, ${Math.round(pctOut)}% outstanding"><span style="width:${pctPaid}%"></span><span class="out" style="width:${pctOut}%"></span></div>
        <div class="ab-legend small"><span><i class="paid"></i>Paid</span><span><i class="out"></i>Outstanding</span><span><i></i>Available</span>${o ? `<span class="muted">Balance after paid invoices only: <b>${money(t.left)}</b></span>` : ""}</div>
        <label class="ab-currency small">Currency <select id="ab-currency">${["EUR", "USD", "GBP"].map((c) => `<option${c === data.currency ? " selected" : ""}>${c}</option>`).join("")}</select></label>`;
    view.querySelector("#ab-currency").onchange = async (e) => {
        data.currency = e.target.value;
        try { await persist(); drawForms(); drawOutstanding(); } catch (err) { alert(`Not saved: ${err.message}`); }
      };
    }

    function drawForms(fundEdit = null, invEdit = null, fromOutstanding = null) {
      const f0 = fundEdit || {}, i0 = invEdit || fromOutstanding || {};
      view.querySelector("#ab-fund-form").innerHTML = `<h2 style="margin-top:0">${fundEdit ? "Edit money received" : "Money received"}</h2>
        <form id="ab-ff" class="ab-form">
          <div class="ab-row"><label>Date<input type="date" name="date" required value="${esc(f0.date || todayIso())}"></label>
          <label>Amount (${esc(data.currency)})<input name="amount" inputmode="decimal" required placeholder="500.00" value="${f0.amount != null ? esc(f0.amount) : ""}"></label></div>
          <div class="ab-row"><label>From<input name="from" required maxlength="80" value="${esc(f0.from || "Nikki")}"></label>
          <label>Method<input name="method" maxlength="40" value="${esc(f0.method || "Wise")}"></label></div>
          <label>Note<input name="note" maxlength="200" placeholder="e.g. January ads budget" value="${esc(f0.note || "")}"></label>
          <div class="ab-actions"><button class="btn primary" type="submit">${fundEdit ? "Save changes" : "Add money received"}</button>${fundEdit ? '<button class="btn" type="button" data-cancel>Cancel</button>' : ""}<span class="small" role="status" data-msg></span></div>
        </form>`;
      view.querySelector("#ab-inv-form").innerHTML = `<h2 style="margin-top:0">${invEdit ? "Edit Meta invoice" : "Meta Ads invoice"}</h2>
        <form id="ab-if" class="ab-form">
          <label>Invoice file (PDF or image)${invEdit?.file_name ? ` <span class="muted small">current: ${esc(invEdit.file_name)}</span>` : ""}<input type="file" name="file" accept="application/pdf,image/png,image/jpeg,image/webp"${online ? "" : " disabled"}></label>
          ${online ? '<p class="muted small" style="margin:-4px 0 6px">For a Meta PDF receipt the amount and reference are filled in automatically — check them before saving.</p>' : '<p class="msg small">File upload needs the online database.</p>'}
          <div class="ab-row"><label>Date<input type="date" name="date" required value="${esc(i0.date || todayIso())}"></label>
          <label>Ads cost (${esc(data.currency)})<input name="amount" inputmode="decimal" required placeholder="120.00" value="${i0.amount != null ? esc(i0.amount) : ""}"></label></div>
          <div class="ab-row"><label>Campaign / description<input name="description" maxlength="120" placeholder="e.g. Hospitality jobs boost" value="${esc(i0.description || "")}"></label>
          <label>Invoice / reference no.<input name="invoice_no" maxlength="60" value="${esc(i0.invoice_no || "")}"></label></div>
          <div class="ab-actions"><button class="btn primary" type="submit">${invEdit ? "Save changes" : "Add invoice"}</button>${invEdit ? '<button class="btn" type="button" data-cancel>Cancel</button>' : ""}<span class="small" role="status" data-msg></span></div>
        </form>`;

      const ff = view.querySelector("#ab-ff");
      ff.querySelector("[data-cancel]")?.addEventListener("click", () => drawForms());
      ff.addEventListener("submit", async (e) => {
        e.preventDefault();
        const msg = ff.querySelector("[data-msg]"), amount = round2(parseAmount(ff.amount.value));
        if (!(amount > 0)) { msg.className = "small msg error"; msg.textContent = "Enter an amount above 0."; return; }
        const entry = { id: fundEdit?.id || uid(), date: ff.date.value, amount, from: ff.from.value.trim(), method: ff.method.value.trim(), note: ff.note.value.trim() };
        const before = data.funds.slice();
        data.funds = fundEdit ? data.funds.map((x) => (x.id === entry.id ? entry : x)) : [...data.funds, entry];
        msg.className = "small"; msg.textContent = "Saving…";
        try { await persist(); drawForms(); flash("#ab-ff", `✓ ${money(amount)} from ${entry.from} saved`); }
        catch (err) { data.funds = before; msg.className = "small msg error"; msg.textContent = `Not saved: ${err.message}`; }
      });

      const fi = view.querySelector("#ab-if");
      fi.querySelector("[data-cancel]")?.addEventListener("click", () => drawForms());
      fi.file.addEventListener("change", async () => {
        const file = fi.file.files[0], msg = fi.querySelector("[data-msg]");
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) { msg.className = "small msg error"; msg.textContent = "The file is larger than 10 MB."; fi.file.value = ""; return; }
        if (file.type !== "application/pdf") return;
        msg.className = "small"; msg.textContent = "Reading invoice…";
        try {
          const got = await readInvoicePdf(file);
          if (got.amount != null && !fi.amount.value) fi.amount.value = got.amount.toFixed(2);
          if (got.invoice_no && !fi.invoice_no.value) fi.invoice_no.value = got.invoice_no;
          msg.textContent = got.amount != null ? "Amount found in the invoice — please check it." : "Could not read the amount — please type it.";
        } catch { msg.textContent = "Could not read the PDF — please type the amount."; }
      });
      fi.addEventListener("submit", async (e) => {
        e.preventDefault();
        const msg = fi.querySelector("[data-msg]"), btn = fi.querySelector("button[type=submit]"), amount = round2(parseAmount(fi.amount.value));
        if (!(amount > 0)) { msg.className = "small msg error"; msg.textContent = "Enter the ads cost (above 0)."; return; }
        const entry = { ...(invEdit || {}), id: invEdit?.id || uid(), date: fi.date.value, amount, description: fi.description.value.trim(), invoice_no: fi.invoice_no.value.trim() };
        const file = fi.file.files?.[0];
        btn.disabled = true; msg.className = "small"; msg.textContent = file ? "Uploading invoice…" : "Saving…";
        let uploaded = null;
        try {
          if (file && online) {
            const ext = (file.name.split(".").pop() || "pdf").toLowerCase().replace(/[^a-z0-9]/g, "") || "pdf";
            const path = `${entry.date.slice(0, 7)}/${uid()}.${ext}`;
            const { error } = await store.sb.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
            if (error) throw new Error(/bucket/i.test(error.message) ? "Run the Ads Budget setup SQL first (storage bucket missing)." : error.message);
            uploaded = path;
            entry.file_path = path;
            entry.file_url = store.sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
            entry.file_name = file.name.slice(0, 120);
          }
          const before = data.invoices.slice();
          data.invoices = invEdit ? data.invoices.map((x) => (x.id === entry.id ? entry : x)) : [...data.invoices, entry];
          const outBefore = data.outstanding;
          if (fromOutstanding) data.outstanding = null;
          try { await persist(); }
          catch (err) { data.invoices = before; data.outstanding = outBefore; throw err; }
          if (fromOutstanding) drawOutstanding();
          if (uploaded && invEdit?.file_path && invEdit.file_path !== uploaded) await store.sb.storage.from(BUCKET).remove([invEdit.file_path]);
          drawForms();
          flash("#ab-if", `✓ Invoice of ${money(amount)} saved`);
        } catch (err) {
          if (uploaded) await store.sb.storage.from(BUCKET).remove([uploaded]).catch(() => {});
          btn.disabled = false; msg.className = "small msg error"; msg.textContent = `Not saved: ${err.message}`;
        }
      });
    }
    const flash = (sel, text) => {
      const m = view.querySelector(`${sel} [data-msg]`);
      if (m) { m.className = "small ts-ok"; m.textContent = text; }
    };

    // ── Outstanding balance: Meta Ads cost already used but not charged yet (entered by hand) ──
    function drawOutstanding() {
      const box = view.querySelector("#ab-out"), o = data.outstanding || {};
      box.innerHTML = `<div class="ab-out-head"><div><h2 style="margin:0">Outstanding balance</h2>
          <p class="muted" style="margin:4px 0 0">Ads that are still running and that Meta has <b>not charged yet</b>. Copy the amount from Meta Ads Manager → Billing &amp; payments ("Current balance" / amount not yet billed) and pick the last day it covers. It is taken off the available budget.</p></div>
          ${data.outstanding ? `<span class="ab-pill">${o.running !== false ? "● Ads still running" : "Ads paused"} · not paid yet</span>` : ""}</div>
        <form id="ab-of" class="ab-form">
          <div class="ab-row ab-row-3"><label>Outstanding amount (${esc(data.currency)})<input name="amount" inputmode="decimal" required placeholder="85.40" value="${o.amount != null ? esc(o.amount) : ""}"></label>
          <label>Last day (up to)<input type="date" name="as_of" required value="${esc(o.as_of || todayIso())}"></label>
          <label class="ab-check"><input type="checkbox" name="running"${o.running === false ? "" : " checked"}> Ads still running</label></div>
          <label>Note<input name="note" maxlength="200" placeholder="e.g. Hospitality campaign, Meta will charge at the next billing threshold" value="${esc(o.note || "")}"></label>
          <div class="ab-actions"><button class="btn primary" type="submit">${data.outstanding ? "Update outstanding" : "Save outstanding"}</button>
          ${data.outstanding ? '<button class="btn" type="button" data-to-invoice>Meta charged it → add as invoice</button><button class="btn" type="button" data-clear>Clear</button>' : ""}
          <span class="small" role="status" data-msg></span></div>
        </form>`;
      const f = box.querySelector("#ab-of");
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const msg = f.querySelector("[data-msg]"), amount = round2(parseAmount(f.amount.value));
        if (!(amount > 0)) { msg.className = "small msg error"; msg.textContent = "Enter an amount above 0 (use Clear when nothing is pending)."; return; }
        const before = data.outstanding;
        data.outstanding = { amount, as_of: f.as_of.value, running: f.running.checked, note: f.note.value.trim(), updated_at: new Date().toISOString() };
        msg.className = "small"; msg.textContent = "Saving…";
        try { await persist(); drawOutstanding(); flash("#ab-of", `✓ Outstanding ${money(amount)} up to ${fmtDate(data.outstanding.as_of)} saved`); }
        catch (err) { data.outstanding = before; msg.className = "small msg error"; msg.textContent = `Not saved: ${err.message}`; }
      });
      box.querySelector("[data-clear]")?.addEventListener("click", async () => {
        if (!confirm("Clear the outstanding balance?")) return;
        const before = data.outstanding;
        data.outstanding = null;
        try { await persist(); drawOutstanding(); } catch (err) { data.outstanding = before; alert(`Not cleared: ${err.message}`); }
      });
      box.querySelector("[data-to-invoice]")?.addEventListener("click", () => {
        // Meta has now billed it: pre-fill the invoice form; the outstanding is cleared once that invoice is saved.
        drawForms(null, null, { amount: o.amount, description: o.note || "", date: todayIso() });
        view.querySelector("#ab-inv-form").scrollIntoView({ behavior: "smooth", block: "center" });
        const m = view.querySelector("#ab-if [data-msg]");
        if (m) { m.className = "small"; m.textContent = "Upload the Meta invoice and check the amount — the outstanding balance is cleared when you save."; }
      });
    }

    function drawHistory() {
      const rows = [
        ...data.funds.map((x) => ({ ...x, kind: "fund" })),
        ...data.invoices.map((x) => ({ ...x, kind: "invoice" })),
      ].sort((a, b) => (a.date === b.date ? (a.kind === "fund" ? -1 : 1) : a.date < b.date ? -1 : 1));
      let balance = 0;
      const body = rows.map((r) => {
        balance = round2(balance + (r.kind === "fund" ? r.amount : -r.amount));
        const detail = r.kind === "fund"
          ? `<strong>Received from ${esc(r.from || "—")}</strong>${r.method ? ` <span class="muted">via ${esc(r.method)}</span>` : ""}${r.note ? `<br><span class="muted small">${esc(r.note)}</span>` : ""}`
          : `<strong>Meta Ads${r.description ? ` — ${esc(r.description)}` : ""}</strong>${r.invoice_no ? `<br><span class="muted small">Ref. ${esc(r.invoice_no)}</span>` : ""}`;
        const file = r.kind === "invoice"
          ? (r.file_url ? `<a class="btn small" href="${esc(r.file_url)}" target="_blank" rel="noopener">View invoice</a>` : '<span class="muted small">No file</span>')
          : "";
        return `<tr><td class="ab-date">${fmtDate(r.date)}</td><td>${detail}</td><td class="ab-num good">${r.kind === "fund" ? money(r.amount) : ""}</td><td class="ab-num bad">${r.kind === "invoice" ? money(r.amount) : ""}</td><td class="ab-num"><strong>${money(balance)}</strong></td><td>${file}</td><td class="ab-actions-cell"><button class="btn small" data-edit="${r.kind}" data-id="${esc(r.id)}">Edit</button><button class="btn small" data-del="${r.kind}" data-id="${esc(r.id)}">Delete</button></td></tr>`;
      }).join("");
      const t = totals(), o = data.outstanding;
      const outRow = o ? `<tr class="ab-out-row"><td class="ab-date">${fmtDate(o.as_of)}</td><td><strong>Outstanding — Meta Ads not charged yet</strong> <span class="ab-pill small">${o.running !== false ? "Ads still running" : "Ads paused"}</span><br><span class="muted small">Cost used up to ${fmtDate(o.as_of)}, not paid yet${o.note ? ` · ${esc(o.note)}` : ""}</span></td><td class="ab-num"></td><td class="ab-num warn">${money(o.amount)}</td><td class="ab-num"><strong>${money(t.available)}</strong></td><td><span class="muted small">Pending</span></td><td></td></tr>` : "";
      view.querySelector("#ab-history").innerHTML = `<h2 style="margin-top:0">Budget history</h2>
        ${rows.length || o ? `<div class="table-wrap"><table class="ts-table ab-table"><thead><tr><th>Date</th><th>Details</th><th>Received</th><th>Ads cost</th><th>Balance</th><th>Invoice</th><th></th></tr></thead><tbody>${body}${outRow}</tbody>
        <tfoot><tr><th>Total</th><th>${o ? `Paid ${money(t.spent)} + outstanding ${money(t.outstanding)}` : ""}</th><th class="ab-num">${money(t.received)}</th><th class="ab-num">${money(t.spent + t.outstanding)}</th><th class="ab-num">${money(t.available)}</th><th></th><th></th></tr></tfoot></table></div>`
          : '<div class="empty">Nothing recorded yet. Add the money received and your first Meta invoice above.</div>'}`;
      view.querySelector("#ab-history").onclick = async (e) => {
        const b = e.target.closest("[data-edit],[data-del]");
        if (!b) return;
        const list = (b.dataset.edit || b.dataset.del) === "fund" ? "funds" : "invoices";
        const item = data[list].find((x) => x.id === b.dataset.id);
        if (!item) return;
        if (b.dataset.edit) {
          list === "funds" ? drawForms(item, null) : drawForms(null, item);
          view.querySelector(list === "funds" ? "#ab-fund-form" : "#ab-inv-form").scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        const label = list === "funds" ? `${money(item.amount)} received on ${fmtDate(item.date)}` : `the invoice of ${money(item.amount)} from ${fmtDate(item.date)}`;
        if (!confirm(`Delete ${label}?`)) return;
        const before = data[list];
        data[list] = before.filter((x) => x.id !== item.id);
        try {
          await persist();
          if (item.file_path && online) await store.sb.storage.from(BUCKET).remove([item.file_path]).catch(() => {});
        } catch (err) { data[list] = before; alert(`Not deleted: ${err.message}`); drawHistory(); }
      };
    }

    // ── Public sharing (live figures) ──
    const shareUrl = (token) => `${location.origin}/ads-budget/?share=${token}`;
    async function drawShare() {
      const box = view.querySelector("#ab-share");
      const head = (disabled, note) => `<div class="ts-share-head"><div><div class="kicker">Sharing</div><h2>Public budget page</h2><p class="muted">Create a read-only link anyone can open. It always shows the latest figures and invoices. Revoke it at any time.</p></div><button class="btn primary" id="ab-create-share"${disabled ? " disabled" : ""}>Share this page</button></div>${note || ""}`;
      if (!online) { box.innerHTML = head(true, '<p class="msg">Public sharing needs the online database.</p>'); return; }
      const { data: shares, error } = await store.sb.from("ads_budget_shares").select("id,token,title,revoked_at,view_count,last_viewed_at,created_at").order("created_at", { ascending: false });
      if (error) { box.innerHTML = head(true, `<p class="msg error">${/ads_budget_shares/.test(error.message) ? "One-time setup required: run supabase/migrations/20261228120000_ads_budget.sql in the Supabase SQL Editor." : esc(error.message)}</p>`); return; }
      const active = shares.filter((s) => !s.revoked_at);
      box.innerHTML = head(false, `<span id="ab-share-status" class="small ts-ok" role="status"></span>${active.length ? `<div class="ts-share-list">${active.map((s) => `<article class="ts-share-item"><div><strong>${esc(s.title)}</strong><span>${esc(shareUrl(s.token))}</span><small>Created ${fmtDate(s.created_at.slice(0, 10))} · ${Number(s.view_count || 0)} views</small></div><div class="ts-share-actions"><button class="btn small" data-share="copy" data-id="${s.id}">Copy link</button><a class="btn small" href="${esc(shareUrl(s.token))}" target="_blank" rel="noopener">Open</a><button class="btn small" data-share="revoke" data-id="${s.id}">Revoke</button></div></article>`).join("")}</div>` : '<div class="empty">No public link yet.</div>'}`);
      box.querySelector("#ab-create-share").onclick = async (e) => {
        const title = prompt("Title shown on the public page:", "Meta Ads budget");
        if (title === null) return;
        e.target.disabled = true;
        const { data: row, error: err } = await store.sb.from("ads_budget_shares").insert({ title: title.trim().slice(0, 120) || "Ads budget" }).select("token").single();
        if (err) { e.target.disabled = false; box.querySelector("#ab-share-status").textContent = err.message; return; }
        try { await navigator.clipboard.writeText(shareUrl(row.token)); } catch {}
        await drawShare();
        box.querySelector("#ab-share-status").textContent = "✓ Public link created and copied";
      };
      box.querySelectorAll("[data-share]").forEach((b) => (b.onclick = async () => {
        const s = active.find((x) => x.id === b.dataset.id);
        if (!s) return;
        if (b.dataset.share === "copy") {
          try { await navigator.clipboard.writeText(shareUrl(s.token)); b.textContent = "Copied ✓"; } catch { b.textContent = "Copy unavailable"; }
          return;
        }
        if (!confirm("Revoke this public link? Anyone using it will lose access.")) return;
        b.disabled = true;
        const { error: err } = await store.sb.from("ads_budget_shares").update({ revoked_at: new Date().toISOString() }).eq("id", s.id);
        if (err) { b.disabled = false; alert(err.message); return; }
        drawShare();
      }));
    }

    drawSummary();
    drawForms();
    drawOutstanding();
    drawHistory();
    drawShare();
  };
})();
