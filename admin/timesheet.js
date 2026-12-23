/* Admin › Time Sheet — daily work log, month by month (Date · Beginning · The End · Total hour · Tasks).
 *
 * Saved in seo_settings (admin-only, RLS) as key "timesheet:YYYY-MM" → { days: { "YYYY-MM-DD": { start, end, tasks } } }.
 * No migration needed. In browser-only mode it is kept in localStorage under the same key.
 * Each day is added with the form (date, beginning, end, tasks) and listed under its month.
 */
(() => {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  const mins = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
  const dur = (d) => { const a = mins(d.start), b = mins(d.end); if (a == null || b == null) return 0; let x = b - a; if (x < 0) x += 1440; return x; };
  const hm = (m) => `${Math.floor(m / 60)}:${pad(m % 60)}`;
  const shift = (ym, n) => { const [y, m] = ym.split("-").map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
  const taskHtml = (value) => {
    const lines = String(value || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length) return '<span class="muted">No tasks added</span>';
    let html = "", bullets = [];
    const flush = () => { if (bullets.length) { html += `<ul>${bullets.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>`; bullets = []; } };
    lines.forEach((line) => {
      const title = /^#{1,3}\s+(.+)$/.exec(line);
      if (title) { flush(); html += `<strong class="ts-task-title">${esc(title[1])}</strong>`; return; }
      bullets.push(line.replace(/^(?:[-*•]|\d+[.)])\s+/, ""));
    });
    flush();
    return html;
  };

  async function load(store, ym) {
    const key = `timesheet:${ym}`;
    if (store?.mode === "supabase" && store.sb) {
      const { data, error } = await store.sb.from("seo_settings").select("value").eq("key", key).maybeSingle();
      if (error) throw error;
      return data?.value || { days: {} };
    }
    try { return JSON.parse(localStorage.getItem(key) || "null") || { days: {} }; } catch { return { days: {} }; }
  }
  async function save(store, ym, value) {
    const key = `timesheet:${ym}`;
    if (store?.mode === "supabase" && store.sb) {
      const { error } = await store.sb.from("seo_settings").upsert({ key, value, updated_at: new Date().toISOString() });
      if (error) throw error;
    } else localStorage.setItem(key, JSON.stringify(value));
  }

  window.renderTimesheet = async function (view, param) {
    const store = window.AdminStore;
    const ym = /^\d{4}-\d{2}$/.test(param || "") ? param : thisMonth();
    const [Y, M] = ym.split("-").map(Number);
    const now = new Date(), todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    view.innerHTML = `<section class="card hero"><div class="kicker">Work log</div><h1>Time sheet</h1><p>Add each day yourself: the date, when you started and finished, and the tasks you did. Saved days are listed month by month below.</p></section><section class="card" id="ts-add"></section><section class="card" id="ts" style="margin-top:12px"><p class="muted" role="status">Loading…</p></section>`;
    let sheet;
    try { sheet = await load(store, ym); } catch (e) { view.querySelector("#ts").innerHTML = `<p class="msg error">${esc(e.message)}</p>`; return; }
    sheet.days = sheet.days || {};
    const fmt = (iso) => { const d = new Date(`${iso}T12:00:00`); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
    const wd = (iso) => WD[new Date(`${iso}T12:00:00`).getDay()];

    // ── Add / edit one day ──
    const add = view.querySelector("#ts-add");
    function drawForm(iso = (ym === thisMonth() ? todayIso : `${ym}-01`), d = {}, editing = false) {
      add.innerHTML = `<h2 style="margin-top:0">${editing ? "Edit day" : "Add a day"}</h2>
        <form id="ts-form" class="ts-form">
          <div class="ts-form-row">
            <label>Date<input type="date" name="date" required value="${esc(iso)}"></label>
            <label>Beginning<input type="time" name="start" required value="${esc(d.start || "")}"></label>
            <label>The End<input type="time" name="end" required value="${esc(d.end || "")}"></label>
            <div class="ts-form-total"><span class="muted small">Total hour</span><strong id="ts-f-total">—</strong></div>
          </div>
          <div class="ts-task-field"><label for="ts-tasks">Tasks</label>
            <span class="ts-format-help">Organise your work with bold titles and bullet points.</span>
            <span class="ts-format-tools" aria-label="Task formatting tools"><button class="btn small" type="button" data-format="title"><b>Title</b></button><button class="btn small" type="button" data-format="bullet">• Bullet</button></span>
            <textarea id="ts-tasks" name="tasks" rows="7" required placeholder="# Website updates&#10;- Updated the jobs page&#10;- Checked mobile layout">${esc(d.tasks || "")}</textarea>
          </div>
          <div class="ts-form-actions"><button class="btn primary" type="submit">${editing ? "Save changes" : "Save day"}</button>${editing ? `<button class="btn" type="button" id="ts-cancel">Cancel</button>` : ""}<span id="ts-f-msg" class="small" role="status"></span></div>
        </form>`;
      const f = add.querySelector("#ts-form");
      const total = () => { const m = dur({ start: f.start.value, end: f.end.value }); add.querySelector("#ts-f-total").textContent = m ? hm(m) : "—"; };
      f.start.addEventListener("input", total); f.end.addEventListener("input", total); total();
      add.querySelector(".ts-format-tools").addEventListener("click", (e) => {
        const button = e.target.closest("[data-format]"); if (!button) return;
        const area = f.tasks, prefix = button.dataset.format === "title" ? "# " : "- ";
        const start = area.selectionStart, end = area.selectionEnd;
        const lineStart = area.value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
        const selected = area.value.slice(lineStart, end);
        const formatted = selected.split("\n").map((line) => line.startsWith(prefix) ? line : prefix + line).join("\n");
        area.setRangeText(formatted, lineStart, end, "end"); area.focus();
      });
      f.date.addEventListener("change", async () => {  // that day already saved? load it to edit
        const dIso = f.date.value; if (!dIso) return;
        const other = dIso.slice(0, 7) === ym ? sheet : await load(store, dIso.slice(0, 7)).catch(() => ({ days: {} }));
        const ex = (other.days || {})[dIso];
        if (ex && !editing) { drawForm(dIso, ex, true); add.querySelector("#ts-f-msg").textContent = "This day is already saved — you are editing it."; }
      });
      add.querySelector("#ts-cancel")?.addEventListener("click", () => drawForm());
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const msg = add.querySelector("#ts-f-msg"), btn = f.querySelector("button[type=submit]");
        const dIso = f.date.value, entry = { start: f.start.value, end: f.end.value, tasks: f.tasks.value.trim() };
        if (!dur(entry)) { msg.className = "small msg error"; msg.textContent = "Check the times: The End must be after Beginning."; return; }
        btn.disabled = true; msg.className = "small"; msg.textContent = "Saving…";
        const mKey = dIso.slice(0, 7);
        try {
          const target = mKey === ym ? sheet : await load(store, mKey);
          target.days = target.days || {}; target.days[dIso] = entry;
          await save(store, mKey, target);
        } catch (err) { btn.disabled = false; msg.className = "small msg error"; msg.textContent = `Not saved: ${err.message}`; return; }
        if (mKey !== ym) { location.hash = `#/timesheet/${mKey}`; return; }
        drawList(); drawForm();
        const m2 = add.querySelector("#ts-f-msg"); m2.className = "small ts-ok"; m2.textContent = `✓ ${fmt(dIso)} saved`;
      });
    }

    // ── Saved days of this month ──
    const months = Array.from({ length: 25 }, (_, i) => shift(thisMonth(), i - 18));
    if (!months.includes(ym)) months.push(ym);
    const box = view.querySelector("#ts");
    const saved = () => Object.keys(sheet.days).sort();
    const totals = () => ({ mins: saved().reduce((a, x) => a + dur(sheet.days[x]), 0), days: saved().length });
    function drawList() {
      const t = totals(), list = saved();
      box.innerHTML = `
        <div class="ts-head">
          <div class="ts-month"><a class="btn small" href="#/timesheet/${shift(ym, -1)}" aria-label="Previous month">←</a>
            <label class="ts-month-pick"><span>Current month:</span><select id="ts-month">${months.sort().map((x) => { const [y, m] = x.split("-").map(Number); return `<option value="${x}"${x === ym ? " selected" : ""}>${MONTHS[m - 1]} ${y}</option>`; }).join("")}</select></label>
            <a class="btn small" href="#/timesheet/${shift(ym, 1)}" aria-label="Next month">→</a>
            ${ym !== thisMonth() ? `<a class="btn small" href="#/timesheet/${thisMonth()}">This month</a>` : ""}</div>
          <div class="ts-sum"><span><b>${hm(t.mins)}</b> hours</span><span><b>${t.days}</b> days</span></div>
        </div>
        ${list.length ? `<div class="ts-tools"><button type="button" class="btn small" id="ts-csv">Export CSV</button><button type="button" class="btn small" id="ts-copy">Copy for Google Sheets</button><button type="button" class="btn small" id="ts-print">Print</button><span id="ts-saved" class="muted small" role="status"></span></div>
        <div class="table-wrap"><table class="ts-table"><thead><tr><th>Date</th><th>Beginning</th><th>The End</th><th>Total hour</th><th>Tasks</th><th></th></tr></thead><tbody>${list.map((iso) => { const d = sheet.days[iso]; return `<tr data-date="${iso}">
          <td class="ts-date"><strong>${fmt(iso)}</strong><br><span class="muted small">${wd(iso)}</span></td>
          <td>${esc(d.start || "")}</td><td>${esc(d.end || "")}</td><td class="ts-total">${dur(d) ? hm(dur(d)) : "—"}</td>
          <td class="ts-tasks-text">${taskHtml(d.tasks)}</td>
          <td class="ts-row-actions"><button type="button" class="btn small" data-act="edit">Edit</button> <button type="button" class="btn small" data-act="delete">Delete</button></td></tr>`; }).join("")}</tbody></table></div>`
        : `<div class="empty">No days saved for ${MONTHS[M - 1]} ${Y} yet. Add your first day above.</div>`}`;
      box.querySelector("#ts-month").addEventListener("change", (e) => (location.hash = `#/timesheet/${e.target.value}`));
      if (!list.length) return;
      const exportRows = () => saved().map((x) => { const d = sheet.days[x], m = dur(d); return [fmt(x), d.start || "", d.end || "", m ? hm(m) : "", String(d.tasks || "").trim()]; });
      const say = (m) => (box.querySelector("#ts-saved").textContent = m);
      box.querySelector("#ts-csv").addEventListener("click", () => {
        const cell = (v) => { const x = String(v ?? ""); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
        const csv = [`Current month:,${MONTHS[M - 1]} ${Y}`, "", "Date,Beginning,The End,Total hour,Tasks", ...exportRows().map((r) => r.map(cell).join(",")), "", `Total,,,${hm(t.mins)},${t.days} days`].join("\n");
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })); a.download = `timesheet-${ym}.csv`; a.click(); URL.revokeObjectURL(a.href);
      });
      box.querySelector("#ts-copy").addEventListener("click", async () => {
        const cell = (v) => { const x = String(v ?? ""); return /[\t\n"]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
        const tsv = ["Date\tBeginning\tThe End\tTotal hour\tTasks", ...exportRows().map((r) => r.map(cell).join("\t"))].join("\n");
        try { await navigator.clipboard.writeText(tsv); say("Copied — paste into the Google Sheet."); } catch { say("Copy blocked by the browser — use Export CSV."); }
      });
      box.querySelector("#ts-print").addEventListener("click", () => {
        const w = window.open("", "_blank"); if (!w) return;
        w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Time sheet ${MONTHS[M - 1]} ${Y}</title><style>body{font:13px Arial;margin:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:6px 8px;vertical-align:top;text-align:left}th{background:#dde3f0}.task-title{display:block;margin:0 0 4px}ul{margin:2px 0 8px;padding-left:18px}li{margin:2px 0}</style></head><body><p><b>Current month:</b> ${MONTHS[M - 1]} ${Y}</p><table><thead><tr><th>Date</th><th>Beginning</th><th>The End</th><th>Total hour</th><th>Tasks</th></tr></thead><tbody>${saved().map((x) => { const d = sheet.days[x], m = dur(d); return `<tr><td>${fmt(x)}</td><td>${esc(d.start || "")}</td><td>${esc(d.end || "")}</td><td>${m ? hm(m) : ""}</td><td>${taskHtml(d.tasks).replace(/ts-task-title/g, "task-title")}</td></tr>`; }).join("")}</tbody><tfoot><tr><th>Total</th><th></th><th></th><th>${hm(t.mins)}</th><th>${t.days} days</th></tr></tfoot></table><script>print()<\/script></body></html>`);
        w.document.close();
      });
      box.querySelector("tbody").addEventListener("click", async (e) => {
        const b = e.target.closest("[data-act]"); if (!b) return;
        const iso = b.closest("tr").dataset.date;
        if (b.dataset.act === "edit") { drawForm(iso, sheet.days[iso], true); add.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
        if (!confirm(`Delete ${fmt(iso)}?`)) return;
        const keep = sheet.days[iso]; delete sheet.days[iso];
        try { await save(store, ym, sheet); drawList(); } catch (err) { sheet.days[iso] = keep; say(`Not deleted: ${err.message}`); }
      });
    }
    drawForm(); drawList();
  };
})();
