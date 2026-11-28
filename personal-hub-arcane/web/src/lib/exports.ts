import { jsPDF } from "jspdf";
import { dateRange, fileStamp, formatFullDate, stripHtml } from "./format";

/* ---------------- ZIP (store-only, same format as the server) ---------------- */

const CRC_TABLE = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** No absolute paths, no "..": an archive can never unpack outside its folder. */
export function safeEntryPath(name: string, fallback = "file") {
  const segments = String(name ?? "")
    .replace(/\\/g, "/")
    .split("/")
    .filter((segment) => segment && segment !== "." && segment !== "..")
    .map((segment) => segment.replace(/[^\w.\- ]+/g, "_").replace(/^\.+/, "").trim())
    .filter(Boolean);
  return segments.length ? segments.join("/") : fallback;
}

export function createZip(entries: { name: string; data: Uint8Array }[]) {
  const encoder = new TextEncoder();
  const now = new Date();
  const time = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xffff;
  const date = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;

  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(safeEntryPath(entry.name));
    const data = entry.data;
    const crc = crc32(data);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, time, true);
    lv.setUint16(12, date, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    parts.push(local, data);

    const dir = new Uint8Array(46 + nameBytes.length);
    const dv = new DataView(dir.buffer);
    dv.setUint32(0, 0x02014b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, 20, true);
    dv.setUint16(8, 0x0800, true);
    dv.setUint16(10, 0, true);
    dv.setUint16(12, time, true);
    dv.setUint16(14, date, true);
    dv.setUint32(16, crc, true);
    dv.setUint32(20, data.length, true);
    dv.setUint32(24, data.length, true);
    dv.setUint16(28, nameBytes.length, true);
    dv.setUint32(42, offset, true);
    dir.set(nameBytes, 46);
    central.push(dir);

    offset += local.length + data.length;
  }

  const centralSize = central.reduce((total, chunk) => total + chunk.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  return new Blob([...parts, ...central, end] as BlobPart[], { type: "application/zip" });
}

/* ---------------- PDF ---------------- */

const PAGE = { width: 595.28, height: 841.89 };
const MARGIN = 46;

type Writer = {
  doc: jsPDF;
  y: number;
  accent: string;
  font: string;
  width: number;
};

function writerFor(template = "modern"): Writer {
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const accent = template === "classic" ? "#1f2937" : template === "compact" ? "#0f172a" : "#2563eb";
  const font = template === "classic" ? "times" : "helvetica";
  return { doc, y: MARGIN, accent, font, width: PAGE.width - MARGIN * 2 };
}

function ensure(w: Writer, height: number) {
  if (w.y + height > PAGE.height - MARGIN) {
    w.doc.addPage();
    w.y = MARGIN;
  }
}

function write(
  w: Writer,
  value: string,
  options: { size?: number; style?: "normal" | "bold" | "italic"; color?: string; align?: "left" | "center"; lineHeight?: number } = {}
) {
  const text = String(value ?? "").trim();
  if (!text) return;
  const size = options.size ?? 10;
  const lineHeight = (options.lineHeight ?? 1.45) * size;

  w.doc.setFont(w.font, options.style ?? "normal");
  w.doc.setFontSize(size);
  w.doc.setTextColor(options.color ?? "#334155");

  const lines = w.doc.splitTextToSize(text, w.width) as string[];
  for (const line of lines) {
    ensure(w, lineHeight);
    if (options.align === "center") w.doc.text(line, MARGIN + w.width / 2, w.y + size, { align: "center" });
    else w.doc.text(line, MARGIN, w.y + size);
    w.y += lineHeight;
  }
}

function rule(w: Writer, color = "#e2e8f0") {
  ensure(w, 12);
  w.doc.setDrawColor(color);
  w.doc.setLineWidth(0.8);
  w.doc.line(MARGIN, w.y, PAGE.width - MARGIN, w.y);
  w.y += 12;
}

function sectionTitle(w: Writer, label: string) {
  ensure(w, 30);
  w.y += 10;
  w.doc.setFont(w.font, "bold");
  w.doc.setFontSize(9);
  w.doc.setTextColor(w.accent);
  w.doc.text(label.toUpperCase(), MARGIN, w.y);
  w.y += 6;
  w.doc.setDrawColor(w.accent);
  w.doc.line(MARGIN, w.y, MARGIN + 28, w.y);
  w.doc.setDrawColor("#e2e8f0");
  w.doc.line(MARGIN + 32, w.y, PAGE.width - MARGIN, w.y);
  w.y += 14;
}

function contactLine(profile: any) {
  return [profile.email, profile.contact_number, profile.website, profile.address].filter(Boolean).join("  ·  ");
}

