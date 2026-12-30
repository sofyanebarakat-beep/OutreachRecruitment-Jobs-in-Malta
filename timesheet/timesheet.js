(() => {
  "use strict";
  const URL = "https://atcitaqyraeqngcsaeun.supabase.co";
  const KEY = "sb_publishable_cpLonCcSvdifHfBvdtlDWQ_cblbcgKY";
  const sb = window.supabase.createClient(URL, KEY);
  const app = document.querySelector("#app");
  const token =
    new URLSearchParams(location.search).get("share") ||
    location.hash.replace(/^#/, "");
  let password = "";
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const pad = (n) => String(n).padStart(2, "0");
  const mins = (t) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(t || "");
    return m ? +m[1] * 60 + +m[2] : null;
  };
  const duration = (d) => {
    if (d?.off) return 0;
    const a = mins(d.start),
      b = mins(d.end);
    if (a == null || b == null) return 0;
    const x = b - a;
    return x < 0 ? x + 1440 : x;
  };
  const hm = (m) => `${Math.floor(m / 60)}:${pad(m % 60)}`;
  const taskHtml = (value) => {
    const lines = String(value || "")
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    let html = "",
      bullets = [];
    const flush = () => {
      if (bullets.length) {
        html += `<ul>${bullets.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
        bullets = [];
      }
    };
    lines.forEach((line) => {
      const h = /^#{1,3}\s+(.+)$/.exec(line);
      if (h) {
        flush();
        html += `<strong>${esc(h[1])}</strong>`;
      } else bullets.push(line.replace(/^(?:[-*•]|\d+[.)])\s+/, ""));
    });
    flush();
    return html || "—";
  };
  const date = (iso) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(`${iso}T12:00:00`));
  const month = (ym) =>
    new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(
      new Date(`${ym}-01T12:00:00`),
    );
  const state = (title, message) => {
    app.innerHTML = `<section class="state-card"><h1>${esc(title)}</h1><p>${esc(message)}</p></section>`;
  };

  async function load(pass = "") {
    if (!token)
      return state(
        "Link required",
        "Ask the sender for the complete time sheet sharing link.",
      );
    app.innerHTML =
      '<section class="state-card"><div class="spinner"></div><p>Loading time sheet…</p></section>';
    const { data, error } = await sb.rpc("timesheet_public_get", {
      p_token: token,
      p_password: pass || null,
    });
    if (error)
      return state(
        "Time sheet unavailable",
        "The sharing service is not available yet. Please contact the sender.",
      );
    if (["password_required", "invalid_password"].includes(data?.status))
      return passwordForm(data.status === "invalid_password");
    if (data?.status === "expired")
      return state(
        "This link has expired",
        "Ask the sender to create a new sharing link.",
      );
    if (data?.status === "revoked")
      return state(
        "This link is no longer active",
        "The sender has disabled access to this time sheet.",
      );
    if (data?.status !== "ok")
      return state(
        "Time sheet not found",
        "Check that the complete sharing link was copied correctly.",
      );
    render(data);
  }

  function passwordForm(invalid) {
    app.innerHTML = `<section class="state-card"><h1>Protected time sheet</h1><p>Enter the password supplied by the sender.</p><form id="password-form"><label>Password<input name="password" type="password" required autocomplete="current-password"></label>${invalid ? '<p class="error">That password is not correct.</p>' : ""}<button class="button primary">View time sheet</button></form></section>`;
    app.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      password = e.target.password.value;
      load(password);
    });
  }

  function render(data) {
    const days = data.snapshot?.days || {},
      entries = Object.keys(days).sort(),
      total = entries.reduce((sum, iso) => sum + duration(days[iso]), 0),
      worked = entries.filter((iso) => !days[iso].off).length;
    document.title = `${data.employee_name} — ${month(data.month)} Time Sheet`;
    const approved = data.approved_by
      ? `<div class="approval"><span class="mark">✓</span><div><strong>Approved by ${esc(data.approved_by)}</strong><small>${date(data.approved_at.slice(0, 10))}</small></div></div>`
      : `<form class="approve-form" id="approve-form"><label><small>Approve this time sheet</small><input name="name" required minlength="2" maxlength="120" placeholder="Your full name"></label><button class="button primary">Approve</button></form>`;
    app.innerHTML = `<article class="sheet"><header class="sheet-head"><div class="brand"><img src="/assets/outreach-recruitment-logo.svg" alt="Outreach Recruitment"><span>Shared time sheet</span></div><div class="title-row"><div><h1>${esc(data.employee_name)}</h1><p>${month(data.month)} · ${worked} working day${worked === 1 ? "" : "s"}</p></div><div class="hours"><strong>${hm(total)}</strong><span>Total hours</span></div></div></header><section class="meta"><div><small>Period</small><strong>${month(data.month)}</strong></div><div><small>Client / project</small><strong>${esc(data.client_name || "—")}</strong></div><div><small>Prepared by</small><strong>${esc(data.prepared_by || data.employee_name)}</strong></div></section><div class="table-wrap"><table><thead><tr><th>Date</th><th>Beginning</th><th>The End</th><th>Total</th><th>Completed work</th></tr></thead><tbody>${entries
      .map((iso) => {
        const d = days[iso];
        return `<tr><td class="date"><strong>${date(iso)}</strong><small>${new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(new Date(`${iso}T12:00:00`))}</small></td>${d.off ? `<td class="time" colspan="2">Day off</td><td class="total">Off</td>` : `<td class="time">${esc(d.start)}</td><td class="time">${esc(d.end)}</td><td class="total">${hm(duration(d))}</td>`}<td class="tasks">${taskHtml(d.tasks)}</td></tr>`;
      })
      .join(
        "",
      )}</tbody></table></div><footer class="sheet-foot">${approved}<div class="actions"><button class="button primary" id="download-xlsx">Download Excel</button><button class="button" id="copy-link">Copy link</button><button class="button" onclick="window.print()">Print / Save PDF</button></div></footer></article>`;
    app.querySelector("#download-xlsx").addEventListener("click", () =>
      window.TimesheetXlsx.download({
        filename: `timesheet-${data.month}-${String(data.employee_name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
        title: `${data.employee_name} — ${month(data.month)} Time Sheet`,
        info: [
          ["Period", month(data.month)],
          ["Client / project", data.client_name || "—"],
          ["Prepared by", data.prepared_by || data.employee_name],
          ...(data.approved_by ? [["Approved by", `${data.approved_by} (${date(data.approved_at.slice(0, 10))})`]] : []),
        ],
        days,
      }),
    );
    app.querySelector("#copy-link").addEventListener("click", async (e) => {
      try {
        await navigator.clipboard.writeText(location.href);
        e.target.textContent = "Copied ✓";
      } catch {
        e.target.textContent = "Copy unavailable";
      }
    });
    app
      .querySelector("#approve-form")
      ?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const button = e.target.querySelector("button");
        button.disabled = true;
        button.textContent = "Approving…";
        const { data: ok } = await sb.rpc("timesheet_public_approve", {
          p_token: token,
          p_password: password || null,
          p_approved_by: e.target.elements.name.value,
        });
        if (ok) load(password);
        else {
          button.disabled = false;
          button.textContent = "Try again";
        }
      });
  }
  load();
})();
