/* Admin › Time Sheet — daily work log, month by month (Date · Beginning · The End · Total hour · Tasks).
 *
 * Saved in seo_settings (admin-only, RLS) as key "timesheet:YYYY-MM" → { days: { "YYYY-MM-DD": { start, end, tasks } } }.
 * No migration needed. In browser-only mode it is kept in localStorage under the same key.
 * Saves automatically about a second after each change.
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
    view.innerHTML = `<section class="card hero"><div class="kicker">Work log</div><h1>Time sheet</h1><p>Write what you worked on each day. Times and tasks save automatically.</p></section><section class="card" id="ts"><p class="muted" role="status">Loading…</p></section>`;
    let sheet;
    try { sheet = await load(store, ym); } catch (e) { view.querySelector("#ts").innerHTML = `<p class="msg error">${esc(e.message)}</p>`; return; }
    sheet.days = sheet.days || {};
    const holidays = new Map(((window.MaltaCalendar?.forMonth(Y, M)) || []).filter((h) => h.kind === "holiday" && h.date).map((h) => [h.date, h.name]));
    const daysIn = new Date(Y, M, 0).getDate();
    const dates = Array.from({ length: daysIn }, (_, i) => `${ym}-${pad(i + 1)}`);
    const isOff = (iso) => { const w = new Date(`${iso}T12:00:00`).getDay(); return w === 0 || w === 6 || holidays.has(iso); };
    const today = new Date(); const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    let showOff = localStorage.getItem("admin:timesheet:weekends") === "1";

    const row = (iso) => {
      const d = sheet.days[iso] || {}, dt = new Date(`${iso}T12:00:00`), off = isOff(iso), m = dur(d);
      return `<tr data-date="${iso}" class="ts-row${off ? " ts-off" : ""}${iso === todayIso ? " ts-today" : ""}"${off && !showOff && !d.tasks && !d.start ? " hidden" : ""}>
        <td class="ts-date"><strong>${pad(dt.getDate())}/${pad(M)}/${Y}</strong><br><span class="muted small">${WD[dt.getDay()]}${holidays.has(iso) ? ` · ${esc(holidays.get(iso))}` : ""}${iso === todayIso ? " · Today" : ""}</span></td>
        <td><input type="time" data-k="start" value="${esc(d.start || "")}" aria-label="Beginning ${iso}"></td>
        <td><input type="time" data-k="end" value="${esc(d.end || "")}" aria-label="End ${iso}"></td>
        <td class="ts-total">${m ? hm(m) : "—"}</td>
        <td class="ts-tasks"><textarea data-k="tasks" rows="${Math.max(2, String(d.tasks || "").split("\n").length)}" placeholder="One task per line" aria-label="Tasks ${iso}">${esc(d.tasks || "")}</textarea>
          <div class="ts-quick"><button type="button" class="btn link small" data-act="usual">09:00–17:00</button><button type="button" class="btn link small" data-act="copy">Copy previous day's tasks</button>${d.start || d.end || d.tasks ? `<button type="button" class="btn link small" data-act="clear">Clear</button>` : ""}</div></td>
      </tr>`;
    };
    const totals = () => {
      const worked = dates.filter((x) => dur(sheet.days[x] || {}) > 0);
      return { mins: worked.reduce((a, x) => a + dur(sheet.days[x]), 0), days: worked.length };
    };
    const months = Array.from({ length: 25 }, (_, i) => shift(thisMonth(), i - 18));
    if (!months.includes(ym)) months.push(ym);
    const box = view.querySelector("#ts");
    box.innerHTML = `
      <div class="ts-head">
        <div class="ts-month"><a class="btn small" href="#/timesheet/${shift(ym, -1)}" aria-label="Previous month">←</a>
          <label class="ts-month-pick"><span>Current month:</span><select id="ts-month">${months.sort().map((x) => { const [y, m] = x.split("-").map(Number); return `<option value="${x}"${x === ym ? " selected" : ""}>${MONTHS[m - 1]} ${y}</option>`; }).join("")}</select></label>
          <a class="btn small" href="#/timesheet/${shift(ym, 1)}" aria-label="Next month">→</a>
          ${ym !== thisMonth() ? `<a class="btn small" href="#/timesheet/${thisMonth()}">This month</a>` : ""}</div>
        <div class="ts-sum"><span><b id="ts-hours"></b> hours</span><span><b id="ts-days"></b> days worked</span><span id="ts-saved" class="muted small" role="status"></span></div>
      </div>
      <div class="ts-tools"><label class="ts-check"><input type="checkbox" id="ts-off"${showOff ? " checked" : ""}> Show weekends &amp; public holidays</label>
        <button type="button" class="btn small" id="ts-fill">Fill empty weekdays up to today with 09:00–17:00</button>
        <button type="button" class="btn small" id="ts-csv">Export CSV</button>
        <button type="button" class="btn small" id="ts-copy">Copy for Google Sheets</button>
        <button type="button" class="btn small" id="ts-print">Print</button></div>
      <div class="table-wrap"><table class="ts-table"><thead><tr><th>Date</th><th>Beginning</th><th>The End</th><th>Total hour</th><th>Tasks</th></tr></thead><tbody>${dates.map(row).join("")}</tbody></table></div>`;

    const $ = (q) => box.querySelector(q);
    const drawTotals = () => { const t = totals(); $("#ts-hours").textContent = hm(t.mins); $("#ts-days").textContent = t.days; };
    let timer = null;
    const saved = $("#ts-saved");
    const queueSave = () => {
      saved.textContent = "Saving…"; clearTimeout(timer);
      timer = setTimeout(async () => {
        try { await save(store, ym, sheet); saved.textContent = `✓ Saved ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`; saved.className = "small ts-ok"; }
        catch (e) { saved.textContent = `Not saved: ${e.message}`; saved.className = "small msg error"; }
      }, 800);
    };
    const setDay = (iso, patch) => {
      const d = { ...(sheet.days[iso] || {}), ...patch };
      if (!d.start && !d.end && !String(d.tasks || "").trim()) delete sheet.days[iso]; else sheet.days[iso] = d;
      queueSave(); drawTotals();
    };
    const redrawRow = (iso) => { const tr = box.querySelector(`tr[data-date="${iso}"]`); tr.outerHTML = row(iso); const n = box.querySelector(`tr[data-date="${iso}"]`); n.hidden = false; };

    box.addEventListener("input", (e) => {
      const el = e.target, tr = el.closest("tr[data-date]"); if (!tr || !el.dataset.k) return;
      setDay(tr.dataset.date, { [el.dataset.k]: el.value });
      if (el.tagName === "TEXTAREA") el.rows = Math.max(2, el.value.split("\n").length);
      else { const m = dur(sheet.days[tr.dataset.date] || {}); tr.querySelector(".ts-total").textContent = m ? hm(m) : "—"; }
    });
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const iso = b.closest("tr").dataset.date;
      if (b.dataset.act === "usual") setDay(iso, { start: "09:00", end: "17:00" });
      if (b.dataset.act === "copy") {
        const prev = Object.keys(sheet.days).filter((x) => x < iso && String(sheet.days[x].tasks || "").trim()).sort().pop();
        if (!prev) { saved.textContent = "No earlier day with tasks this month."; return; }
        const cur = String(sheet.days[iso]?.tasks || "").trim();
        setDay(iso, { tasks: cur ? `${cur}\n${sheet.days[prev].tasks}` : sheet.days[prev].tasks });
      }
      if (b.dataset.act === "clear") { if (!confirm("Clear this day?")) return; delete sheet.days[iso]; queueSave(); drawTotals(); }
      redrawRow(iso);
    });
    $("#ts-month").addEventListener("change", (e) => (location.hash = `#/timesheet/${e.target.value}`));
    $("#ts-off").addEventListener("change", (e) => {
      showOff = e.target.checked; localStorage.setItem("admin:timesheet:weekends", showOff ? "1" : "0");
      box.querySelectorAll("tr.ts-off").forEach((tr) => { const d = sheet.days[tr.dataset.date] || {}; tr.hidden = !showOff && !d.tasks && !d.start; });
    });
    $("#ts-fill").addEventListener("click", () => {
      const todo = dates.filter((x) => x <= todayIso && !isOff(x) && !(sheet.days[x]?.start || sheet.days[x]?.end));
      if (!todo.length) { saved.textContent = "No empty weekdays to fill."; return; }
      if (!confirm(`Set 09:00–17:00 on ${todo.length} empty weekday(s)? Tasks are not changed.`)) return;
      todo.forEach((x) => { sheet.days[x] = { ...(sheet.days[x] || {}), start: "09:00", end: "17:00" }; redrawRow(x); });
      queueSave(); drawTotals();
    });
    const exportRows = () => dates.filter((x) => sheet.days[x]).map((x) => { const d = sheet.days[x], m = dur(d); return [`${x.slice(8)}/${pad(M)}/${Y}`, d.start || "", d.end || "", m ? hm(m) : "", String(d.tasks || "").trim()]; });
    $("#ts-csv").addEventListener("click", () => {
      const cell = (v) => { const x = String(v ?? ""); return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
      const t = totals();
      const csv = [`Current month:,${MONTHS[M - 1]} ${Y}`, "", "Date,Beginning,The End,Total hour,Tasks", ...exportRows().map((r) => r.map(cell).join(",")), "", `Total,,,${hm(t.mins)},${t.days} days`].join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })); a.download = `timesheet-${ym}.csv`; a.click(); URL.revokeObjectURL(a.href);
    });
    $("#ts-copy").addEventListener("click", async () => {
      const cell = (v) => { const x = String(v ?? ""); return /[\t\n"]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
      const tsv = ["Date\tBeginning\tThe End\tTotal hour\tTasks", ...exportRows().map((r) => r.map(cell).join("\t"))].join("\n");
      try { await navigator.clipboard.writeText(tsv); saved.textContent = "Copied — paste into cell B3 of the Google Sheet."; } catch { saved.textContent = "Copy blocked by the browser — use Export CSV."; }
    });
    $("#ts-print").addEventListener("click", () => {
      const t = totals();
      const w = window.open("", "_blank"); if (!w) return;
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Time sheet ${MONTHS[M - 1]} ${Y}</title><style>body{font:13px Arial;margin:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:6px 8px;vertical-align:top;text-align:left}th{background:#dde3f0}td:nth-child(5){white-space:pre-wrap}</style></head><body><p><b>Current month:</b> ${MONTHS[M - 1]} ${Y}</p><table><thead><tr><th>Date</th><th>Beginning</th><th>The End</th><th>Total hour</th><th>Tasks</th></tr></thead><tbody>${exportRows().map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody><tfoot><tr><th>Total</th><th></th><th></th><th>${hm(t.mins)}</th><th>${t.days} days</th></tr></tfoot></table><script>print()<\/script></body></html>`);
      w.document.close();
    });
    drawTotals();
    if (ym === thisMonth()) { const tr = box.querySelector(".ts-today"); if (tr && !tr.hidden) setTimeout(() => tr.scrollIntoView({ block: "center" }), 50); }
  };
})();
