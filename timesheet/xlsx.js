/* Time Sheet → real Excel file (.xlsx), built in the browser with no external library.
 * Used by the public shared time sheet (/timesheet/) and Admin › Time Sheet.
 *
 *   TimesheetXlsx.download({ filename, title, info: [[label, value], …], days, monthLabel })
 *     days = { "YYYY-MM-DD": { start, end, tasks, off? } }
 */
(() => {
  "use strict";
  const pad = (n) => String(n).padStart(2, "0");
  const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const mins = (t) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(t || "");
    return m ? +m[1] * 60 + +m[2] : null;
  };
  const duration = (d) => {
    if (d?.off) return 0;
    const a = mins(d.start), b = mins(d.end);
    if (a == null || b == null) return 0;
    const x = b - a;
    return x < 0 ? x + 1440 : x;
  };
  const hm = (m) => `${Math.floor(m / 60)}:${pad(m % 60)}`;
  // "# Title" → "Title", "- item" → "• item"; blank lines dropped.
  const plainTasks = (value) =>
    String(value || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^#{1,3}\s*$/.test(l) && !/^[-*•]\s*$/.test(l))
      .map((l) => {
        const t = /^#{1,3}\s+(.+)$/.exec(l);
        return t ? t[1].trim() : "• " + l.replace(/^(?:[-*•]|\d+[.)])\s*/, "").replace(/^[-*•]\s*/, "");
      })
      .join("\n");
  const xml = (v) =>
    String(v ?? "")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const colName = (i) => String.fromCharCode(65 + i);

  // ── Minimal ZIP writer (stored, no compression) ──
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc32 = (bytes) => {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], central = [];
    let offset = 0;
    const u16 = (v) => [v & 0xff, (v >>> 8) & 0xff];
    const u32 = (v) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
    for (const [name, text] of files) {
      const n = enc.encode(name), data = enc.encode(text), crc = crc32(data);
      const common = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(n.length)];
      const local = new Uint8Array([0x50, 0x4b, 0x03, 0x04, ...common, ...u16(0)]);
      parts.push(local, n, data);
      central.push(new Uint8Array([0x50, 0x4b, 0x01, 0x02, ...u16(20), ...common, ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), n);
      offset += local.length + n.length + data.length;
    }
    const cdSize = central.reduce((a, p) => a + p.length, 0);
    const end = new Uint8Array([0x50, 0x4b, 0x05, 0x06, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cdSize), ...u32(offset), 0, 0]);
    return new Blob([...parts, ...central, end], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }

  function build({ title, info = [], days = {} }) {
    // styles: 0 normal · 1 bold · 2 header (bold, fill, border) · 3 body (wrap, top, border) · 4 title (bold 14) · 5 total (bold, border)
    const rows = [];
    rows.push([{ v: title, s: 4 }]);
    info.forEach(([k, v]) => rows.push([{ v: k, s: 1 }, { v }]));
    rows.push([]);
    const head = rows.length;
    rows.push(["Date", "Day", "Beginning", "The End", "Total hour", "Tasks"].map((v) => ({ v, s: 2 })));
    let total = 0, worked = 0;
    Object.keys(days).sort().forEach((iso) => {
      const d = days[iso], m = duration(d), dt = new Date(`${iso}T12:00:00`);
      total += m;
      if (!d.off) worked++;
      rows.push([
        { v: `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()}`, s: 3 },
        { v: WD[dt.getDay()], s: 3 },
        { v: d.off ? "Off" : d.start || "", s: 3 },
        { v: d.off ? "" : d.end || "", s: 3 },
        { v: d.off ? "Off" : m ? hm(m) : "", s: 3 },
        { v: plainTasks(d.tasks), s: 3 },
      ]);
    });
    rows.push([{ v: "Total", s: 5 }, { v: "", s: 5 }, { v: "", s: 5 }, { v: "", s: 5 }, { v: hm(total), s: 5 }, { v: `${worked} working day${worked === 1 ? "" : "s"}`, s: 5 }]);
    const sheetRows = rows
      .map((r, i) => `<row r="${i + 1}">${r
        .map((c, j) => `<c r="${colName(j)}${i + 1}" t="inlineStr"${c.s ? ` s="${c.s}"` : ""}><is><t xml:space="preserve">${xml(c.v)}</t></is></c>`)
        .join("")}</row>`)
      .join("");
    const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${head + 1}" topLeftCell="A${head + 2}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="2" width="12" customWidth="1"/><col min="3" max="4" width="11" customWidth="1"/><col min="5" max="5" width="11" customWidth="1"/><col min="6" max="6" width="90" customWidth="1"/></cols><sheetData>${sheetRows}</sheetData><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDDE3F0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBBBBBB"/></left><right style="thin"><color rgb="FFBBBBBB"/></right><top style="thin"><color rgb="FFBBBBBB"/></top><bottom style="thin"><color rgb="FFBBBBBB"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    return zip([
      ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
      ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Time sheet" sheetId="1" r:id="rId1"/></sheets></workbook>`],
      ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ["xl/worksheets/sheet1.xml", sheet],
      ["xl/styles.xml", styles],
    ]);
  }

  window.TimesheetXlsx = {
    build,
    download(opts) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(build(opts));
      a.download = (opts.filename || "timesheet") + ".xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    },
  };
})();
