/* Outreach Recruitment — Admin › Jobs in Malta KPIs.
   Daily numbers for ranking /jobs/ for "jobs in Malta". Data is written every day by
   "JOBS IN MALTA RANKING/track_kpis.py" (run from tools/run_sync_agent.sh) and pushed to the site:
     /JOBS IN MALTA RANKING/kpi-tracker.csv      one row per day
     /reports/jobs-in-malta-kpis/latest.md        today's report (query tables)                  */
(() => {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CSV = "/JOBS%20IN%20MALTA%20RANKING/kpi-tracker.csv";
  const REPORT = "/reports/jobs-in-malta-kpis/latest.md";
  const num = (v) => (v === "" || v == null ? null : Number(v));

  function parseCsv(text) {
    const [head, ...lines] = text.trim().split(/\r?\n/);
    const keys = head.split(",");
    return lines.filter(Boolean).map((l) => { const c = l.split(","); return Object.fromEntries(keys.map((k, i) => [k, c[i] ?? ""])); });
  }

  // Markdown tables → HTML (only the tables of latest.md are shown)
  function mdTables(md) {
    const out = []; let title = "";
    const blocks = md.split(/\n(?=## )/);
    for (const b of blocks) {
      const m = b.match(/^## (.+)/); if (m) title = m[1];
      const rows = b.split("\n").filter((l) => l.startsWith("|") && !/^\|[-| ]+\|$/.test(l));
      if (!m || rows.length < 2) continue;
      const cells = (l) => l.slice(1, -1).split("|").map((x) => x.trim());
      const [h, ...r] = rows;
      out.push(`<section class="card"><h2>${esc(title)}</h2><div class="table-wrap"><table><thead><tr>${cells(h).map((x) => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${r.map((l) => `<tr>${cells(l).map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`);
    }
    return out.join("");
  }

  function chart(rows) {
    const pts = rows.map((r) => ({ d: r.run_date, j: num(r.head_pos_jobs), h: num(r.head_pos_home) }));
    const W = 760, H = 240, L = 40, R = 16, T = 14, B = 28, max = 40;
    const x = (i) => L + (pts.length < 2 ? (W - L - R) / 2 : (i * (W - L - R)) / (pts.length - 1));
    const y = (p) => T + ((Math.min(p, max) - 1) / (max - 1)) * (H - T - B);
    const line = (k) => { let d = "", on = false; pts.forEach((p, i) => { if (p[k] == null) { on = false; return; } d += `${on ? "L" : "M"}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`; on = true; }); return d; };
    const dots = (k, col) => pts.map((p, i) => (p[k] == null ? "" : `<circle cx="${x(i)}" cy="${y(p[k])}" r="3.5" fill="${col}"><title>${esc(p.d)}: ${p[k]}</title></circle>`)).join("");
    const grid = [1, 10, 20, 30, 40].map((p) => `<line x1="${L}" x2="${W - R}" y1="${y(p)}" y2="${y(p)}" stroke="currentColor" opacity="${p === 10 ? 0.35 : 0.12}" ${p === 10 ? 'stroke-dasharray="4 4"' : ""}/><text x="${L - 8}" y="${y(p) + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${p}</text>`).join("");
    const lab = pts.length ? `<text x="${L}" y="${H - 6}" font-size="11" fill="currentColor" opacity=".6">${esc(pts[0].d)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${esc(pts[pts.length - 1].d)}</text>` : "";
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Position for jobs in malta over time">${grid}${lab}
      <path d="${line("h")}" fill="none" stroke="#8a8d89" stroke-width="2"/>${dots("h", "#8a8d89")}
      <path d="${line("j")}" fill="none" stroke="var(--brand, #442DFA)" stroke-width="3"/>${dots("j", "var(--brand, #442DFA)")}</svg>
      <p class="muted small"><b style="color:var(--brand,#442DFA)">━ /jobs/</b> &nbsp; <b style="color:#8a8d89">━ Homepage</b> &nbsp; Position 1 is the top; the dashed line is the end of Google page 1. Higher on the chart = better.</p>`;
  }

  const fmtDelta = (now, ref, better) => {
    if (now == null || ref == null) return "";
    const d = Math.round((now - ref) * 10) / 10; if (!d) return `<small class="muted">no change vs 7 days ago</small>`;
    const good = better === "down" ? d < 0 : d > 0;
    return `<small style="color:var(--${good ? "good" : "bad"})">${d > 0 ? "+" : ""}${d} vs 7 days ago</small>`;
  };

  window.renderJobsKpis = async function (view) {
    view.innerHTML = `<section class="card hero"><div class="kicker">SEO · Jobs in Malta</div><h1>Jobs in Malta KPIs</h1>
      <p>Daily progress of <a href="/jobs/" target="_blank" rel="noopener" style="color:inherit">/jobs/</a> for the search “jobs in Malta”. Updated automatically every morning after the job sync (Search Console data is about 3 days behind).</p></section>
      <div id="jk-body"><section class="card"><p class="muted" role="status">Loading…</p></section></div>`;
    const body = view.querySelector("#jk-body");
    try {
      const [c, r] = await Promise.all([fetch(CSV, { cache: "no-cache" }), fetch(REPORT, { cache: "no-cache" })]);
      if (!c.ok) throw new Error(`Could not load the KPI history (HTTP ${c.status}).`);
      const rows = parseCsv(await c.text()).sort((a, b) => a.run_date.localeCompare(b.run_date));
      if (!rows.length) throw new Error("No KPI rows yet.");
      const now = rows[rows.length - 1];
      const weekAgoDate = new Date(Date.parse(now.run_date) - 7 * 864e5).toISOString().slice(0, 10);
      const wk = [...rows].reverse().find((x) => x.run_date <= weekAgoDate) || null;
      const g = (row, k) => (row ? num(row[k]) : null);
      const ranking = now.head_ranking_page || "—";
      const isJobs = ranking.replace(/\/$/, "") === "/jobs";
      const card = (label, value, sub) => `<div class="card"><span>${label}</span><strong>${value}</strong>${sub || ""}</div>`;
      body.innerHTML = `
        <div class="subscriber-stats">
          ${card("Page Google shows", `<code>${esc(ranking)}</code>`, `<small style="color:var(--${isJobs ? "good" : "warn"})">${isJobs ? "✓ /jobs/ is ranking" : "goal: /jobs/"}</small>`)}
          ${card("/jobs/ position", esc(now.head_pos_jobs || "not shown"), fmtDelta(g(now, "head_pos_jobs"), g(wk, "head_pos_jobs"), "down"))}
          ${card("Homepage position", esc(now.head_pos_home || "—"), "")}
          ${card("“jobs in malta” clicks", esc(now.head_clicks), `<small class="muted">${esc(now.head_impr)} impressions</small>`)}
          ${card("Jobs + Malta clicks", esc(now.cluster_clicks), fmtDelta(g(now, "cluster_clicks"), g(wk, "cluster_clicks"), "up"))}
          ${card("/jobs/ CTR", esc(now.jobs_page_ctr) + " %", `<small class="muted">pos ${esc(now.jobs_page_pos)}</small>`)}
          ${card("Jobs with salary", `${esc(now.jobs_with_salary)} / ${esc(now.open_jobs)}`, `<small class="muted">target 60 %</small>`)}
        </div>
        <section class="card"><h2>Position for “jobs in malta”</h2>${chart(rows)}</section>
        ${r.ok ? mdTables(await r.text()) : ""}
        <section class="card"><h2>Daily history</h2><div class="table-wrap"><table><thead><tr><th>Date</th><th>Ranking page</th><th>/jobs/ pos</th><th>Home pos</th><th>“jobs in malta” impr / clicks</th><th>Cluster clicks</th><th>/jobs/ clicks</th><th>/jobs/ CTR</th><th>Salary</th></tr></thead><tbody>
          ${[...rows].reverse().map((x) => `<tr><td>${esc(x.run_date)}</td><td><code>${esc(x.head_ranking_page)}</code></td><td>${esc(x.head_pos_jobs || "—")}</td><td>${esc(x.head_pos_home || "—")}</td><td>${esc(x.head_impr)} / ${esc(x.head_clicks)}</td><td>${esc(x.cluster_clicks)}</td><td>${esc(x.jobs_page_clicks)}</td><td>${esc(x.jobs_page_ctr)} %</td><td>${esc(x.jobs_with_salary)}/${esc(x.open_jobs)}</td></tr>`).join("")}
        </tbody></table></div>
        <p class="muted small">Targets: /jobs/ in the top 10 by 6 Jan, top 5 by 3 Feb, top 3 by March, #1 by May–June. Full plan: <code>JOBS IN MALTA RANKING/</code> in the repo.</p></section>`;
    } catch (e) {
      body.innerHTML = `<section class="card"><p class="msg">${esc(e.message)}</p></section>`;
    }
  };
})();
