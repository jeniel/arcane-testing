import { useState } from "react";
import { api } from "../api";
import { PageHeader } from "../components";
import { downloadJson, fileStamp } from "../lib/format";
import { exportPortfolioPdf, exportProfilePdf, exportResumePdf } from "../lib/exports";

async function loadResumeData() {
  const [profile, experiences, education, entries, skills, versions] = await Promise.all([
    api.collections.list("Profile", { limit: 1 }),
    api.collections.list("WorkExperience", { sort: "sort_order", limit: 100 }),
    api.collections.list("Education", { sort: "sort_order", limit: 100 }),
    api.collections.list("ResumeEntry", { sort: "sort_order", limit: 200 }),
    api.collections.list("Skill", { sort: "sort_order", limit: 200 }),
    api.collections.list("ResumeVersion", { limit: 50 }),
  ]);

  const version =
    versions.items.find((item: any) => item.is_default) ||
    versions.items[0] ||
    {};

  return {
    profile: profile.items[0] ?? {},
    experiences: experiences.items,
    education: education.items,
    entries: entries.items,
    skills: skills.items,
    version,
  };
}

export function BackupPage() {
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [restoreName, setRestoreName] = useState("");
  const [restorePayload, setRestorePayload] = useState<any>(null);
  const [report, setReport] = useState<Record<string, number> | null>(null);

  const run = async (key: string, work: () => Promise<void>) => {
    setBusy(key);
    setMessage("");
    try {
      await work();
    } catch (problem: any) {
      setMessage(problem?.message ?? "That export could not be completed");
    } finally {
      setBusy("");
    }
  };

  const exportJson = () =>
    run("json", async () => {
      const payload = await api.backup.exportJson();
      downloadJson(`hub-backup-${fileStamp()}.json`, payload);
      setMessage("Backup downloaded");
    });

  const exportZip = () =>
    run("zip", async () => {
      // Same-origin download: the session cookie travels with it.
      window.location.href = api.backup.zipUrl();
      setMessage("Archive download started");
    });

  const exportResume = () =>
    run("resume", async () => {
      const data = await loadResumeData();
      await exportResumePdf(data);
      setMessage("Resume PDF generated");
    });

  const exportProfile = () =>
    run("profile", async () => {
      const page = await api.collections.list("Profile", { limit: 1 });
      await exportProfilePdf(page.items[0] ?? {});
      setMessage("Profile PDF generated");
    });

  const exportPortfolio = () =>
    run("portfolio", async () => {
      const [projects, profile] = await Promise.all([
        api.collections.list("Project", { sort: "sort_order", limit: 100 }),
        api.collections.list("Profile", { limit: 1 }),
      ]);
      await exportPortfolioPdf(
        projects.items.filter((project: any) => project.published),
        profile.items[0] ?? {}
      );
      setMessage("Portfolio PDF generated");
    });

  const pickFile = async (file?: File | null) => {
    if (!file) return;
    setReport(null);
    setMessage("");
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      setRestorePayload(parsed?.data ? parsed : { data: parsed });
      setRestoreName(file.name);
    } catch {
      setRestorePayload(null);
      setRestoreName("");
      setMessage("That file is not a valid backup");
    }
  };

  const restore = async () => {
    if (!restorePayload) return;
    if (!window.confirm("Replace the current records in every collection contained in this file?")) return;
    setBusy("restore");
    setMessage("");
    try {
      const result = await api.backup.restore(restorePayload);
      setReport(result.restored);
      setRestorePayload(null);
      setRestoreName("");
      setMessage("Backup restored");
    } catch (problem: any) {
      setMessage(problem?.message ?? "The restore failed");
    } finally {
      setBusy("");
    }
  };

  const cards = [
    { key: "resume", title: "Resume PDF", description: "The default resume version as a PDF.", action: exportResume },
    { key: "profile", title: "Profile PDF", description: "Your profile and about text as a PDF.", action: exportProfile },
    { key: "portfolio", title: "Portfolio PDF", description: "Every published project in one document.", action: exportPortfolio },
    { key: "json", title: "All data (JSON)", description: "Every record in the hub, ready to re-import.", action: exportJson },
    { key: "zip", title: "Full backup (ZIP)", description: "Data plus media files in one archive.", action: exportZip },
  ];

  return (
    <div>
      <PageHeader
        title="Backup & restore"
        description="Export everything you own, or restore a previous backup file."
      />

      {message ? <p className="mb-4 text-xs text-accent">{message}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div key={card.key} className="surface flex flex-col p-5">
            <p className="font-heading text-sm font-semibold">{card.title}</p>
            <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">{card.description}</p>
            <button
              type="button"
              className="btn-outline mt-4 px-3 py-1.5 text-xs"
              onClick={card.action}
              disabled={busy === card.key}
            >
              {busy === card.key ? "Working…" : "Download"}
            </button>
          </div>
        ))}
      </div>

      <section className="surface mt-6 p-5">
        <h2 className="font-heading text-base font-semibold">Restore from backup</h2>
        <div className="mt-2 rounded-lg bg-destructive/5 p-3 text-xs text-destructive">
          Restoring replaces the current records in every collection included in the file. Download a fresh backup first
          if you are unsure.
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="btn-outline cursor-pointer px-3 py-1.5 text-xs">
            Choose backup file
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => pickFile(event.target.files?.[0])}
            />
          </label>
          <span className="text-xs text-muted-foreground">
            {restoreName ? `Loaded: ${restoreName}` : "JSON backup files only."}
          </span>
          {restorePayload ? (
            <button type="button" className="btn px-3 py-1.5 text-xs" onClick={restore} disabled={busy === "restore"}>
              {busy === "restore" ? "Restoring…" : "Restore now"}
            </button>
          ) : null}
        </div>

        {report ? (
          <div className="mt-4 rounded-lg border border-border p-3 text-xs">
            <p className="font-semibold">Restored records</p>
            <ul className="mt-1 grid gap-x-6 gap-y-0.5 sm:grid-cols-2">
              {Object.entries(report).map(([name, count]) => (
                <li key={name} className="flex justify-between gap-3">
                  <span className="text-muted-foreground">{name}</span>
                  <span>{count}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}