export async function exportResumePdf(data: any) {
  const profile = data.profile ?? {};
  const version = data.version ?? {};
  const template = version.template || "modern";
  const w = writerFor(template);

  write(w, profile.full_name || "Your Name", { size: 24, style: "bold", color: "#111827", align: template === "classic" ? "center" : "left" });
  write(w, profile.resume_headline || profile.professional_title || "", {
    size: 11,
    style: template === "classic" ? "italic" : "normal",
    color: template === "classic" ? "#475569" : w.accent,
    align: template === "classic" ? "center" : "left",
  });
  write(w, contactLine(profile), { size: 9, color: "#64748b", align: template === "classic" ? "center" : "left" });
  rule(w);

  const order: string[] =
    Array.isArray(version.section_order) && version.section_order.length
      ? version.section_order
      : ["summary", "experience", "education", "skills", "certifications", "training", "awards", "references"];
  const enabled: string[] =
    Array.isArray(version.enabled_sections) && version.enabled_sections.length ? version.enabled_sections : order;

  for (const key of order.filter((item) => enabled.includes(item))) {
    if (key === "summary") {
      const summary = profile.professional_summary || profile.short_bio;
      if (!summary) continue;
      sectionTitle(w, "Professional summary");
      write(w, summary, { size: 9.8 });
      continue;
    }

    if (key === "experience") {
      if (!data.experiences?.length) continue;
      sectionTitle(w, "Work experience");
      for (const item of data.experiences) {
        write(w, `${item.role ?? ""}${item.company ? ` · ${item.company}` : ""}`, { size: 10.5, style: "bold", color: "#0f172a" });
        write(w, dateRange(item.start_date, item.end_date, item.current), { size: 8.8, color: "#64748b" });
        if (item.description) write(w, item.description, { size: 9.2 });
        w.y += 6;
      }
      continue;
    }

    if (key === "education") {
      if (!data.education?.length) continue;
      sectionTitle(w, "Education");
      for (const item of data.education) {
        write(w, `${item.degree ?? ""}${item.school ? ` · ${item.school}` : ""}`, { size: 10.5, style: "bold", color: "#0f172a" });
        write(w, dateRange(item.start_date, item.end_date, false), { size: 8.8, color: "#64748b" });
        if (item.description) write(w, item.description, { size: 9.2 });
        w.y += 6;
      }
      continue;
    }

    if (key === "skills") {
      if (!data.skills?.length) continue;
      sectionTitle(w, "Skills");
      const groups = data.skills.reduce((acc: Record<string, string[]>, skill: any) => {
        const group = skill.category || "General";
        acc[group] = acc[group] ?? [];
        acc[group].push(skill.name);
        return acc;
      }, {});
      for (const [group, names] of Object.entries(groups)) {
        write(w, `${group}: ${(names as string[]).join(", ")}`, { size: 9.4 });
      }
      continue;
    }

    const map: Record<string, { type: string; label: string }> = {
      certifications: { type: "certification", label: "Certifications" },
      training: { type: "training", label: "Training & seminars" },
      awards: { type: "award", label: "Awards & achievements" },
      references: { type: "reference", label: "References" },
    };
    const config = map[key];
    if (!config) continue;
    const entries = (data.entries ?? []).filter((entry: any) => entry.type === config.type);
    if (!entries.length) continue;
    sectionTitle(w, config.label);
    for (const item of entries) {
      write(w, `${item.title ?? ""}${item.date ? `  ·  ${item.date}` : ""}`, { size: 9.9, style: "bold", color: "#0f172a" });
      const meta = [item.organization, item.contact].filter(Boolean).join(" · ");
      if (meta) write(w, meta, { size: 9, style: "italic", color: w.accent });
      if (item.description) write(w, item.description, { size: 9.2 });
      w.y += 4;
    }
  }

  w.doc.save(`resume-${(profile.full_name || "personal").toLowerCase().replace(/\s+/g, "-")}-${fileStamp()}.pdf`);
}

export async function exportProfilePdf(profile: any) {
  const w = writerFor("modern");
  write(w, profile.full_name || "Profile", { size: 22, style: "bold", color: "#0f172a" });
  write(w, profile.professional_title || "", { size: 11, color: w.accent });
  rule(w);

  const rows = [
    ["Email", profile.email],
    ["Contact number", profile.contact_number],
    ["Website", profile.website],
    ["Address", profile.address],
    ["Birthdate", profile.birthdate],
  ].filter(([, value]) => Boolean(value)) as [string, string][];
  rows.forEach(([label, value]) => write(w, `${label}: ${value}`, { size: 9.5 }));

  const blocks = [
    ["Short biography", profile.short_bio],
    ["Professional summary", profile.professional_summary],
    ["About me", profile.about_me],
    ["Personal introduction", profile.personal_introduction],
  ].filter(([, value]) => Boolean(value)) as [string, string][];

  blocks.forEach(([label, value]) => {
    sectionTitle(w, label);
    write(w, value, { size: 9.8 });
  });

  w.doc.save(`profile-${fileStamp()}.pdf`);
}

export async function exportPortfolioPdf(projects: any[], profile: any = {}) {
  const w = writerFor("modern");
  write(w, "Portfolio", { size: 22, style: "bold", color: "#0f172a" });
  write(w, [profile.full_name, profile.professional_title].filter(Boolean).join(" · "), { size: 10, color: "#64748b" });
  rule(w);

  if (!projects?.length) write(w, "No projects published yet.", { size: 10, color: "#64748b" });

  for (const project of projects) {
    write(w, project.name || "Untitled", { size: 11, style: "bold", color: "#0f172a" });
    const meta = [project.status, (project.technologies ?? []).join(", ")].filter(Boolean).join(" · ");
    if (meta) write(w, meta, { size: 9, style: "italic", color: w.accent });
    if (project.description) write(w, project.description, { size: 9.4 });
    [project.demo_url, project.github_url].filter(Boolean).forEach((url) => write(w, url, { size: 8.8, color: "#2563eb" }));
    w.y += 8;
  }

  w.doc.save(`portfolio-${fileStamp()}.pdf`);
}

export async function exportArticlePdf(article: any, profile: any = {}) {
  const w = writerFor("modern");
  write(w, article.title || "Article", { size: 20, style: "bold", color: "#0f172a" });
  write(
    w,
    [article.category, article.published_date ? formatFullDate(article.published_date) : "", profile.full_name]
      .filter(Boolean)
      .join("  ·  "),
    { size: 9, color: "#64748b" }
  );
  rule(w);
  if (article.excerpt) write(w, article.excerpt, { size: 10.5, style: "italic", color: "#475569" });
  write(w, stripHtml(article.content), { size: 10, lineHeight: 1.6 });
  w.doc.save(`${article.slug || "article"}-${fileStamp()}.pdf`);
}