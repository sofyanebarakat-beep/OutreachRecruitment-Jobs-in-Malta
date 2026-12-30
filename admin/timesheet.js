/* Admin › Time Sheet — daily work log, month by month (Date · Beginning · The End · Total hour · Tasks).
 *
 * Saved in seo_settings (admin-only, RLS) as key "timesheet:YYYY-MM" → { days: { "YYYY-MM-DD": { start, end, tasks, off? } } }.
 * A day with off:true is shown as "Off" and is not counted in the hours or working days.
 * No migration needed. In browser-only mode it is kept in localStorage under the same key.
 * Each day is added with the form (date, beginning, end, tasks) and listed under its month.
 */
(() => {
  "use strict";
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
  const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const DEFAULT_SHEET_VERSION = "2026-12-worklog-v7";
  const DEFAULT_SHEETS = {
    "2026-12": {
      days: {
        "2026-12-01": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Reviewed December marketing priorities and planned the month's vacancy campaigns.\n- Audited job pages for keywords, meta titles, descriptions and internal links.\n- Set up a December content calendar for recruitment posts and campaigns.\n# Portal\n- Tested the full application workflow and the candidate submission experience.\n- Agreed portal and website technical priorities with the team.\n- Logged open portal issues in a prioritized task list.\n# Outreach Study\n- Planned study-service content and social media topics for the month.\n- Reviewed priority education pages and listed SEO improvements." },
        "2026-12-02": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Researched the search terms candidates and employers use to find jobs in Malta.\n- Created vacancy campaign concepts with target audiences and calls to action.\n- Prepared organic posts and recruitment content ready for boosting.\n- Mapped priority keywords to the matching job and sector pages.\n# Portal\n- Corrected incomplete application records and organized the IT task list.\n- Analyzed traffic sources and engagement on the application pages.\n# Outreach Study\n- Updated study content and drafted student campaign ideas.\n- Checked study enquiry forms and follow-up messages." },
        "2026-12-03": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Wrote job-promotion copy with clear calls to action for candidates.\n- Improved job-page headings, descriptions and internal links.\n- Proofread new vacancy posts before publishing.\n# Portal\n- Tested application forms on desktop and mobile devices.\n- Helped users resolve application and account-access issues.\n- Recorded common user issues to improve the help content.\n# Outreach Study\n- Edited education-service content and study guidance pages.\n- Checked brand consistency across the website and social channels." },
        "2026-12-04": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Improved on-page SEO and reviewed Search Console visibility.\n- Scheduled vacancy content and selected the best posts for boosting.\n- Monitored messages, comments and audience engagement.\n- Prepared a weekly summary of campaign results.\n# Portal\n- Updated application instructions and portal information.\n- Reviewed application-page performance and fixed technical issues.\n# Outreach Study\n- Prepared and scheduled study-related social media content.\n- Answered student enquiries received through social channels." },
        "2026-12-07": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Published new vacancies and prepared promotional content for each role.\n- Checked job titles, descriptions, structured data and links.\n- Shared new roles across recruitment social channels.\n# Portal\n- Reviewed candidate applications and the quality of submissions.\n- Completed routine maintenance checks and logged technical issues.\n# Outreach Study\n- Updated study pages based on common audience questions.\n- Prepared educational content for social media.\n- Reviewed study page analytics to choose the next content topics." },
        "2026-12-08": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Adapted campaign copy for each platform and audience.\n- Set up paid-social audiences by location and interests.\n- Prepared alternative vacancy headlines and visuals for A/B testing.\n- Defined the metrics used to compare A/B test results.\n# Portal\n- Supported users and tested application forms.\n- Aligned portal work with recruitment campaign goals.\n# Outreach Study\n- Reviewed competitor content and drafted student campaign ideas.\n- Listed content gaps compared with competitor study websites." },
        "2026-12-09": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Updated job and service information across the website.\n- Answered candidate messages and turned common questions into content ideas.\n- Added new answers to the website FAQ and Help Center.\n# Portal\n- Reviewed submissions and fixed application-record issues.\n- Checked for broken links, slow pages and mobile display problems.\n- Fixed broken links found during the website check.\n# Outreach Study\n- Updated study guidance and answered common student questions.\n- Set the next education marketing priorities." },
        "2026-12-10": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Optimized recruitment content based on current search priorities.\n- Scheduled social posts and monitored active campaigns.\n- Updated meta descriptions on high-traffic job pages.\n# Portal\n- Maintained candidate records and portal content.\n- Studied security, access control and secure configuration.\n- Reviewed backup requirements for application data.\n# Outreach Study\n- Listed study pages that need long-term visibility improvements.\n- Drafted an improvement plan for the weakest study pages." },
        "2026-12-11": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Reviewed SEO progress and updated recommendations for job pages.\n- Prepared and scheduled recruitment social content.\n- Reported weekly SEO and campaign results to management.\n# Portal\n- Reviewed security risks and administrator access controls.\n- Checked portal reliability, applications and user-support issues.\n- Checked administrator accounts for unused access and permissions.\n# Outreach Study\n- Scheduled study content and reviewed page visibility.\n- Documented marketing and security follow-up actions." },
        "2026-12-14": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Managed SEO improvements and reviewed campaign performance.\n- Ranked marketing priorities by business impact.\n- Planned this week's vacancy promotions.\n# Portal\n- Attended an architecture meeting to review user journeys.\n- Learned how to design a secure, maintainable portal.\n- Mapped how candidate data moves from forms to administrators.\n- Documented the agreed user journeys and data flow.\n# Outreach Study\n- Reviewed upcoming study content and publishing needs." },
        "2026-12-15": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Updated recruitment pages and managed social media engagement.\n- Boosted selected vacancy posts and monitored the results.\n- Compared boosted and organic post performance.\n# Portal\n- Security session with my brother to learn the project's security requirements.\n- Reviewed access roles, backups, monitoring and responsibilities.\n- Helped users resolve application submission issues.\n# Outreach Study\n- Updated study pages and promoted education content.\n- Scheduled study posts for the rest of the week." },
        "2026-12-16": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Monitored SEO performance and improved priority content.\n- Managed communications on recruitment social media.\n- Updated job pages with current vacancy details.\n# Portal\n- Learned how applicant data should be collected, stored and deleted.\n- Reviewed consent, privacy and data-access requirements.\n- Created a weekly GDPR and maintenance checklist.\n- Reviewed privacy notices on the application forms.\n# Outreach Study\n- Managed student communications and education content." },
        "2026-12-17": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Promoted current job opportunities and managed audience engagement.\n- Updated recruitment content and tested candidate journeys.\n- Fixed issues found while testing the candidate journey.\n# Portal\n- Attended a redesign workshop and planned the new portal structure.\n- Reviewed authentication, permissions and secure data handling.\n- Documented technical risks and implementation priorities.\n# Outreach Study\n- Updated study content and social media messaging.\n- Reviewed student feedback to improve study messaging." },
        "2026-12-18": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Reviewed SEO visibility, indexing and content opportunities.\n- Evaluated social media results and refined upcoming campaigns.\n- Requested indexing for new and updated pages in Search Console.\n# Portal\n- Prepared recurring security and GDPR checks.\n- Defined duties for backups, updates, monitoring and recovery.\n- Scheduled the recurring checks in a shared calendar.\n# Outreach Study\n- Reviewed education campaign performance.\n- Organized next week's study content and marketing tasks." },
        "2026-12-21": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Prepared social content and planned boosted vacancy campaigns.\n- Reviewed proposed campaign budgets and target audiences.\n- Prepared a weekly campaign plan for management approval.\n# Portal\n- Security session with my brother to begin the security setup.\n- Reviewed accounts, passwords, backups and alerts.\n- Checked candidate issues and application workflows.\n- Reviewed password and login-protection options for admin accounts.\n# Outreach Study\n- Planned boosted student campaigns with clear objectives." },
        "2026-12-22": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Compared keyword rankings only where both positions were recorded.\n- Documented verified SEO improvements and declines.\n- Managed social media content and website updates.\n- Shared the ranking comparison with the team.\n# Portal\n- Worked on access control and secure administration.\n- Reviewed privacy, data retention, backups and weekly maintenance.\n# Outreach Study\n- Updated study content and reviewed student engagement.\n- Prepared study content for the holiday period." },
        "2026-12-23": { start:"09:00", end: "17:00", tasks: "# Outreach Recruitment\n- Added clickable, verified SEO ranking results to the admin dashboard.\n- Reviewed campaign performance: boosted reach, clicks and engagement.\n- Set the long-term goal of reaching Google's top three for key searches.\n- Planned the actions needed to reach the top-three goal.\n# Portal\n- Defined future security, GDPR and architecture priorities.\n- Planned how to apply new security skills across all services.\n# Outreach Study\n- Reviewed education marketing progress and future campaigns.\n- Documented measurable study-service goals.\n- Set monthly targets for study enquiries." }
      }
    }
  };
  const seededSheet = (ym) => {
    const seed = DEFAULT_SHEETS[ym];
    return seed
      ? { ...JSON.parse(JSON.stringify(seed)), _seedVersion: DEFAULT_SHEET_VERSION }
      : null;
  };
  const mergeSeed = (ym, saved) => {
    const seed = seededSheet(ym);
    if (!seed || saved?._seedVersion === seed._seedVersion)
      return { value: saved || { days: {} }, changed: false };
    return {
      value: {
        ...(saved || {}),
        days: Object.fromEntries(
          Object.entries({ ...((saved && saved.days) || {}), ...seed.days }).map(([d, v]) => [
            d,
            v.off ? v : { ...v, start: "09:00", end: "17:00" },
          ]),
        ),
        _seedVersion: seed._seedVersion,
      },
      changed: true,
    };
  };
  const thisMonth = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  };
  const mins = (t) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(t || "");
    return m ? +m[1] * 60 + +m[2] : null;
  };
  const dur = (d) => {
    if (d?.off) return 0;
    const a = mins(d.start),
      b = mins(d.end);
    if (a == null || b == null) return 0;
    let x = b - a;
    if (x < 0) x += 1440;
    return x;
  };
  const hm = (m) => `${Math.floor(m / 60)}:${pad(m % 60)}`;
  const shift = (ym, n) => {
    const [y, m] = ym.split("-").map(Number);
    const d = new Date(y, m - 1 + n, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  };
  const taskHtml = (value) => {
    const lines = String(value || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) return '<span class="muted">No tasks added</span>';
    let html = "",
      bullets = [];
    const flush = () => {
      if (bullets.length) {
        html += `<ul>${bullets.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>`;
        bullets = [];
      }
    };
    lines.forEach((line) => {
      const title = /^#{1,3}\s+(.+)$/.exec(line);
      if (title) {
        flush();
        html += `<strong class="ts-task-title">${esc(title[1])}</strong>`;
        return;
      }
      bullets.push(line.replace(/^(?:[-*•]|\d+[.)])\s+/, ""));
    });
    flush();
    return html;
  };

  async function load(store, ym) {
    const key = `timesheet:${ym}`;
    if (store?.mode === "supabase" && store.sb) {
      const { data, error } = await store.sb
        .from("seo_settings")
        .select("value")
        .eq("key", key)
        .maybeSingle();
      if (error) throw error;
      const merged = mergeSeed(ym, data?.value);
      if (merged.changed) {
        const { error: seedError } = await store.sb
          .from("seo_settings")
          .upsert({ key, value: merged.value, updated_at: new Date().toISOString() });
        if (seedError) throw seedError;
      }
      return merged.value;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      const merged = mergeSeed(ym, saved);
      if (merged.changed) localStorage.setItem(key, JSON.stringify(merged.value));
      return merged.value;
    } catch {
      return seededSheet(ym) || { days: {} };
    }
  }
  async function save(store, ym, value) {
    const key = `timesheet:${ym}`;
    if (store?.mode === "supabase" && store.sb) {
      const { error } = await store.sb
        .from("seo_settings")
        .upsert({ key, value, updated_at: new Date().toISOString() });
      if (error) throw error;
    } else localStorage.setItem(key, JSON.stringify(value));
  }

  window.renderTimesheet = async function (view, param) {
    const store = window.AdminStore;
    const ym = /^\d{4}-\d{2}$/.test(param || "") ? param : thisMonth();
    const [Y, M] = ym.split("-").map(Number);
    const now = new Date(),
      todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    view.innerHTML = `<section class="card hero"><div class="kicker">Work log</div><h1>Time sheet</h1><p>Add each day yourself: the date, when you started and finished, and the tasks you did. Saved days are listed month by month below.</p></section><section class="card" id="ts-add"></section><section class="card" id="ts" style="margin-top:12px"><p class="muted" role="status">Loading…</p></section><section class="card" id="ts-share" style="margin-top:12px"></section>`;
    let sheet;
    try {
      sheet = await load(store, ym);
    } catch (e) {
      view.querySelector("#ts").innerHTML =
        `<p class="msg error">${esc(e.message)}</p>`;
      return;
    }
    sheet.days = sheet.days || {};
    const fmt = (iso) => {
      const d = new Date(`${iso}T12:00:00`);
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    };
    const wd = (iso) => WD[new Date(`${iso}T12:00:00`).getDay()];

    // ── Add / edit one day ──
    const add = view.querySelector("#ts-add");
    function drawForm(
      iso = ym === thisMonth() ? todayIso : `${ym}-01`,
      d = {},
      editing = false,
    ) {
      add.innerHTML = `<h2 style="margin-top:0">${editing ? "Edit day" : "Add a day"}</h2>
        <form id="ts-form" class="ts-form">
          <div class="ts-form-row">
            <label>Date<input type="date" name="date" required value="${esc(iso)}"></label>
            <label>Beginning<input type="time" name="start" ${d.off ? "disabled" : "required"} value="${esc(d.start || "")}"></label>
            <label>The End<input type="time" name="end" ${d.off ? "disabled" : "required"} value="${esc(d.end || "")}"></label>
            <label class="ts-off-toggle"><input type="checkbox" name="off"${d.off ? " checked" : ""}> Day off <span class="muted small">(not counted)</span></label>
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
      const total = () => {
        const m = dur({ start: f.start.value, end: f.end.value, off: f.off.checked });
        add.querySelector("#ts-f-total").textContent = f.off.checked ? "Off" : m ? hm(m) : "—";
      };
      f.off.addEventListener("change", () => {
        [f.start, f.end].forEach((input) => {
          input.disabled = f.off.checked;
          input.required = !f.off.checked;
        });
        f.tasks.required = !f.off.checked;
        total();
      });
      f.tasks.required = !f.off.checked;
      f.start.addEventListener("input", total);
      f.end.addEventListener("input", total);
      total();
      add.querySelector(".ts-format-tools").addEventListener("click", (e) => {
        const button = e.target.closest("[data-format]");
        if (!button) return;
        const area = f.tasks,
          prefix = button.dataset.format === "title" ? "# " : "- ";
        const start = area.selectionStart,
          end = area.selectionEnd;
        const lineStart =
          area.value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
        const selected = area.value.slice(lineStart, end);
        const formatted = selected
          .split("\n")
          .map((line) => (line.startsWith(prefix) ? line : prefix + line))
          .join("\n");
        area.setRangeText(formatted, lineStart, end, "end");
        area.focus();
      });
      f.date.addEventListener("change", async () => {
        // that day already saved? load it to edit
        const dIso = f.date.value;
        if (!dIso) return;
        const other =
          dIso.slice(0, 7) === ym
            ? sheet
            : await load(store, dIso.slice(0, 7)).catch(() => ({ days: {} }));
        const ex = (other.days || {})[dIso];
        if (ex && !editing) {
          drawForm(dIso, ex, true);
          add.querySelector("#ts-f-msg").textContent =
            "This day is already saved — you are editing it.";
        }
      });
      add
        .querySelector("#ts-cancel")
        ?.addEventListener("click", () => drawForm());
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const msg = add.querySelector("#ts-f-msg"),
          btn = f.querySelector("button[type=submit]");
        const dIso = f.date.value,
          entry = f.off.checked
            ? { off: true, start: "", end: "", tasks: f.tasks.value.trim() || "Day off" }
            : {
                start: f.start.value,
                end: f.end.value,
                tasks: f.tasks.value.trim(),
              };
        if (!entry.off && !dur(entry)) {
          msg.className = "small msg error";
          msg.textContent = "Check the times: The End must be after Beginning.";
          return;
        }
        btn.disabled = true;
        msg.className = "small";
        msg.textContent = "Saving…";
        const mKey = dIso.slice(0, 7);
        try {
          // Re-read the latest saved month first and change only this day, so days added
          // elsewhere (another tab, another device) since this page loaded are never overwritten.
          const target = await load(store, mKey);
          target.days = target.days || {};
          target.days[dIso] = entry;
          await save(store, mKey, target);
          if (mKey === ym) sheet = target;
        } catch (err) {
          btn.disabled = false;
          msg.className = "small msg error";
          msg.textContent = `Not saved: ${err.message}`;
          return;
        }
        if (mKey !== ym) {
          location.hash = `#/timesheet/${mKey}`;
          return;
        }
        drawList();
        drawForm();
        const m2 = add.querySelector("#ts-f-msg");
        m2.className = "small ts-ok";
        m2.textContent = `✓ ${fmt(dIso)} saved`;
      });
    }

    // ── Saved days of this month ──
    const months = Array.from({ length: 25 }, (_, i) =>
      shift(thisMonth(), i - 18),
    );
    if (!months.includes(ym)) months.push(ym);
    const box = view.querySelector("#ts");
    const shareBox = view.querySelector("#ts-share");
    let shares = [];
    const saved = () => Object.keys(sheet.days).sort();
    const totals = () => ({
      mins: saved().reduce((a, x) => a + dur(sheet.days[x]), 0),
      days: saved().filter((x) => !sheet.days[x].off).length,
    });
    const shareUrl = (token) => `${location.origin}/timesheet/?share=${token}`;

    async function loadShares() {
      if (store?.mode !== "supabase" || !store.sb) {
        drawSharing("Public sharing requires the online database.");
        return;
      }
      const { data, error } = await store.sb
        .from("timesheet_shares")
        .select(
          "id,token,month,employee_name,client_name,prepared_by,expires_at,approved_by,approved_at,revoked_at,view_count,created_at",
        )
        .eq("month", ym)
        .order("created_at", { ascending: false });
      if (error) {
        drawSharing(
          /timesheet_shares/.test(error.message)
            ? "One-time setup required: apply the public timesheet sharing migration."
            : error.message,
        );
        return;
      }
      shares = data || [];
      drawSharing();
    }

    function openShareForm(replacing = null) {
      const defaultExpiry = new Date(Date.now() + 30 * 86400000);
      defaultExpiry.setMinutes(
        defaultExpiry.getMinutes() - defaultExpiry.getTimezoneOffset(),
      );
      const modal = document.createElement("dialog");
      modal.className = "ts-share-dialog";
      modal.innerHTML = `<form method="dialog" class="ts-share-form" id="ts-share-form"><div class="ts-share-title"><div><div class="kicker">Public view</div><h2>${replacing ? "Generate a replacement link" : "Share this time sheet"}</h2></div><button class="btn small" value="cancel" aria-label="Close">✕</button></div><p class="muted">The link contains a read-only snapshot of ${MONTHS[M - 1]} ${Y}. Later edits are not exposed unless you generate a new link.</p><label>Employee / contractor name<input name="employee" required maxlength="120" value="${esc(replacing?.employee_name || "")}" placeholder="Full name"></label><label>Client or project <span class="muted">(optional)</span><input name="client" maxlength="120" value="${esc(replacing?.client_name || "")}" placeholder="Client or project name"></label><label>Prepared by <span class="muted">(optional)</span><input name="prepared" maxlength="120" value="${esc(replacing?.prepared_by || "Outreach Recruitment")}"></label><label>Link expires <span class="muted">(optional)</span><input name="expiry" type="datetime-local" value="${replacing?.expires_at ? esc(replacing.expires_at.slice(0, 16)) : defaultExpiry.toISOString().slice(0, 16)}"></label><label>Password <span class="muted">(optional)</span><input name="password" type="password" minlength="6" autocomplete="new-password" placeholder="At least 6 characters"></label><p class="small muted">Anyone with the link${replacing ? " and the new password, if set," : ""} can view and approve this snapshot. You can revoke access at any time.</p><div class="ts-form-actions"><button class="btn primary" value="submit">${replacing ? "Replace link" : "Generate secure link"}</button><button class="btn" value="cancel">Cancel</button><span class="small" id="ts-share-msg" role="status"></span></div></form>`;
      document.body.appendChild(modal);
      modal.showModal();
      modal.addEventListener("close", () => modal.remove());
      modal.querySelector("form").addEventListener("submit", async (e) => {
        if (e.submitter?.value === "cancel") return;
        e.preventDefault();
        const f = e.target,
          button = e.submitter,
          msg = f.querySelector("#ts-share-msg");
        button.disabled = true;
        msg.textContent = "Generating…";
        const { data, error } = await store.sb.rpc("timesheet_create_share", {
          p_month: ym,
          p_snapshot: sheet,
          p_employee_name: f.employee.value.trim(),
          p_client_name: f.client.value.trim() || null,
          p_prepared_by: f.prepared.value.trim() || null,
          p_expires_at: f.expiry.value
            ? new Date(f.expiry.value).toISOString()
            : null,
          p_password: f.password.value || null,
        });
        if (error) {
          button.disabled = false;
          msg.className = "small msg error";
          msg.textContent = error.message;
          return;
        }
        const created = Array.isArray(data) ? data[0] : data;
        if (replacing)
          await store.sb
            .from("timesheet_shares")
            .update({ revoked_at: new Date().toISOString() })
            .eq("id", replacing.id);
        modal.close();
        await loadShares();
        try {
          await navigator.clipboard.writeText(shareUrl(created.token));
        } catch {}
        const status = shareBox.querySelector("#ts-share-status");
        if (status) status.textContent = "Secure link generated and copied.";
      });
    }

    function drawSharing(error = "") {
      const active = shares.filter((x) => !x.revoked_at),
        unavailable = store?.mode !== "supabase" || error;
      shareBox.innerHTML = `<div class="ts-share-head"><div><div class="kicker">Client sharing</div><h2>Public time sheet</h2><p class="muted">Create a secure, read-only page that shows only this month’s time sheet.</p></div><button class="btn primary" id="ts-create-share"${unavailable || !saved().length ? " disabled" : ""}>Share time sheet</button></div>${error ? `<p class="msg ${store?.mode === "supabase" ? "error" : ""}">${esc(error)}</p>` : ""}<span id="ts-share-status" class="small ts-ok" role="status"></span>${active.length ? `<div class="ts-share-list">${active.map((x) => `<article class="ts-share-item"><div><strong>${esc(x.employee_name)}</strong><span>${esc(x.client_name || MONTHS[M - 1] + " " + Y)}</span><small>${x.approved_by ? `Approved by ${esc(x.approved_by)}` : "Awaiting approval"} · ${Number(x.view_count || 0)} views${x.expires_at ? ` · Expires ${fmt(x.expires_at.slice(0, 10))}` : ""}</small></div><div class="ts-share-actions"><button class="btn small" data-share="copy" data-id="${x.id}">Copy link</button><a class="btn small" href="${esc(shareUrl(x.token))}" target="_blank" rel="noopener">Open</a><button class="btn small" data-share="replace" data-id="${x.id}">Regenerate</button><button class="btn small" data-share="revoke" data-id="${x.id}">Revoke</button></div></article>`).join("")}</div>` : !error ? '<div class="empty">No active public links for this month.</div>' : ""}`;
      shareBox
        .querySelector("#ts-create-share")
        ?.addEventListener("click", () => openShareForm());
      shareBox
        .querySelector(".ts-share-list")
        ?.addEventListener("click", async (e) => {
          const button = e.target.closest("[data-share]");
          if (!button) return;
          const row = shares.find((x) => x.id === button.dataset.id);
          if (!row) return;
          if (button.dataset.share === "copy") {
            try {
              await navigator.clipboard.writeText(shareUrl(row.token));
              button.textContent = "Copied ✓";
            } catch {
              button.textContent = "Copy unavailable";
            }
            return;
          }
          if (button.dataset.share === "replace") {
            openShareForm(row);
            return;
          }
          if (!confirm(`Revoke the public link for ${row.employee_name}?`))
            return;
          button.disabled = true;
          const { error: revokeError } = await store.sb
            .from("timesheet_shares")
            .update({ revoked_at: new Date().toISOString() })
            .eq("id", row.id);
          if (revokeError) {
            button.disabled = false;
            shareBox.querySelector("#ts-share-status").textContent =
              revokeError.message;
            return;
          }
          await loadShares();
        });
    }
    function drawList() {
      const t = totals(),
        list = saved();
      box.innerHTML = `
        <div class="ts-head">
          <div class="ts-month"><a class="btn small" href="#/timesheet/${shift(ym, -1)}" aria-label="Previous month">←</a>
            <label class="ts-month-pick"><span>Current month:</span><select id="ts-month">${months
              .sort()
              .map((x) => {
                const [y, m] = x.split("-").map(Number);
                return `<option value="${x}"${x === ym ? " selected" : ""}>${MONTHS[m - 1]} ${y}</option>`;
              })
              .join("")}</select></label>
            <a class="btn small" href="#/timesheet/${shift(ym, 1)}" aria-label="Next month">→</a>
            ${ym !== thisMonth() ? `<a class="btn small" href="#/timesheet/${thisMonth()}">This month</a>` : ""}</div>
          <div class="ts-sum"><span><b>${hm(t.mins)}</b> hours</span><span><b>${t.days}</b> days</span></div>
        </div>
        ${
          list.length
            ? `<div class="ts-tools"><button type="button" class="btn small" id="ts-xlsx">Export Excel</button><button type="button" class="btn small" id="ts-csv">Export CSV</button><button type="button" class="btn small" id="ts-copy">Copy for Google Sheets</button><button type="button" class="btn small" id="ts-print">Print</button><span id="ts-saved" class="muted small" role="status"></span></div>
        <div class="table-wrap"><table class="ts-table"><thead><tr><th>Date</th><th>Beginning</th><th>The End</th><th>Total hour</th><th>Tasks</th><th></th></tr></thead><tbody>${list
          .map((iso) => {
            const d = sheet.days[iso];
            return `<tr data-date="${iso}">
          <td class="ts-date"><strong>${fmt(iso)}</strong><br><span class="muted small">${wd(iso)}</span></td>
          ${d.off ? `<td colspan="2" class="muted">Day off</td><td class="ts-total">Off</td>` : `<td>${esc(d.start || "")}</td><td>${esc(d.end || "")}</td><td class="ts-total">${dur(d) ? hm(dur(d)) : "—"}</td>`}
          <td class="ts-tasks-text">${taskHtml(d.tasks)}</td>
          <td class="ts-row-actions"><button type="button" class="btn small" data-act="edit">Edit</button> <button type="button" class="btn small" data-act="delete">Delete</button></td></tr>`;
          })
          .join("")}</tbody></table></div>`
            : `<div class="empty">No days saved for ${MONTHS[M - 1]} ${Y} yet. Add your first day above.</div>`
        }`;
      box
        .querySelector("#ts-month")
        .addEventListener(
          "change",
          (e) => (location.hash = `#/timesheet/${e.target.value}`),
        );
      if (!list.length) return;
      const exportRows = () =>
        saved().map((x) => {
          const d = sheet.days[x],
            m = dur(d);
          return [
            fmt(x),
            d.off ? "Off" : d.start || "",
            d.off ? "" : d.end || "",
            d.off ? "Off" : m ? hm(m) : "",
            String(d.tasks || "").trim(),
          ];
        });
      const say = (m) => (box.querySelector("#ts-saved").textContent = m);
      box.querySelector("#ts-xlsx").addEventListener("click", () =>
        window.TimesheetXlsx.download({
          filename: `timesheet-${ym}`,
          title: `Time sheet — ${MONTHS[M - 1]} ${Y}`,
          info: [["Period", `${MONTHS[M - 1]} ${Y}`]],
          days: sheet.days,
        }),
      );
      box.querySelector("#ts-csv").addEventListener("click", () => {
        const cell = (v) => {
          const x = String(v ?? "");
          return /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
        };
        const csv = [
          `Current month:,${MONTHS[M - 1]} ${Y}`,
          "",
          "Date,Beginning,The End,Total hour,Tasks",
          ...exportRows().map((r) => r.map(cell).join(",")),
          "",
          `Total,,,${hm(t.mins)},${t.days} days`,
        ].join("\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }),
        );
        a.download = `timesheet-${ym}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
      });
      box.querySelector("#ts-copy").addEventListener("click", async () => {
        const cell = (v) => {
          const x = String(v ?? "");
          return /[\t\n"]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
        };
        const tsv = [
          "Date\tBeginning\tThe End\tTotal hour\tTasks",
          ...exportRows().map((r) => r.map(cell).join("\t")),
        ].join("\n");
        try {
          await navigator.clipboard.writeText(tsv);
          say("Copied — paste into the Google Sheet.");
        } catch {
          say("Copy blocked by the browser — use Export CSV.");
        }
      });
      box.querySelector("#ts-print").addEventListener("click", () => {
        const w = window.open("", "_blank");
        if (!w) return;
        w.document.write(
          `<!doctype html><html><head><meta charset="utf-8"><title>Time sheet ${MONTHS[M - 1]} ${Y}</title><style>body{font:13px Arial;margin:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:6px 8px;vertical-align:top;text-align:left}th{background:#dde3f0}.task-title{display:block;margin:0 0 4px}ul{margin:2px 0 8px;padding-left:18px}li{margin:2px 0}</style></head><body><p><b>Current month:</b> ${MONTHS[M - 1]} ${Y}</p><table><thead><tr><th>Date</th><th>Beginning</th><th>The End</th><th>Total hour</th><th>Tasks</th></tr></thead><tbody>${saved()
            .map((x) => {
              const d = sheet.days[x],
                m = dur(d);
              return `<tr><td>${fmt(x)}</td><td>${d.off ? "Off" : esc(d.start || "")}</td><td>${d.off ? "" : esc(d.end || "")}</td><td>${d.off ? "Off" : m ? hm(m) : ""}</td><td>${taskHtml(d.tasks).replace(/ts-task-title/g, "task-title")}</td></tr>`;
            })
            .join(
              "",
            )}</tbody><tfoot><tr><th>Total</th><th></th><th></th><th>${hm(t.mins)}</th><th>${t.days} days</th></tr></tfoot></table><script>print()<\/script></body></html>`,
        );
        w.document.close();
      });
      box.querySelector("tbody").addEventListener("click", async (e) => {
        const b = e.target.closest("[data-act]");
        if (!b) return;
        const iso = b.closest("tr").dataset.date;
        if (b.dataset.act === "edit") {
          drawForm(iso, sheet.days[iso], true);
          add.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        if (!confirm(`Delete ${fmt(iso)}?`)) return;
        try {
          // Latest saved month minus this day only (keeps days added elsewhere meanwhile).
          const fresh = await load(store, ym);
          fresh.days = fresh.days || {};
          delete fresh.days[iso];
          await save(store, ym, fresh);
          sheet = fresh;
          drawList();
        } catch (err) {
          say(`Not deleted: ${err.message}`);
        }
      });
    }
    drawForm();
    drawList();
    loadShares();
    // Coming back to this tab: show the latest saved days (they may have changed elsewhere).
    const refresh = async () => {
      if (!view.isConnected) return document.removeEventListener("visibilitychange", refresh);
      if (document.hidden) return;
      try {
        sheet = await load(store, ym);
        sheet.days = sheet.days || {};
        drawList();
      } catch {}
    };
    document.addEventListener("visibilitychange", refresh);
  };
})();
